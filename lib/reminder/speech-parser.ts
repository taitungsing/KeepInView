import { getLocalDateString, parseDateInput, parseTimeInput } from "./rules";
import type { SpeechParseDraft } from "./types";

const DATE_PATTERN = /(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日?/g;
const SLASH_DATE_PATTERN = /(?:(\d{4})[-/.])?(\d{1,2})[-/.](\d{1,2})/g;
const RELATIVE_DATE_PATTERN = /(今天|明天|后天|大后天)/g;
const OFFSET_DATE_PATTERN = /(?:(?:再过|过)\s*)?([0-9零〇一二两三四五六七八九十百]+)\s*天(?:之后|以后|后)?的?/g;
const WEEKDAY_PATTERN = /(下下个星期|下下个礼拜|下下周|下个星期|下个礼拜|下周|这个星期|这个礼拜|本星期|本周|这星期|这周|写个星期)\s*([一二三四五六日天1-7])/g;
const TIME_PATTERN = /(凌晨|早上|上午|中午|下午|晚|晚上|夜里|傍晚|深夜|午夜|半夜|后半夜)?\s*([0-9零〇一二两三四五六七八九十百]{1,4})\s*(?:点|时)\s*钟?\s*(?:(半)|(整)|([0-9零〇一二两三四五六七八九十百]{1,3})\s*分|([0-9零〇一二两三四五六七八九十百]{1,2})\s*个字)?/g;
const COLON_TIME_PATTERN = /\b(\d{1,2})[:：](\d{2})\b/g;

const CHINESE_DIGITS: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

const TRADITIONAL_VARIANTS: Record<string, string> = {
  週: "周",
  點: "点",
  鐘: "钟",
  後: "后",
  個: "个",
  禮: "礼",
  這: "这",
  下週: "下周",
};

function normalizeChineseVariants(value: string): string {
  return value.replace(/[週點鐘後個禮這]/g, (character) => TRADITIONAL_VARIANTS[character] ?? character);
}

function parseChineseNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  if (trimmed === "十") return 10;
  if (trimmed.startsWith("十")) return 10 + (CHINESE_DIGITS[trimmed.slice(1)] ?? 0);
  if (trimmed.endsWith("十")) return (CHINESE_DIGITS[trimmed.slice(0, -1)] ?? 0) * 10;
  if (trimmed.includes("十")) {
    const [tens, ones] = trimmed.split("十");
    return (CHINESE_DIGITS[tens] ?? 0) * 10 + (CHINESE_DIGITS[ones] ?? 0);
  }
  if (trimmed.length === 1) return CHINESE_DIGITS[trimmed] ?? null;
  return null;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function dateToLocalString(date: Date): string {
  return getLocalDateString(date);
}

function normalizeDate(yearText: string | undefined, monthText: string, dayText: string, now: Date): string | null {
  const year = yearText ? Number(yearText) : now.getFullYear();
  const month = Number(monthText);
  const day = Number(dayText);
  const candidate = new Date(year, month - 1, day);
  if (candidate.getFullYear() !== year || candidate.getMonth() !== month - 1 || candidate.getDate() !== day) return null;
  return parseDateInput(`${candidate.getFullYear()}-${candidate.getMonth() + 1}-${candidate.getDate()}`);
}

function normalizeTime(
  period: string | undefined,
  hourText: string,
  halfText: string | undefined,
  exactText: string | undefined,
  minuteText: string | undefined,
  wordText: string | undefined,
): string | null {
  let hour = parseChineseNumber(hourText);
  if (hour === null) return null;
  const parsedMinute = minuteText ? parseChineseNumber(minuteText) : wordText ? (parseChineseNumber(wordText) ?? -1) * 5 : 0;
  let minute = halfText ? 30 : exactText ? 0 : parsedMinute;
  if (minute === null || minute === -1 || minute > 59) return null;
  if (["下午", "晚", "晚上", "夜里", "傍晚", "深夜", "半夜", "后半夜"].includes(period ?? "") && hour < 12) hour += 12;
  if (period === "中午" && hour < 11) hour += 12;
  if (["凌晨", "午夜", "半夜", "后半夜"].includes(period ?? "") && hour === 12) hour = 0;
  if (hour > 23 || minute < 0) return null;
  return parseTimeInput(`${hour}:${minute.toString().padStart(2, "0")}`);
}

function weekdayValue(value: string): number | null {
  if (/^[1-7]$/.test(value)) return Number(value);
  if (value === "一") return 1;
  if (value === "二") return 2;
  if (value === "三") return 3;
  if (value === "四") return 4;
  if (value === "五") return 5;
  if (value === "六") return 6;
  if (value === "日" || value === "天") return 7;
  return null;
}

function weekOffset(prefix: string): number {
  return prefix.startsWith("下下") ? 2 : prefix.startsWith("下") ? 1 : 0;
}

function dateForWeekday(prefix: string, weekdayText: string, now: Date): string | null {
  const target = weekdayValue(weekdayText);
  if (!target) return null;
  const currentMondayOffset = (now.getDay() + 6) % 7;
  const monday = addDays(now, -currentMondayOffset + weekOffset(prefix) * 7);
  return dateToLocalString(addDays(monday, target - 1));
}

function cleanTranscript(transcript: string): string {
  return transcript
    .replace(/^(请|帮我|提醒我|记得|安排|设置|帮忙)\s*/g, "")
    .replace(/[，。；;、,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeNightExpressions(value: string): string {
  return value
    .replace(/今晚/g, "今天晚上")
    .replace(/今夜/g, "今天夜里")
    .replace(/明晚/g, "明天晚上")
    .replace(/明夜/g, "明天夜里");
}

function extractMatterText(transcript: string): string {
  return cleanTranscript(
    transcript
      .replace(DATE_PATTERN, " ")
      .replace(SLASH_DATE_PATTERN, " ")
      .replace(RELATIVE_DATE_PATTERN, " ")
      .replace(OFFSET_DATE_PATTERN, " ")
      .replace(WEEKDAY_PATTERN, " ")
      .replace(TIME_PATTERN, " ")
      .replace(COLON_TIME_PATTERN, " "),
  );
}

export function parseSpeechTranscript(
  transcript: string,
  now = new Date(),
  confidence: number | null = null,
): SpeechParseDraft {
  const rawTranscript = transcript.trim();
  const normalizedTranscript = normalizeNightExpressions(normalizeChineseVariants(rawTranscript));
  let parsedDate: string | null = null;
  let parsedTime: string | null = null;
  let midnightRollsToNextDay = false;
  let rolledMidnightTime: string | null = null;

  for (const match of normalizedTranscript.matchAll(DATE_PATTERN)) {
    const normalized = normalizeDate(match[1], match[2], match[3], now);
    if (normalized) parsedDate = normalized;
  }

  for (const match of normalizedTranscript.matchAll(SLASH_DATE_PATTERN)) {
    const normalized = normalizeDate(match[1], match[2], match[3], now);
    if (normalized) parsedDate = normalized;
  }

  for (const match of normalizedTranscript.matchAll(RELATIVE_DATE_PATTERN)) {
    const offset = match[1] === "今天" ? 0 : match[1] === "明天" ? 1 : match[1] === "后天" ? 2 : 3;
    parsedDate = dateToLocalString(addDays(now, offset));
  }

  for (const match of normalizedTranscript.matchAll(OFFSET_DATE_PATTERN)) {
    const offset = parseChineseNumber(match[1]);
    if (offset !== null) parsedDate = dateToLocalString(addDays(now, offset));
  }

  for (const match of normalizedTranscript.matchAll(WEEKDAY_PATTERN)) {
    const normalized = dateForWeekday(match[1], match[2], now);
    if (normalized) parsedDate = normalized;
  }

  for (const match of normalizedTranscript.matchAll(TIME_PATTERN)) {
    const normalized = normalizeTime(match[1], match[2], match[3], match[4], match[5], match[6]);
    if (normalized) {
      parsedTime = normalized;
      const period = match[1] ?? "";
      const hour = parseChineseNumber(match[2]);
      const rollsAtTwelve = ["晚", "晚上", "夜里", "傍晚", "深夜", "午夜", "半夜", "后半夜"].includes(period) && hour === 12;
      const rollsAtZero = ["深夜", "午夜", "半夜", "后半夜"].includes(period) && hour === 0;
      if (rollsAtTwelve || rollsAtZero) {
        midnightRollsToNextDay = true;
        const minutePart = normalized.split(":")[1] ?? "00";
        rolledMidnightTime = parseTimeInput(`0:${minutePart}`);
      }
    }
  }

  for (const match of normalizedTranscript.matchAll(COLON_TIME_PATTERN)) {
    const normalized = parseTimeInput(`${match[1]}:${match[2]}`);
    if (normalized) parsedTime = normalized;
  }

  if (midnightRollsToNextDay) {
    const baseDate = parsedDate ? new Date(`${parsedDate}T00:00:00`) : now;
    parsedDate = dateToLocalString(addDays(baseDate, 1));
    parsedTime = rolledMidnightTime ?? parsedTime;
  }

  const warnings: string[] = [];
  if (parsedDate && !parsedTime) warnings.push("已识别日期，请补充具体时刻后才会触发定时提醒");
  if (!parsedDate && parsedTime) warnings.push("已识别时刻，请补充发生日期后才会形成完整的定时提醒");
  if (!parsedDate && !parsedTime && rawTranscript) warnings.push("没有识别到日期或时刻，可以继续手动填写");

  return {
    rawTranscript,
    // 兼容旧调用方的“事项文本”字段；编辑区使用 rawTranscript，避免日期时刻从用户可见文字消失。
    parsedText: extractMatterText(normalizedTranscript),
    parsedDate,
    parsedTime,
    parseWarnings: warnings,
    confidence,
  };
}
