import { describe, expect, it } from "vitest";
import { getColorStage, getDisplayProjection, getLocalDateString, getLocalTimeString } from "./rules";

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

describe("getDisplayProjection", () => {
  it("always keeps time visible and respects privacy modes", () => {
    expect(getDisplayProjection("TEXT")).toEqual({ showTime: true, showText: true, showSymbol: false });
    expect(getDisplayProjection("SYMBOL")).toEqual({ showTime: true, showText: false, showSymbol: true });
    expect(getDisplayProjection("TEXT_SYMBOL")).toEqual({ showTime: true, showText: true, showSymbol: true });
  });
});
