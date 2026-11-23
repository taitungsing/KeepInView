export type TodoStatus = "ACTIVE" | "COMPLETED" | "DELETED";
export type ColorStage = "GREEN" | "YELLOW" | "RED" | "GRAY";
export type DisplayMode = "TEXT" | "SYMBOL" | "TEXT_SYMBOL";
export type LockScreenPosition = "TOP" | "CENTER" | "BOTTOM";
export type SymbolType = "emoji" | "textBadge";
export const CUSTOM_BACKGROUND_ID = "custom-upload";

export interface TodoItem {
  id: string;
  text: string;
  occurDate: string | null;
  occurTime: string | null;
  isImportant: boolean;
  isUrgent: boolean;
  symbolType: SymbolType;
  symbolValue: string;
  repeatDaily: boolean;
  /** Old local records omit this field; absence means enabled. */
  showOnLockScreen?: boolean;
  lastCompletedDate: string | null;
  status: TodoStatus;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface DisplaySettings {
  displayMode: DisplayMode;
  lockScreenPosition: LockScreenPosition;
  backgroundId: string;
  customBackgroundUri: string | null;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface ReminderBackground {
  id: string;
  name: string;
  source?: number | { uri: string };
  fallbackColor: string;
  inkColor: string;
  accentColor: string;
}

export interface DisplayProjection {
  showText: boolean;
  showSymbol: boolean;
  showTime: true;
}

export interface SpeechParseDraft {
  rawTranscript: string;
  parsedText: string;
  parsedDate: string | null;
  parsedTime: string | null;
  parseWarnings: string[];
  confidence: number | null;
}
