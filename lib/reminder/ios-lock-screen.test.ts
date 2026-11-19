import { describe, expect, it } from "vitest";
import { buildIosWidgetLines, createIosLockScreenPayload } from "./ios-lock-screen";

const settings = (displayMode: "TEXT" | "SYMBOL" | "TEXT_SYMBOL") => ({
  displayMode,
  lockScreenPosition: "CENTER" as const,
  backgroundId: "mist-lines",
  customBackgroundUri: null,
  notificationsEnabled: true,
  soundEnabled: true,
  vibrationEnabled: true,
});

const item = (overrides: Record<string, unknown> = {}) => ({
  id: "ios-item",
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

describe("iOS lock-screen projection", () => {
  it("filters completed items", () => {
    const payload = createIosLockScreenPayload([item(), item({ status: "COMPLETED", text: "已完成" })], settings("TEXT_SYMBOL"));
    expect(payload.items).toHaveLength(1);
  });

  it("does not leak text in symbol mode", () => {
    expect(buildIosWidgetLines([item()], settings("SYMBOL"))[0]).not.toContain("去银行");
  });

  it("does not leak symbol in text mode", () => {
    expect(buildIosWidgetLines([item()], settings("TEXT"))[0]).not.toContain("▣");
  });
});
