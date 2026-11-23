import { formatOccurrenceFromNow, formatReminderMeta, getColorStage, getOccurrenceAt, sortLockScreenItems, stageColors, truncateReminderText } from "./rules";
import { getReminderSymbol } from "./symbols";
import { CUSTOM_BACKGROUND_ID } from "./types";
import type { DisplaySettings, TodoItem } from "./types";

interface NativeLockRemindAndroid {
  applyLockScreenWallpaper(payload: Record<string, unknown>): Promise<{ status: string; path?: string; message?: string; errorCode?: string }>;
  scheduleLockScreenWallpaperRefreshes(payload: Record<string, unknown>): Promise<{ status: string; message?: string }>;
  updateLockScreenWidget(payload: { widgetText: string }): Promise<{ status: string }>;
  isAvailable(): boolean;
}

export type AndroidSurfaceStatus = "APPLIED" | "UPDATED" | "UNAVAILABLE" | "FAILED" | "NOT_ANDROID";

export interface AndroidSurfaceResult {
  status: AndroidSurfaceStatus;
  message: string;
}

function getNativeModule(): NativeLockRemindAndroid | null {
  if (getPlatformOS() !== "android") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireNativeModule } = require("expo-modules-core") as {
      requireNativeModule: <T>(moduleName: string) => T;
    };
    return requireNativeModule<NativeLockRemindAndroid>("LockRemindAndroid");
  } catch {
    return null;
  }
}

function getPlatformOS(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("react-native") as { Platform: { OS: string } }).Platform.OS;
  } catch {
    return "web";
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Android 原生壁纸设置失败，请检查系统权限后重试。";
}

export function createAndroidWallpaperPayload(items: TodoItem[], settings: DisplaySettings, now = new Date()) {
  const visibleItems = sortLockScreenItems(
    items.filter((item) => item.status === "ACTIVE" && item.showOnLockScreen !== false),
    now,
  );
  return {
    backgroundId: settings.backgroundId,
    backgroundUri: settings.backgroundId === CUSTOM_BACKGROUND_ID ? settings.customBackgroundUri : null,
    displayMode: settings.displayMode,
    lockScreenPosition: settings.lockScreenPosition,
    items: visibleItems.map((item) => {
        const stage = getColorStage(item, now);
        return {
          id: item.id,
          text: truncateReminderText(item.text),
          symbol: item.symbolType === "textBadge" ? item.symbolValue : getReminderSymbol(item.symbolValue, item.symbolType).label,
          time: formatOccurrenceFromNow(item, now),
          meta: formatReminderMeta(item, stage),
          statusColor: stageColors[stage].solid,
          occurrenceAt: getOccurrenceAt(item, now)?.getTime() ?? null,
          repeatDaily: item.repeatDaily,
          occurTime: item.occurTime,
        };
      }),
  };
}

export type AndroidWallpaperRefreshStatus = "SCHEDULED" | "UNAVAILABLE" | "FAILED" | "NOT_ANDROID";

export async function syncAndroidWallpaperRefreshes(
  items: TodoItem[],
  settings: DisplaySettings,
  now = new Date(),
): Promise<{ status: AndroidWallpaperRefreshStatus; message?: string }> {
  if (getPlatformOS() !== "android") return { status: "NOT_ANDROID" };
  const nativeModule = getNativeModule();
  if (!nativeModule || !nativeModule.scheduleLockScreenWallpaperRefreshes) return { status: "UNAVAILABLE" };
  try {
    const result = await nativeModule.scheduleLockScreenWallpaperRefreshes(createAndroidWallpaperPayload(items, settings, now));
    return result.status === "SCHEDULED"
      ? { status: "SCHEDULED", message: result.message }
      : { status: "FAILED", message: result.message ?? "后台壁纸刷新暂时无法排程" };
  } catch (error) {
    return { status: "FAILED", message: errorMessage(error) };
  }
}

export function buildAndroidWidgetText(items: TodoItem[], settings: DisplaySettings, now = new Date()): string {
  const payload = createAndroidWallpaperPayload(items, settings, now);
  const lines = (payload.items as { text: string; symbol: string; time: string }[]).slice(0, 3).map((item) => {
    if (settings.displayMode === "SYMBOL") return `${item.symbol}  ${item.time}`;
    if (settings.displayMode === "TEXT") return `${item.text}  ${item.time}`;
    return `${item.symbol}  ${item.text}  ${item.time}`;
  });
  return lines.join("\n") || "暂时没有要显示的提醒";
}

export async function applyAndroidLockScreen(items: TodoItem[], settings: DisplaySettings): Promise<AndroidSurfaceResult> {
  const nativeModule = getNativeModule();
  if (getPlatformOS() !== "android") return { status: "NOT_ANDROID", message: "锁屏壁纸一键设置仅支持 Android。" };
  if (!nativeModule) return { status: "UNAVAILABLE", message: "当前运行环境没有 Android 原生模块，请使用 Android development build。" };
  if (!nativeModule.isAvailable()) return { status: "UNAVAILABLE", message: "Android 原生模块尚未准备好，请重新打开 development build。" };
  try {
    const result = await nativeModule.applyLockScreenWallpaper(createAndroidWallpaperPayload(items, settings));
    if (result.status !== "APPLIED") {
      return { status: "FAILED", message: result.message ?? "Android 锁屏壁纸没有应用成功，请检查系统权限。" };
    }
    try {
      await nativeModule.updateLockScreenWidget({ widgetText: buildAndroidWidgetText(items, settings) });
      return { status: "APPLIED", message: "锁屏壁纸已更新。" };
    } catch {
      return { status: "APPLIED", message: "锁屏壁纸已更新；小组件稍后可重试。" };
    }
  } catch (error) {
    return { status: "FAILED", message: errorMessage(error) };
  }
}
