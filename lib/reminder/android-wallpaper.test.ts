import { describe, expect, it } from "vitest";
import { buildAndroidWidgetText, createAndroidWallpaperPayload } from "./android-wallpaper";

type DisplayMode = "TEXT" | "SYMBOL" | "TEXT_SYMBOL";

const settings = (displayMode: DisplayMode) => ({
  displayMode,
  lockScreenPosition: "CENTER" as const,
  backgroundId: "mist-lines",
  customBackgroundUri: null,
  notificationsEnabled: true,
  soundEnabled: true,
  vibrationEnabled: true,
});

const item = (overrides: Record<string, unknown> = {}) => ({
  id: "item-1",
  text: "去银行",
  occurDate: null,
  occurTime: null,
  isImportant: false,
  isUrgent: false,
  symbolType: "emoji" as const,
  symbolValue: "▣",
  repeatDaily: false,
  lastCompletedDate: null,
  status: "ACTIVE" as "ACTIVE" | "COMPLETED",
  createdAt: "2026-11-15T00:00:00.000Z",
  updatedAt: "2026-11-15T00:00:00.000Z",
  completedAt: null,
  ...overrides,
});

describe("Android lock-screen projection", () => {
  it("filters completed items before native rendering", () => {
    const payload = createAndroidWallpaperPayload([item(), item({ id: "done", status: "COMPLETED", text: "已完成" })], settings("TEXT_SYMBOL"));
    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].text).toBe("去银行");
  });

  it("filters items that are kept in the app but switched off for the lock screen", () => {
    const payload = createAndroidWallpaperPayload([item(), item({ id: "local-only", showOnLockScreen: false })], settings("TEXT_SYMBOL"));
    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].id).toBe("item-1");
  });

  it("passes the persisted lock-screen position to the native payload", () => {
    const payload = createAndroidWallpaperPayload([item()], { ...settings("TEXT_SYMBOL"), lockScreenPosition: "BOTTOM" });
    expect(payload.lockScreenPosition).toBe("BOTTOM");
  });

  it("does not pass a retained custom URI when a preset background is selected", () => {
    const payload = createAndroidWallpaperPayload([item()], {
      ...settings("TEXT_SYMBOL"),
      backgroundId: "mist-lines",
      customBackgroundUri: "file:///data/custom-old.jpg",
    });
    expect(payload.backgroundUri).toBeNull();
  });

  it("passes a custom URI only when the custom background is selected", () => {
    const payload = createAndroidWallpaperPayload([item()], {
      ...settings("TEXT_SYMBOL"),
      backgroundId: "custom-upload",
      customBackgroundUri: "file:///data/custom-current.jpg",
    });
    expect(payload.backgroundUri).toBe("file:///data/custom-current.jpg");
  });

  it("keeps hidden fields out of the symbol-only widget projection", () => {
    const text = buildAndroidWidgetText([item()], settings("SYMBOL"));
    expect(text).toContain("▣");
    expect(text).not.toContain("去银行");
  });

  it("truncates projected text to 12 characters and includes shared metadata", () => {
    const payload = createAndroidWallpaperPayload(
      [item({ text: "一二三四五六七八九十百千万", isImportant: true, isUrgent: true })],
      settings("TEXT_SYMBOL"),
      new Date(2026, 10, 20, 0, 0),
    );
    expect(payload.items[0].text).toBe("一二三四五六七八九十百千");
    expect(payload.items[0].meta).toContain("紧急");
    expect(payload.items[0].meta).toContain("重要");
  });

  it("keeps hidden fields out of the text-only widget projection", () => {
    const text = buildAndroidWidgetText([item()], settings("TEXT"));
    expect(text).toContain("去银行");
    expect(text).not.toContain("▣");
  });

  it("sorts native output by the current occurrence and recalculates the status color", () => {
    const now = new Date(2026, 10, 20, 10, 0);
    const payload = createAndroidWallpaperPayload(
      [
        item({ id: "green", text: "远期", occurDate: "2026-11-21", occurTime: "12:00" }),
        item({ id: "red", text: "临近", occurDate: "2026-11-20", occurTime: "11:00" }),
        item({ id: "gray", text: "到点", occurDate: "2026-11-20", occurTime: "09:00" }),
      ],
      settings("TEXT_SYMBOL"),
      now,
    );
    expect(payload.items.map((entry) => entry.id)).toEqual(["red", "green", "gray"]);
    expect(payload.items.map((entry) => entry.statusColor)).toEqual(["#C96857", "#6FA77A", "#8D9591"]);
  });
});
