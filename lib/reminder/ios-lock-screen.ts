import { formatOccurrenceFromNow, getColorStage, stageColors } from "./rules";
import { getReminderSymbol } from "./symbols";
import type { DisplaySettings, TodoItem } from "./types";

interface NativeLockRemindIos {
  prepareLockScreenImage(payload: Record<string, unknown>): Promise<{ path?: string; savedToPhotosAttempted?: boolean }>;
}

export type IosSurfaceStatus = "PREPARED" | "NOT_IOS" | "UNAVAILABLE" | "FAILED";

export interface IosSurfaceResult {
  status: IosSurfaceStatus;
  message: string;
  path?: string;
}

function getPlatformOS(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("react-native") as { Platform: { OS: string } }).Platform.OS;
  } catch {
    return "web";
  }
}

function getNativeModule(): NativeLockRemindIos | null {
  if (getPlatformOS() !== "ios") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireNativeModule } = require("expo-modules-core") as {
      requireNativeModule: <T>(moduleName: string) => T;
    };
    return requireNativeModule<NativeLockRemindIos>("LockRemindIos");
  } catch {
    return null;
  }
}

export function createIosLockScreenPayload(items: TodoItem[], settings: DisplaySettings, now = new Date()) {
  return {
    displayMode: settings.displayMode,
    backgroundId: settings.backgroundId,
    items: items
      .filter((item) => item.status === "ACTIVE" && item.showOnLockScreen !== false)
      .map((item) => ({
        id: item.id,
        text: settings.displayMode === "SYMBOL" ? "" : item.text,
        symbol:
          settings.displayMode === "TEXT"
            ? ""
            : item.symbolType === "textBadge"
              ? item.symbolValue
              : getReminderSymbol(item.symbolValue, item.symbolType).label,
        time: formatOccurrenceFromNow(item, now),
        statusColor: stageColors[getColorStage(item, now)].solid,
      })),
  };
}

export function buildIosWidgetLines(items: TodoItem[], settings: DisplaySettings, now = new Date()): string[] {
  const payload = createIosLockScreenPayload(items, settings, now);
  return payload.items.slice(0, 3).map((item) => {
    if (settings.displayMode === "SYMBOL") return `${item.symbol}  ${item.time}`;
    if (settings.displayMode === "TEXT") return `${item.text}  ${item.time}`;
    return `${item.symbol}  ${item.text}  ${item.time}`;
  });
}

export async function prepareIosLockScreen(items: TodoItem[], settings: DisplaySettings): Promise<IosSurfaceResult> {
  if (getPlatformOS() !== "ios") {
    return { status: "NOT_IOS", message: "锁屏图片引导仅支持 iOS；Android 使用一键锁屏壁纸。" };
  }
  const nativeModule = getNativeModule();
  if (!nativeModule) {
    return { status: "UNAVAILABLE", message: "当前运行环境没有 iOS 原生模块，请使用 iOS development build。" };
  }
  try {
    const result = await nativeModule.prepareLockScreenImage(createIosLockScreenPayload(items, settings));
    return {
      status: "PREPARED",
      path: result.path,
      message: "锁屏图片已生成并尝试保存到照片，请按引导手动设置为锁定屏幕。",
    };
  } catch {
    return { status: "FAILED", message: "iOS 锁屏图片生成失败，请检查照片权限后重试。" };
  }
}
