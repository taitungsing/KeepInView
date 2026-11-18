import { combineLocalDateTime, getLocalDateString, parseTimeInput } from "./rules";
import { getReminderSymbol } from "./symbols";
import type { DisplayMode, TodoItem } from "./types";

export interface NotificationOccurrence {
  date: Date;
  key: string;
}

export function getFutureNotificationOccurrences(item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily" | "lastCompletedDate">, now = new Date(), dailyDays = 30): NotificationOccurrence[] {
  if (!item.occurTime) return [];
  if (!item.repeatDaily && item.occurDate) {
    const date = combineLocalDateTime(item.occurDate, item.occurTime);
    return date && date.getTime() > now.getTime() ? [{ date, key: `${item.occurDate}T${item.occurTime}` }] : [];
  }
  if (!item.repeatDaily) return [];

  const results: NotificationOccurrence[] = [];
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let offset = 0; offset < dailyDays; offset += 1) {
    const day = new Date(firstDay);
    day.setDate(firstDay.getDate() + offset);
    const dateValue = getLocalDateString(day);
    const date = combineLocalDateTime(dateValue, item.occurTime);
    if (!date || date.getTime() <= now.getTime()) continue;
    if (item.lastCompletedDate === dateValue) continue;
    results.push({ date, key: `${dateValue}T${item.occurTime}` });
  }
  return results;
}

export function buildNotificationBody(item: Pick<TodoItem, "text" | "symbolType" | "symbolValue">, displayMode: DisplayMode): string {
  const symbol = item.symbolType === "textBadge" ? item.symbolValue.trim() : getReminderSymbol(item.symbolValue, item.symbolType).label;
  if (displayMode === "SYMBOL") return symbol;
  if (displayMode === "TEXT") return item.text.trim();
  return `${symbol}  ${item.text.trim()}`;
}

export function canScheduleItem(
  item: Pick<TodoItem, "occurDate" | "occurTime" | "repeatDaily" | "lastCompletedDate" | "status" | "showOnLockScreen">,
): boolean {
  return (
    item.status === "ACTIVE" &&
    item.showOnLockScreen !== false &&
    Boolean(parseTimeInput(item.occurTime ?? "")) &&
    (item.repeatDaily || Boolean(item.occurDate))
  );
}
