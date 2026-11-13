export type TodoStatus = "ACTIVE" | "COMPLETED" | "EXPIRED" | "DELETED";
export type ColorStage = "GREEN" | "YELLOW" | "RED" | "GRAY";
export type DisplayMode = "TEXT" | "SYMBOL" | "TEXT_SYMBOL";

export interface TodoItem {
  id: string;
  text: string;
  occurAt: string | null;
  isImportant: boolean;
  isUrgent: boolean;
  symbolId: string;
  status: TodoStatus;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface DisplaySettings {
  displayMode: DisplayMode;
  backgroundId: string;
}

export interface ReminderBackground {
  id: string;
  name: string;
  uri: string;
  fallbackColor: string;
  inkColor: string;
  accentColor: string;
}

export interface DisplayProjection {
  showText: boolean;
  showSymbol: boolean;
  showTime: true;
}
