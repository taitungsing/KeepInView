import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance, AndroidNotificationVisibility } from "expo-notifications";
import { buildNotificationBody, canScheduleItem, getFutureNotificationOccurrences } from "./notification-rules";
import type { DisplaySettings, TodoItem } from "./types";

const CHANNEL_ID = "lockremind-reminders";
const NOTIFICATION_KIND = "lockremind-reminder";
let handlerConfigured = false;

export type NotificationSyncStatus = "SYNCED" | "DISABLED" | "DENIED" | "UNAVAILABLE" | "FAILED";

export interface NotificationSyncResult {
  status: NotificationSyncStatus;
  scheduledCount: number;
}

function isNativeNotificationsAvailable() {
  return Platform.OS === "ios" || Platform.OS === "android";
}

function configureNotificationHandler() {
  if (!isNativeNotificationsAvailable() || handlerConfigured) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  handlerConfigured = true;
}

async function configureAndroidChannel(settings: DisplaySettings) {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "提醒事项",
    description: "锁屏提醒事项的本机通知",
    importance: AndroidImportance.HIGH,
    sound: settings.soundEnabled ? "default" : null,
    vibrationPattern: settings.vibrationEnabled ? [0, 250, 150, 250] : [0],
    enableVibrate: settings.vibrationEnabled,
    enableLights: true,
    lightColor: "#6FA77A",
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    showBadge: true,
  });
}

async function cancelExistingReminderNotifications() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((request) => request.content.data?.kind === NOTIFICATION_KIND)
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );
}

export async function rebuildReminderNotifications(
  items: TodoItem[],
  settings: DisplaySettings,
  now = new Date(),
): Promise<NotificationSyncResult> {
  if (!isNativeNotificationsAvailable()) return { status: "UNAVAILABLE", scheduledCount: 0 };
  configureNotificationHandler();

  try {
    await cancelExistingReminderNotifications();
    if (!settings.notificationsEnabled) return { status: "DISABLED", scheduledCount: 0 };

    const permissions = await Notifications.requestPermissionsAsync();
    if (permissions.status !== "granted") return { status: "DENIED", scheduledCount: 0 };
    await configureAndroidChannel(settings);

    let scheduledCount = 0;
    for (const item of items) {
      if (!canScheduleItem(item)) continue;
      const body = buildNotificationBody(item, settings.displayMode);
      const occurrences = getFutureNotificationOccurrences(item, now);
      for (const occurrence of occurrences) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "锁屏提醒",
            body,
            sound: settings.soundEnabled ? "default" : false,
            vibrate: settings.vibrationEnabled ? [0, 250, 150, 250] : [0],
            priority: "high",
            color: "#17302D",
            data: { kind: NOTIFICATION_KIND, reminderId: item.id, occurrence: occurrence.key },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: occurrence.date,
            ...(Platform.OS === "android" ? { channelId: CHANNEL_ID } : {}),
          },
        });
        scheduledCount += 1;
      }
    }
    return { status: "SYNCED", scheduledCount };
  } catch {
    return { status: "FAILED", scheduledCount: 0 };
  }
}
