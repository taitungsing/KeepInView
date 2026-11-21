import type { SymbolType } from "./types";

export interface ReminderSymbol {
  id: string;
  label: string;
  type: SymbolType;
  category: string;
  hint: string;
}

export const DEFAULT_REMINDER_SYMBOL_ID = "alarm";

export const REMINDER_SYMBOLS: ReminderSymbol[] = [
  { id: "date", label: "💞", type: "emoji", category: "社交", hint: "约会" },
  { id: "banquet", label: "🍽️", type: "emoji", category: "社交", hint: "赴宴" },
  { id: "phone", label: "☎️", type: "emoji", category: "社交", hint: "电话" },
  { id: "chat", label: "💬", type: "emoji", category: "社交", hint: "聊天" },
  { id: "meeting", label: "🗓️", type: "emoji", category: "工作", hint: "会议" },
  { id: "briefcase", label: "💼", type: "emoji", category: "工作", hint: "工作" },
  { id: "email", label: "✉️", type: "emoji", category: "工作", hint: "邮件" },
  { id: "bank", label: "🏦", type: "emoji", category: "银行", hint: "银行" },
  { id: "money", label: "💰", type: "emoji", category: "银行", hint: "缴费" },
  { id: "repayment", label: "💳", type: "emoji", category: "银行", hint: "还款" },
  { id: "ticket", label: "🎫", type: "emoji", category: "交通", hint: "买票" },
  { id: "train", label: "🚆", type: "emoji", category: "交通", hint: "赶车" },
  { id: "bus", label: "🚌", type: "emoji", category: "交通", hint: "公交" },
  { id: "flight", label: "✈️", type: "emoji", category: "交通", hint: "飞机" },
  { id: "class", label: "📚", type: "emoji", category: "学习", hint: "上课" },
  { id: "exam", label: "📝", type: "emoji", category: "学习", hint: "考试" },
  { id: "read", label: "📖", type: "emoji", category: "学习", hint: "阅读" },
  { id: "haircut", label: "💇", type: "emoji", category: "生活", hint: "理发" },
  { id: "grocery", label: "🛒", type: "emoji", category: "生活", hint: "超市购物" },
  { id: "light", label: "💡", type: "emoji", category: "生活", hint: "关灯" },
  { id: "clean", label: "🧹", type: "emoji", category: "生活", hint: "打扫" },
  { id: "medicine", label: "💊", type: "emoji", category: "健康", hint: "吃药" },
  { id: "doctor", label: "🩺", type: "emoji", category: "健康", hint: "看医生" },
  { id: "exercise", label: "🏃", type: "emoji", category: "健康", hint: "健身/运动" },
  { id: "home", label: "🏠", type: "emoji", category: "家庭", hint: "回家" },
  { id: "family", label: "👨‍👩‍👧", type: "emoji", category: "家庭", hint: "家人" },
  { id: "sleep", label: "😴", type: "emoji", category: "休息", hint: "睡觉" },
  { id: "break", label: "☕", type: "emoji", category: "休息", hint: "休息" },
  { id: "luggage", label: "🧳", type: "emoji", category: "旅行", hint: "行李" },
  { id: "map", label: "🗺️", type: "emoji", category: "旅行", hint: "行程" },
  { id: "birthday", label: "🎂", type: "emoji", category: "庆祝", hint: "生日" },
  { id: "balloon", label: "🎈", type: "emoji", category: "庆祝", hint: "气球" },
  { id: "party", label: "🎉", type: "emoji", category: "庆祝", hint: "礼花" },
  { id: "star", label: "⭐", type: "emoji", category: "其他", hint: "星星" },
  { id: "heart", label: "❤️", type: "emoji", category: "其他", hint: "心形" },
  { id: "alarm", label: "⏰", type: "emoji", category: "其他", hint: "提醒" },
  { id: "dot", label: "•", type: "emoji", category: "其他", hint: "通用" },
];

export const SYMBOL_CATEGORIES = [
  "社交",
  "工作",
  "交通",
  "学习",
  "生活",
  "银行",
  "健康",
  "家庭",
  "旅行",
  "庆祝",
  "休息",
  "其他",
] as const;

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
