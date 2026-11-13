import type {
  ColorStage,
  DisplayMode,
  DisplayProjection,
  TodoItem,
} from "./types";

export function getColorStage(item: Pick<TodoItem, "occurAt" | "status">, now = new Date()): ColorStage {
  if (item.status === "COMPLETED" || item.status === "DELETED") return "GRAY";
  if (!item.occurAt) return "GREEN";

  const deltaMs = new Date(item.occurAt).getTime() - now.getTime();
  const deltaHours = deltaMs / (1000 * 60 * 60);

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

export function formatOccurrence(occurAt: string | null): string {
  if (!occurAt) return "未设时间";
  const date = new Date(occurAt);
  if (Number.isNaN(date.getTime())) return "时间待修正";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const stageColors: Record<ColorStage, { solid: string; soft: string; label: string }> = {
  GREEN: { solid: "#6FA77A", soft: "#E5F0E5", label: "从容" },
  YELLOW: { solid: "#C79C4A", soft: "#F7EFD9", label: "临近" },
  RED: { solid: "#C96857", soft: "#F8E4DF", label: "紧迫" },
  GRAY: { solid: "#8D9591", soft: "#E9ECEA", label: "已到" },
};
