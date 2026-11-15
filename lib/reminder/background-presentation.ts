import { CUSTOM_BACKGROUND_ID } from "./types";

export const CUSTOM_SAFE_AREA_HEIGHT = 28;

export interface BackgroundPresentation {
  contentOverlayOpacity: number;
  safeAreaOpacity: number;
  showsSafeAreaLabel: boolean;
}

export function getBackgroundPresentation(backgroundId: string): BackgroundPresentation {
  const isCustom = backgroundId === CUSTOM_BACKGROUND_ID;
  return {
    contentOverlayOpacity: isCustom ? 0.34 : 0.12,
    safeAreaOpacity: isCustom ? 0.1 : 0,
    showsSafeAreaLabel: isCustom,
  };
}
