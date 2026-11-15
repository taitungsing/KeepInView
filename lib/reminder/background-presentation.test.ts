import { describe, expect, it } from "vitest";
import { CUSTOM_BACKGROUND_ID } from "./types";
import { getBackgroundPresentation } from "./background-presentation";

describe("background presentation", () => {
  it("adds a stronger content overlay and safe-area label for custom images", () => {
    const presentation = getBackgroundPresentation(CUSTOM_BACKGROUND_ID);
    expect(presentation.contentOverlayOpacity).toBeGreaterThan(0.12);
    expect(presentation.safeAreaOpacity).toBeGreaterThan(0);
    expect(presentation.showsSafeAreaLabel).toBe(true);
  });

  it("keeps built-in backgrounds visually lighter", () => {
    expect(getBackgroundPresentation("mist-lines")).toEqual({
      contentOverlayOpacity: 0.12,
      safeAreaOpacity: 0,
      showsSafeAreaLabel: false,
    });
  });
});
