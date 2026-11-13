import { describe, expect, it } from "vitest";
import { getColorStage, getDisplayProjection } from "./rules";

const now = new Date("2026-11-20T00:00:00.000Z");
const atHours = (hours: number) => new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString();

describe("getColorStage", () => {
  it("keeps no-time reminders green", () => {
    expect(getColorStage({ occurAt: null, status: "ACTIVE" }, now)).toBe("GREEN");
  });

  it("uses the 24 hour and 2 hour boundaries inclusively", () => {
    expect(getColorStage({ occurAt: atHours(24.01), status: "ACTIVE" }, now)).toBe("GREEN");
    expect(getColorStage({ occurAt: atHours(24), status: "ACTIVE" }, now)).toBe("YELLOW");
    expect(getColorStage({ occurAt: atHours(2.01), status: "ACTIVE" }, now)).toBe("YELLOW");
    expect(getColorStage({ occurAt: atHours(2), status: "ACTIVE" }, now)).toBe("RED");
    expect(getColorStage({ occurAt: atHours(0), status: "ACTIVE" }, now)).toBe("GRAY");
    expect(getColorStage({ occurAt: atHours(-1), status: "ACTIVE" }, now)).toBe("GRAY");
  });

  it("does not keep completed reminders in a live color stage", () => {
    expect(getColorStage({ occurAt: atHours(1), status: "COMPLETED" }, now)).toBe("GRAY");
  });
});

describe("getDisplayProjection", () => {
  it("always keeps time visible and respects privacy modes", () => {
    expect(getDisplayProjection("TEXT")).toEqual({ showTime: true, showText: true, showSymbol: false });
    expect(getDisplayProjection("SYMBOL")).toEqual({ showTime: true, showText: false, showSymbol: true });
    expect(getDisplayProjection("TEXT_SYMBOL")).toEqual({ showTime: true, showText: true, showSymbol: true });
  });
});
