import type {
  ColorStage,
  DisplayMode,
  DisplayProjection,
  TodoItem,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function getLocalDateString(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getLocalTimeString(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function getDefaultDateForTime(timeValue: string, now = new Date()): string {
  const normalized = parseTimeInput(timeValue);
  const date = new Date(now);
  if (normalized) {
    const [hour, minute] = normalized.split(":").map(Number);
    if (hour * 60 + minute <= now.getHours() * 60 + now.getMinutes()) date.setDate(date.getDate() + 1);
  }
  return getLocalDateString(date);
}

export function getDateInputPlaceholder(now = new Date()): string {
  return formatDateInputValue(getLocalDateString(now), now);
}

export function getTimeInputPlaceholder(now = new Date()): string {
  const rounded = new Date(now);
  rounded.setMinutes(0, 0, 0);
  rounded.setHours(rounded.getHours() + (now.getMinutes() > 0 ? 3 : 2));
  return getLocalTimeString(rounded).replace(":", "");
}

export function parseDateInput(value: string, now = new Date()): string | null {
  const trimmed = value.trim();
  const canonicalMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const compactMatch = trimmed.match(/^(?:(\d{4}))?(\d{2})(\d{2})$/);
  const match = canonicalMatch ?? compactMatch;
  if (!match) return null;
  const [, yearText, monthText, dayText] = canonicalMatch
    ? match
    : [match[0], match[1] ?? String(now.getFullYear()), match[2], match[3]];
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return `${yearText}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseTimeInput(value: string): string | null {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{1,2}):([0-5]\d)$/);
  const compactMatch = trimmed.match(/^(\d{2})([0-5]\d)$/);
  if (compactMatch) {
    const hour = Number(compactMatch[1]);
    if (hour > 23) return null;
    return `${compactMatch[1]}:${compactMatch[2]}`;
  }
  if (!match) return null;
  const hour = Number(match[1]);
  if (hour > 23) return null;
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

export function formatDateInputValue(value: string | null, now = new Date()): string {
  if (!value) return "";
  const normalized = parseDateInput(value, now);
  if (!normalized) return value;
  const [year, month, day] = normalized.split("-");
  return Number(year) === now.getFullYear() ? `${month}${day}` : `${year}${month}${day}`;
}

export function formatTimeInputValue(value: string | null): string {
  if (!value) return "";
  const normalized = parseTimeInput(value);
  return normalized ? normalized.replace(":", "") : value;
}

export function formatReminderMeta(
  item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily" | "isImportant" | "isUrgent">,
  stage: ColorStage,
): string {
  const parts = [formatOccurrence(item)];
  if (item.repeatDaily && !parts[0].startsWith("每日")) parts.push("每日");
  if (item.isUrgent) parts.push("紧急");
  if (item.isImportant) parts.push("重要");
  if (stage === "GRAY") parts.push("到点");
  return parts.join(" · ");
}

export function combineLocalDateTime(dateValue: string | null, timeValue: string | null): Date | null {
  if (!dateValue || !timeValue) return null;
  const date = parseDateInput(dateValue);
  const time = parseTimeInput(timeValue);
  if (!date || !time) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

export function toLocalIso(dateValue: string, timeValue: string): string | null {
  return combineLocalDateTime(dateValue, timeValue)?.toISOString() ?? null;
}

export function getOccurrenceAt(
  item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily">,
  now = new Date(),
): Date | null {
  if (item.repeatDaily && item.occurTime) {
    const today = combineLocalDateTime(getLocalDateString(now), item.occurTime);
    if (!today) return null;
    return today.getTime() <= now.getTime() ? new Date(today.getTime() + DAY_MS) : today;
  }
  return combineLocalDateTime(item.occurDate, item.occurTime);
}

export function sortLockScreenItems<T extends Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily" | "createdAt">>(
  items: T[],
  now = new Date(),
): T[] {
  return items
    .map((item, index) => ({ item, index, occurrence: getOccurrenceAt(item, now) }))
    .sort((a, b) => {
      const aTime = a.occurrence?.getTime();
      const bTime = b.occurrence?.getTime();
      const aGroup = aTime === undefined ? 2 : aTime <= now.getTime() ? 1 : 0;
      const bGroup = bTime === undefined ? 2 : bTime <= now.getTime() ? 1 : 0;
      if (aGroup !== bGroup) return aGroup - bGroup;
      if (aTime !== undefined && bTime !== undefined && aTime !== bTime) return aTime - bTime;
      return a.index - b.index;
    })
    .map(({ item }) => item);
}

export function getColorStage(
  item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily" | "status">,
  now = new Date(),
): ColorStage {
  if (item.status === "COMPLETED" || item.status === "DELETED") return "GRAY";
  const occurrence = getOccurrenceAt(item, now);
  if (!occurrence) return "GREEN";

  const deltaHours = (occurrence.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (deltaHours <= 0) return "GRAY";
  if (deltaHours <= 2) return "RED";
  if (deltaHours <= 24) return "YELLOW";
  return "GREEN";
}

export function getDisplayProjection(mode: DisplayMode): DisplayProjection {
  return {
    showText: mode === "TEXT" || mode === "TEXT_SYMBOL",
    showSymbol: mode === "SYMBOL" || mode === "TEXT_SYMBOL",
    showTime: true,
  };
}

export function formatOccurrence(
  item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily">,
  now = new Date(),
): string {
  if (item.repeatDaily && item.occurTime) return `每日 ${item.occurTime}`;
  const chineseDate = item.occurDate
    ? (() => {
        const [, month, day] = item.occurDate.split("-");
        return `${Number(month)}月${Number(day)}日`;
      })()
    : null;
  if (chineseDate && item.occurTime) return `${chineseDate} · ${item.occurTime}`;
  if (chineseDate) return `${chineseDate} · 时刻待补`;
  if (item.occurTime) return `时间 ${item.occurTime} · 日期待补`;
  return "未设时间";
}

export function formatOccurrenceFromNow(
  item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily">,
  now = new Date(),
): string {
  const occurrence = getOccurrenceAt(item, now);
  if (!occurrence) return formatOccurrence(item, now);
  return `${occurrence.getMonth() + 1}月${occurrence.getDate()}日 ${String(occurrence.getHours()).padStart(2, "0")}:${String(occurrence.getMinutes()).padStart(2, "0")}`;
}

export function isValidBadge(value: string): boolean {
  return /^[\u3400-\u9fff]{1,2}$/.test(value.trim());
}

export function truncateReminderText(value: string, limit = 12): string {
  return Array.from(value.trim()).slice(0, limit).join("");
}

export function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const stageColors: Record<ColorStage, { solid: string; soft: string; label: string }> = {
  GREEN: { solid: "#6FA77A", soft: "#E5F0E5", label: "从容" },
  YELLOW: { solid: "#C79C4A", soft: "#F7EFD9", label: "临近" },
  RED: { solid: "#C96857", soft: "#F8E4DF", label: "紧迫" },
  GRAY: { solid: "#8D9591", soft: "#E9ECEA", label: "到点" },
};
