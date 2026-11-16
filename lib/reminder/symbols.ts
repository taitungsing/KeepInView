import type { SymbolType } from "./types";

export interface ReminderSymbol {
  id: string;
  label: string;
  type: SymbolType;
  category: string;
  hint: string;
}

export const REMINDER_SYMBOLS: ReminderSymbol[] = [
  { id: "date", label: "💞", type: "emoji", category: "社交", hint: "约会" },
  { id: "banquet", label: "🍽️", type: "emoji", category: "社交", hint: "赴宴" },
  { id: "phone", label: "☎️", type: "emoji", category: "社交", hint: "电话" },
  { id: "meeting", label: "🗓️", type: "emoji", category: "工作", hint: "会议" },
  { id: "bank", label: "🏦", type: "emoji", category: "工作", hint: "银行" },
  { id: "ticket", label: "🎫", type: "emoji", category: "工作", hint: "买票" },
  { id: "train", label: "🚆", type: "emoji", category: "交通", hint: "赶车" },
  { id: "bus", label: "🚌", type: "emoji", category: "交通", hint: "公交" },
  { id: "class", label: "📚", type: "emoji", category: "学习", hint: "上课" },
  { id: "exam", label: "📝", type: "emoji", category: "学习", hint: "考试" },
  { id: "haircut", label: "💇", type: "emoji", category: "生活", hint: "理发" },
  { id: "grocery", label: "🛒", type: "emoji", category: "生活", hint: "超市购物" },
  { id: "light", label: "💡", type: "emoji", category: "生活", hint: "关灯" },
  { id: "sleep", label: "😴", type: "emoji", category: "休息", hint: "睡觉" },
  { id: "alarm", label: "⏰", type: "emoji", category: "其他", hint: "提醒" },
  { id: "dot", label: "•", type: "emoji", category: "其他", hint: "通用" },
];

export const SYMBOL_CATEGORIES = ["社交", "工作", "交通", "学习", "生活", "休息", "其他"] as const;

export function getReminderSymbol(value: string, type?: SymbolType): ReminderSymbol {
  return (
    REMINDER_SYMBOLS.find(
      (symbol) => (symbol.id === value || symbol.label === value) && (!type || symbol.type === type),
    ) ??
    (value.trim()
      ? { id: "legacy", label: value, type: type ?? "emoji", category: "其他", hint: "自定义符号" }
      : REMINDER_SYMBOLS.find((symbol) => symbol.id === "dot")!)
  );
}
