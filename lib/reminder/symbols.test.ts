import { describe, expect, it } from "vitest";
import { DEFAULT_REMINDER_SYMBOL_ID, getReminderSymbol } from "./symbols";

describe("default reminder symbol", () => {
  it("uses the alarm symbol as the shared default", () => {
    expect(DEFAULT_REMINDER_SYMBOL_ID).toBe("alarm");
    expect(getReminderSymbol(DEFAULT_REMINDER_SYMBOL_ID).label).toBe("⏰");
  });

  it("keeps an explicitly stored dot distinct from the default", () => {
    expect(getReminderSymbol("dot").label).toBe("•");
    expect(DEFAULT_REMINDER_SYMBOL_ID).not.toBe("dot");
  });
});
