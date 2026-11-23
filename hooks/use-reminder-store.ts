import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_DISPLAY_SETTINGS } from "@/lib/reminder/backgrounds";
import {
  createId,
  getLocalDateString,
  parseDateInput,
  parseTimeInput,
  truncateReminderText,
} from "@/lib/reminder/rules";
import { syncAndroidWallpaperRefreshes } from "@/lib/reminder/android-wallpaper";
import { rebuildReminderNotifications } from "@/lib/reminder/notifications";
import { DEFAULT_REMINDER_SYMBOL_ID, getReminderSymbol } from "@/lib/reminder/symbols";
import type { DisplaySettings, LockScreenPosition, SymbolType, TodoItem } from "@/lib/reminder/types";
import { translate } from "@/lib/i18n";

const ITEMS_KEY = "lockremind.todo-items.v2";
const SETTINGS_KEY = "lockremind.display-settings.v1";

export interface NewTodoInput {
  text: string;
  occurDate: string | null;
  occurTime: string | null;
  isImportant: boolean;
  isUrgent: boolean;
  symbolType: SymbolType;
  symbolValue: string;
  repeatDaily: boolean;
  showOnLockScreen?: boolean;
}

function dateAndTimeFromLegacy(occurAt: unknown): { occurDate: string | null; occurTime: string | null } {
  if (typeof occurAt !== "string") return { occurDate: null, occurTime: null };
  const date = new Date(occurAt);
  if (Number.isNaN(date.getTime())) return { occurDate: null, occurTime: null };
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    occurDate: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    occurTime: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function migrateItem(raw: unknown): TodoItem | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const legacy = dateAndTimeFromLegacy(value.occurAt);
  const occurDate = typeof value.occurDate === "string" ? parseDateInput(value.occurDate) : legacy.occurDate;
  const occurTime = typeof value.occurTime === "string" ? parseTimeInput(value.occurTime) : legacy.occurTime;
  const symbolId = typeof value.symbolId === "string" && value.symbolId.trim() ? value.symbolId : DEFAULT_REMINDER_SYMBOL_ID;
  const rawSymbolValue = typeof value.symbolValue === "string" ? value.symbolValue : "";
  const hasSymbolValue = rawSymbolValue.trim().length > 0;
  const symbolType = value.symbolType === "textBadge" && hasSymbolValue ? "textBadge" : "emoji";
  const symbolValue =
    hasSymbolValue
      ? rawSymbolValue
      : getReminderSymbol(symbolId).label;
  const status = value.status === "COMPLETED" || value.status === "DELETED" ? value.status : "ACTIVE";
  const createdAt = typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString();
  const updatedAt = typeof value.updatedAt === "string" ? value.updatedAt : createdAt;
  return {
    id: typeof value.id === "string" ? value.id : createId(),
    text: truncateReminderText(typeof value.text === "string" ? value.text : "未命名提醒"),
    occurDate,
    occurTime,
    isImportant: value.isImportant === true,
    isUrgent: value.isUrgent === true,
    symbolType,
    symbolValue,
    repeatDaily: value.repeatDaily === true && Boolean(occurTime),
    showOnLockScreen: value.showOnLockScreen !== false,
    lastCompletedDate: typeof value.lastCompletedDate === "string" ? value.lastCompletedDate : null,
    status,
    createdAt,
    updatedAt,
    completedAt: typeof value.completedAt === "string" ? value.completedAt : null,
  };
}

function normalizeDisplaySettings(raw: unknown): DisplaySettings {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const lockScreenPosition: LockScreenPosition =
    value.lockScreenPosition === "TOP" || value.lockScreenPosition === "BOTTOM" || value.lockScreenPosition === "CENTER"
      ? value.lockScreenPosition
      : "CENTER";
  return { ...DEFAULT_DISPLAY_SETTINGS, ...value, lockScreenPosition } as DisplaySettings;
}

function isValidInput(input: Pick<NewTodoInput, "text" | "occurDate" | "occurTime" | "repeatDaily">): boolean {
  if (!input.text.trim()) return false;
  if (input.occurDate && !parseDateInput(input.occurDate)) return false;
  if (input.occurTime && !parseTimeInput(input.occurTime)) return false;
  if (input.repeatDaily && !input.occurTime) return false;
  return true;
}

export function useReminderStore() {
  const [items, setItems] = useState<TodoItem[]>([]);
  const [settings, setSettings] = useState<DisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notificationNotice, setNotificationNotice] = useState<string | null>(null);

  const persistItems = useCallback(async (nextItems: TodoItem[]) => {
    await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(nextItems));
  }, []);

  const persistSettings = useCallback(async (nextSettings: DisplaySettings) => {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings));
  }, []);

  const syncNotifications = useCallback(async (nextItems: TodoItem[], nextSettings: DisplaySettings) => {
    const result = await rebuildReminderNotifications(nextItems, nextSettings);
    if (result.status === "DENIED") {
      setNotificationNotice(translate("notificationPermissionDenied"));
    } else if (result.status === "FAILED") {
      setNotificationNotice(translate("notificationScheduleFailed"));
    } else if (result.status === "SYNCED" || result.status === "DISABLED") {
      setNotificationNotice(null);
    }
    const wallpaperRefresh = await syncAndroidWallpaperRefreshes(nextItems, nextSettings);
    if (wallpaperRefresh.status === "FAILED") {
      setNotificationNotice(translate("wallpaperRefreshFailed"));
    }
  }, []);

  const load = useCallback(async () => {
    setError(null);
    setHydrated(false);
    try {
      const [storedItems, storedSettings] = await Promise.all([
        AsyncStorage.getItem(ITEMS_KEY),
        AsyncStorage.getItem(SETTINGS_KEY),
      ]);
      const parsedItems: unknown = storedItems ? JSON.parse(storedItems) : [];
      const migratedItems = Array.isArray(parsedItems)
        ? parsedItems.map(migrateItem).filter((item): item is TodoItem => Boolean(item))
        : [];
      const nextSettings = normalizeDisplaySettings(storedSettings ? JSON.parse(storedSettings) : null);
      setItems(migratedItems);
      setSettings({ ...DEFAULT_DISPLAY_SETTINGS, ...nextSettings });
      void syncAndroidWallpaperRefreshes(migratedItems, nextSettings);
    } catch {
      setError(translate("localDataUnavailable"));
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const addItem = useCallback(
    async (input: NewTodoInput) => {
      const normalizedInput = {
        ...input,
        text: truncateReminderText(input.text),
        occurDate: input.occurDate ? parseDateInput(input.occurDate) : null,
        occurTime: input.occurTime ? parseTimeInput(input.occurTime) : null,
        symbolValue: input.symbolValue.trim(),
        showOnLockScreen: input.showOnLockScreen !== false,
      };
      if (!isValidInput(normalizedInput) || !normalizedInput.symbolValue) return false;
      const now = new Date().toISOString();
      const nextItem: TodoItem = {
        id: createId(),
        ...normalizedInput,
        status: "ACTIVE",
        lastCompletedDate: null,
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      };
      const nextItems = [...items, nextItem];
      setItems(nextItems);
      await persistItems(nextItems);
      void syncNotifications(nextItems, settings);
      return true;
    },
    [items, persistItems, settings, syncNotifications],
  );

  const updateItem = useCallback(
    async (id: string, patch: Partial<NewTodoInput>) => {
      const current = items.find((item) => item.id === id);
      if (!current) return false;
      const merged = {
        text: patch.text ?? current.text,
        occurDate: patch.occurDate === undefined ? current.occurDate : patch.occurDate,
        occurTime: patch.occurTime === undefined ? current.occurTime : patch.occurTime,
        isImportant: patch.isImportant ?? current.isImportant,
        isUrgent: patch.isUrgent ?? current.isUrgent,
        symbolType: patch.symbolType ?? current.symbolType,
        symbolValue: patch.symbolValue ?? current.symbolValue,
        repeatDaily: patch.repeatDaily ?? current.repeatDaily,
      };
      const normalizedInput = {
        ...merged,
        text: truncateReminderText(merged.text),
        occurDate: merged.occurDate ? parseDateInput(merged.occurDate) : null,
        occurTime: merged.occurTime ? parseTimeInput(merged.occurTime) : null,
        symbolValue: merged.symbolValue.trim(),
        showOnLockScreen: patch.showOnLockScreen === undefined ? current.showOnLockScreen : patch.showOnLockScreen,
      };
      if (!isValidInput(normalizedInput) || !normalizedInput.symbolValue) return false;
      const nextItems = items.map((item) =>
        item.id === id
          ? { ...item, ...normalizedInput, updatedAt: new Date().toISOString() }
          : item,
      );
      setItems(nextItems);
      await persistItems(nextItems);
      void syncNotifications(nextItems, settings);
      return true;
    },
    [items, persistItems, settings, syncNotifications],
  );

  const toggleComplete = useCallback(
    async (id: string) => {
      const today = getLocalDateString(new Date());
      const nextItems = items.map((item) => {
        if (item.id !== id) return item;
        const now = new Date().toISOString();
        if (item.repeatDaily) {
          const undo = item.lastCompletedDate === today;
          return {
            ...item,
            lastCompletedDate: undo ? null : today,
            completedAt: undo ? null : now,
            updatedAt: now,
          };
        }
        const completed = item.status !== "COMPLETED";
        return {
          ...item,
          status: completed ? "COMPLETED" : "ACTIVE",
          completedAt: completed ? now : null,
          updatedAt: now,
        } as TodoItem;
      });
      setItems(nextItems);
      await persistItems(nextItems);
      void syncNotifications(nextItems, settings);
    },
    [items, persistItems, settings, syncNotifications],
  );

  const restoreItem = useCallback(
    async (id: string) => {
      const nextItems = items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "ACTIVE" as const,
              lastCompletedDate: null,
              completedAt: null,
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
      setItems(nextItems);
      await persistItems(nextItems);
      void syncNotifications(nextItems, settings);
    },
    [items, persistItems, settings, syncNotifications],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const nextItems = items.map((item) =>
        item.id === id
          ? { ...item, status: "DELETED" as const, updatedAt: new Date().toISOString() }
          : item,
      );
      setItems(nextItems);
      await persistItems(nextItems);
      void syncNotifications(nextItems, settings);
    },
    [items, persistItems, settings, syncNotifications],
  );

  const updateSettings = useCallback(
    async (patch: Partial<DisplaySettings>) => {
      const nextSettings = { ...settings, ...patch };
      setSettings(nextSettings);
      await persistSettings(nextSettings);
      void syncNotifications(items, nextSettings);
    },
    [items, persistSettings, settings, syncNotifications],
  );

  const activeItems = useMemo(() => {
    const today = getLocalDateString(new Date());
    return items.filter(
      (item) =>
        item.status === "ACTIVE" && !(item.repeatDaily && item.lastCompletedDate === today),
    );
  }, [items]);

  const lockScreenItems = useMemo(
    () => activeItems.filter((item) => item.showOnLockScreen !== false),
    [activeItems],
  );

  return {
    items,
    activeItems,
    lockScreenItems,
    settings,
    hydrated,
    error,
    notificationNotice,
    retry: load,
    addItem,
    updateItem,
    toggleComplete,
    restoreItem,
    deleteItem,
    updateSettings,
  };
}
