import { describe, expect, it } from "vitest";
import { buildNotificationBody, canScheduleItem, getFutureNotificationOccurrences } from "./notification-rules";

const now = new Date(2026, 10, 20, 10, 0, 0);

const base = {
  occurDate: "2026-11-21",
  occurTime: "11:30",
  repeatDaily: false,
  lastCompletedDate: null,
  status: "ACTIVE" as const,
};

describe("getFutureNotificationOccurrences", () => {
  it("schedules one future occurrence for a complete single reminder", () => {
    const result = getFutureNotificationOccurrences(base, now);
    expect(result).toHaveLength(1);
    expect(result[0]?.key).toBe("2026-11-21T11:30");
  });

  it("does not schedule partial or past single reminders", () => {
    expect(getFutureNotificationOccurrences({ ...base, occurDate: null }, now)).toEqual([]);
    expect(getFutureNotificationOccurrences({ ...base, occurDate: "2026-11-19" }, now)).toEqual([]);
  });

  it("prepares 30 future daily calendar occurrences and skips today's completed instance", () => {
    const result = getFutureNotificationOccurrences(
      { ...base, occurDate: null, occurTime: "11:30", repeatDaily: true, lastCompletedDate: "2026-11-20" },
      now,
    );
    expect(result).toHaveLength(29);
    expect(result[0]?.key).toBe("2026-11-21T11:30");
    expect(result[28]?.key).toBe("2026-12-19T11:30");
  });
});

describe("notification privacy projection", () => {
  const item = { text: "去银行", symbolType: "emoji" as const, symbolValue: "🏦" };
  it("keeps hidden fields out of notification body", () => {
    expect(buildNotificationBody(item, "TEXT")).toBe("去银行");
    expect(buildNotificationBody(item, "SYMBOL")).toBe("🏦");
    expect(buildNotificationBody(item, "TEXT_SYMBOL")).toBe("🏦  去银行");
  });

  it("requires a complete date/time for a single notification", () => {
    expect(canScheduleItem(base)).toBe(true);
    expect(canScheduleItem({ ...base, occurDate: null })).toBe(false);
    expect(canScheduleItem({ ...base, occurTime: null })).toBe(false);
  });
});
