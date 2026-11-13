import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_DISPLAY_SETTINGS } from "@/lib/reminder/backgrounds";
import { createId } from "@/lib/reminder/rules";
import type { DisplaySettings, TodoItem } from "@/lib/reminder/types";

const ITEMS_KEY = "lockremind.todo-items.v1";
const SETTINGS_KEY = "lockremind.display-settings.v1";

export interface NewTodoInput {
  text: string;
  occurAt: string | null;
  isImportant: boolean;
  isUrgent: boolean;
  symbolId: string;
}

function sortItems(items: TodoItem[]): TodoItem[] {
  return [...items].sort((a, b) => {
    if (!a.occurAt && !b.occurAt) return a.createdAt.localeCompare(b.createdAt);
    if (!a.occurAt) return 1;
    if (!b.occurAt) return -1;
    return new Date(a.occurAt).getTime() - new Date(b.occurAt).getTime();
  });
}

export function useReminderStore() {
  const [items, setItems] = useState<TodoItem[]>([]);
  const [settings, setSettings] = useState<DisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persistItems = useCallback(async (nextItems: TodoItem[]) => {
    await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(nextItems));
  }, []);

  const persistSettings = useCallback(async (nextSettings: DisplaySettings) => {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings));
  }, []);

  const load = useCallback(async () => {
    setError(null);
    setHydrated(false);
    try {
      const [storedItems, storedSettings] = await Promise.all([
        AsyncStorage.getItem(ITEMS_KEY),
        AsyncStorage.getItem(SETTINGS_KEY),
      ]);
      const nextItems = storedItems ? (JSON.parse(storedItems) as TodoItem[]) : [];
      const nextSettings = storedSettings
        ? (JSON.parse(storedSettings) as DisplaySettings)
        : DEFAULT_DISPLAY_SETTINGS;
      setItems(sortItems(Array.isArray(nextItems) ? nextItems : []));
      setSettings({ ...DEFAULT_DISPLAY_SETTINGS, ...nextSettings });
    } catch {
      setError("本机提醒数据暂时无法读取");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addItem = useCallback(
    async (input: NewTodoInput) => {
      const text = input.text.trim();
      if (!text) return false;
      const now = new Date().toISOString();
      const nextItem: TodoItem = {
        id: createId(),
        text,
        occurAt: input.occurAt,
        isImportant: input.isImportant,
        isUrgent: input.isUrgent,
        symbolId: input.symbolId,
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      };
      const nextItems = sortItems([nextItem, ...items]);
      setItems(nextItems);
      await persistItems(nextItems);
      return true;
    },
    [items, persistItems],
  );

  const updateItem = useCallback(
    async (id: string, patch: Partial<NewTodoInput>) => {
      const nextItems = sortItems(
        items.map((item) =>
          item.id === id
            ? { ...item, ...patch, updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      setItems(nextItems);
      await persistItems(nextItems);
    },
    [items, persistItems],
  );

  const toggleComplete = useCallback(
    async (id: string) => {
      const nextItems = items.map((item) => {
        if (item.id !== id) return item;
        const completed = item.status !== "COMPLETED";
        return {
          ...item,
          status: completed ? "COMPLETED" : "ACTIVE",
          completedAt: completed ? new Date().toISOString() : null,
          updatedAt: new Date().toISOString(),
        } as TodoItem;
      });
      setItems(sortItems(nextItems));
      await persistItems(nextItems);
    },
    [items, persistItems],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const nextItems = items.map((item) =>
        item.id === id
          ? { ...item, status: "DELETED" as const, updatedAt: new Date().toISOString() }
          : item,
      );
      setItems(sortItems(nextItems));
      await persistItems(nextItems);
    },
    [items, persistItems],
  );

  const updateSettings = useCallback(
    async (patch: Partial<DisplaySettings>) => {
      const nextSettings = { ...settings, ...patch };
      setSettings(nextSettings);
      await persistSettings(nextSettings);
    },
    [persistSettings, settings],
  );

  const activeItems = useMemo(
    () => items.filter((item) => item.status === "ACTIVE"),
    [items],
  );

  return {
    items,
    activeItems,
    settings,
    hydrated,
    error,
    retry: load,
    addItem,
    updateItem,
    toggleComplete,
    deleteItem,
    updateSettings,
  };
}
