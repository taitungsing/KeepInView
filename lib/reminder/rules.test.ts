import { describe, expect, it } from "vitest";
import {
  formatDateInputValue,
  formatTimeInputValue,
  getColorStage,
  getDateInputPlaceholder,
  getDefaultDateForTime,
  getDisplayProjection,
  getLocalDateString,
  getLocalTimeString,
  getTimeInputPlaceholder,
  parseDateInput,
  parseTimeInput,
  sortLockScreenItems,
  truncateReminderText,
} from "./rules";

const now = new Date(2026, 10, 20, 0, 0, 0);
const atHours = (hours: number) => new Date(now.getTime() + hours * 60 * 60 * 1000);
const itemAt = (date: Date) => ({
  occurDate: getLocalDateString(date),
  occurTime: getLocalTimeString(date),
  repeatDaily: false,
  status: "ACTIVE" as const,
});

describe("getColorStage", () => {
  it("keeps incomplete date/time reminders green", () => {
    expect(getColorStage({ occurDate: null, occurTime: null, repeatDaily: false, status: "ACTIVE" }, now)).toBe("GREEN");
    expect(getColorStage({ occurDate: getLocalDateString(now), occurTime: null, repeatDaily: false, status: "ACTIVE" }, now)).toBe("GREEN");
    expect(getColorStage({ occurDate: null, occurTime: "09:30", repeatDaily: false, status: "ACTIVE" }, now)).toBe("GREEN");
  });

  it("uses the 24 hour and 2 hour boundaries inclusively", () => {
    expect(getColorStage(itemAt(new Date(now.getTime() + 24 * 60 * 60 * 1000 + 60 * 1000)), now)).toBe("GREEN");
    expect(getColorStage(itemAt(atHours(24)), now)).toBe("YELLOW");
    expect(getColorStage(itemAt(new Date(now.getTime() + 2 * 60 * 60 * 1000 + 60 * 1000)), now)).toBe("YELLOW");
    expect(getColorStage(itemAt(atHours(2)), now)).toBe("RED");
    expect(getColorStage(itemAt(atHours(0)), now)).toBe("GRAY");
    expect(getColorStage(itemAt(atHours(-1)), now)).toBe("GRAY");
  });

  it("uses the next occurrence for a daily reminder", () => {
    const dailyNow = new Date(2026, 10, 20, 10, 30, 0);
    expect(getColorStage({ occurDate: null, occurTime: "11:00", repeatDaily: true, status: "ACTIVE" }, dailyNow)).toBe("RED");
    expect(getColorStage({ occurDate: null, occurTime: "09:00", repeatDaily: true, status: "ACTIVE" }, dailyNow)).toBe("YELLOW");
  });

  it("does not keep completed reminders in a live color stage", () => {
    expect(getColorStage({ ...itemAt(atHours(1)), status: "COMPLETED" }, now)).toBe("GRAY");
  });
});

describe("sortLockScreenItems", () => {
  it("sorts lock-screen output by nearest future occurrence and keeps incomplete items last", () => {
    const items = [
      { id: "incomplete", occurDate: null, occurTime: null, repeatDaily: false, createdAt: "1" },
      { id: "green", occurDate: getLocalDateString(atHours(25)), occurTime: getLocalTimeString(atHours(25)), repeatDaily: false, createdAt: "2" },
      { id: "red", occurDate: getLocalDateString(atHours(1)), occurTime: getLocalTimeString(atHours(1)), repeatDaily: false, createdAt: "3" },
      { id: "gray", occurDate: getLocalDateString(atHours(-1)), occurTime: getLocalTimeString(atHours(-1)), repeatDaily: false, createdAt: "4" },
      { id: "yellow", occurDate: getLocalDateString(atHours(12)), occurTime: getLocalTimeString(atHours(12)), repeatDaily: false, createdAt: "5" },
    ];
    expect(sortLockScreenItems(items, now).map((item) => item.id)).toEqual(["red", "yellow", "green", "gray", "incomplete"]);
  });

  it("keeps the original order when occurrences are equal", () => {
    const sameTime = { occurDate: getLocalDateString(atHours(2)), occurTime: getLocalTimeString(atHours(2)), repeatDaily: false };
    const items = [
      { id: "first", ...sameTime, createdAt: "later" },
      { id: "second", ...sameTime, createdAt: "earlier" },
    ];
    expect(sortLockScreenItems(items, now).map((item) => item.id)).toEqual(["first", "second"]);
  });
});

describe("getDisplayProjection", () => {
  it("always keeps time visible and respects privacy modes", () => {
    expect(getDisplayProjection("TEXT")).toEqual({ showTime: true, showText: true, showSymbol: false });
    expect(getDisplayProjection("SYMBOL")).toEqual({ showTime: true, showText: false, showSymbol: true });
    expect(getDisplayProjection("TEXT_SYMBOL")).toEqual({ showTime: true, showText: true, showSymbol: true });
  });
});

describe("compact date and time input", () => {
  it("normalizes MMDD using the current local year", () => {
    const current = new Date(2026, 10, 17);
    expect(parseDateInput("1117", current)).toBe("2026-11-17");
    expect(formatDateInputValue("2026-11-17", current)).toBe("1117");
  });

  it("keeps an explicit year as YYYYMMDD", () => {
    const current = new Date(2026, 10, 17);
    expect(parseDateInput("20271225", current)).toBe("2027-12-25");
    expect(formatDateInputValue("2027-12-25", current)).toBe("20271225");
  });

  it("normalizes HHmm and keeps the field compact", () => {
    expect(parseTimeInput("0930")).toBe("09:30");
    expect(formatTimeInputValue("09:30")).toBe("0930");
  });

  it("rejects invalid compact values", () => {
    expect(parseDateInput("0230", new Date(2026, 1, 1))).toBeNull();
    expect(parseTimeInput("2460")).toBeNull();
  });

  it("defaults time-only reminders to today or tomorrow when the time passed", () => {
    const current = new Date(2026, 10, 21, 11, 50);
    expect(getDefaultDateForTime("14:00", current)).toBe("2026-11-21");
    expect(getDefaultDateForTime("09:00", current)).toBe("2026-11-22");
  });

  it("uses current date and two-hours-later rounded time as input examples", () => {
    const current = new Date(2026, 10, 21, 11, 50);
    expect(getDateInputPlaceholder(current)).toBe("1121");
    expect(getTimeInputPlaceholder(current)).toBe("1400");
  });

  it("limits reminder text by Unicode characters", () => {
    expect(truncateReminderText("一二三四五六七八九十百千万")).toBe("一二三四五六七八九十百千");
    expect(truncateReminderText("🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂")).toBe("🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂🙂");
  });
});
