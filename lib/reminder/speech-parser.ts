import { getLocalDateString, parseDateInput, parseTimeInput } from "./rules";
import type { SpeechParseDraft } from "./types";

const DATE_PATTERN = /(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日?/g;
const SLASH_DATE_PATTERN = /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/g;
const TIME_PATTERN = /(凌晨|早上|上午|中午|下午|晚上|傍晚)?\s*(\d{1,2})\s*(?:点|时|:|：)\s*(\d{1,2})?\s*分?/g;

function nextDay(date: Date): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + 1);
  return result;
}

function normalizeDate(yearText: string | undefined, monthText: string, dayText: string, now: Date): string | null {
  const year = yearText ? Number(yearText) : now.getFullYear();
  const month = Number(monthText);
  const day = Number(dayText);
  const candidate = new Date(year, month - 1, day);
  if (candidate.getFullYear() !== year || candidate.getMonth() !== month - 1 || candidate.getDate() !== day) return null;
  return parseDateInput(
    `${candidate.getFullYear()}-${candidate.getMonth() + 1}-${candidate.getDate()}`,
  );
}

function normalizeTime(period: string | undefined, hourText: string, minuteText: string | undefined): string | null {
  let hour = Number(hourText);
  const minute = minuteText ? Number(minuteText) : 0;
  if (minute > 59) return null;
  if (["下午", "晚上", "傍晚"].includes(period ?? "") && hour < 12) hour += 12;
  if (period === "中午" && hour < 11) hour += 12;
  if (period === "凌晨" && hour === 12) hour = 0;
  return parseTimeInput(`${hour}:${minute.toString().padStart(2, "0")}`);
}

function cleanTranscript(transcript: string, ranges: Array<[number, number]>): string {
  let text = transcript;
  for (const [start, end] of ranges.sort((a, b) => b[0] - a[0])) {
    text = `${text.slice(0, start)} ${text.slice(end)}`;
  }
  return text
    .replace(/^(请|帮我|提醒我|记得|安排|设置|帮忙)\s*/g, "")
    .replace(/[，。；;、,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseSpeechTranscript(
  transcript: string,
  now = new Date(),
  confidence: number | null = null,
): SpeechParseDraft {
  const rawTranscript = transcript.trim();
  let parsedDate: string | null = null;
  let parsedTime: string | null = null;
  const ranges: Array<[number, number]> = [];

  for (const match of rawTranscript.matchAll(DATE_PATTERN)) {
    const normalized = normalizeDate(match[1], match[2], match[3], now);
    if (normalized) {
      parsedDate = normalized;
      ranges.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
    }
  }

  for (const match of rawTranscript.matchAll(SLASH_DATE_PATTERN)) {
    const normalized = parseDateInput(`${match[1]}-${match[2]}-${match[3]}`);
    if (normalized) {
      parsedDate = normalized;
      ranges.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
    }
  }

  for (const match of rawTranscript.matchAll(TIME_PATTERN)) {
    const normalized = normalizeTime(match[1], match[2], match[3]);
    if (normalized) {
      parsedTime = normalized;
      ranges.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
    }
  }

  const warnings: string[] = [];
  if (!parsedDate && parsedTime) {
    const today = getLocalDateString(now);
    const [hour, minute] = parsedTime.split(":").map(Number);
    const spokenToday = new Date(now);
    spokenToday.setHours(hour, minute, 0, 0);
    parsedDate = spokenToday.getTime() < now.getTime() ? getLocalDateString(nextDay(now)) : today;
  }
  if (parsedDate && !parsedTime) warnings.push("已识别日期，请补充具体时刻后才会触发定时提醒");
  if (!parsedDate && !parsedTime && rawTranscript) warnings.push("没有识别到日期或时刻，可以继续手动填写");

  return {
    rawTranscript,
    parsedText: cleanTranscript(rawTranscript, ranges),
    parsedDate,
    parsedTime,
    parseWarnings: warnings,
    confidence,
  };
}
