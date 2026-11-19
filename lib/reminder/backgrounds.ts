import type { DisplaySettings, ReminderBackground } from "./types";
import { CUSTOM_BACKGROUND_ID } from "./types";

export const BACKGROUNDS: ReminderBackground[] = [
  {
    id: "mist-lines",
    name: "雾线",
    source: { uri: "/manus-storage/async-images/fCEsNeFcXy1HO2KSkASCRd/image-2.webp" },
    fallbackColor: "#E8E4D9",
    inkColor: "#17302D",
    accentColor: "#6FA77A",
  },
  {
    id: "night-orbit",
    name: "夜航",
    source: { uri: "/manus-storage/async-images/fCEsNeFcXy1HO2KSkASCRd/image-3.webp" },
    fallbackColor: "#203432",
    inkColor: "#FFF9EA",
    accentColor: "#D7AA53",
  },
  {
    id: "paper-garden",
    name: "纸园",
    source: { uri: "/manus-storage/async-images/fCEsNeFcXy1HO2KSkASCRd/image-4.webp" },
    fallbackColor: "#EDE1CF",
    inkColor: "#263A35",
    accentColor: "#B86F55",
  },
  {
    id: "paper-contours",
    name: "纸纹",
    source: require("../../assets/images/background-paper.png"),
    fallbackColor: "#E7EFE8",
    inkColor: "#17302D",
    accentColor: "#789B86",
  },
];

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  displayMode: "TEXT_SYMBOL",
  lockScreenPosition: "CENTER",
  backgroundId: BACKGROUNDS[0].id,
  customBackgroundUri: null,
  notificationsEnabled: true,
  soundEnabled: true,
  vibrationEnabled: true,
};

export function getBackground(id: string): ReminderBackground {
  return BACKGROUNDS.find((background) => background.id === id) ?? BACKGROUNDS[0];
}

export function getBackgroundForSettings(settings: DisplaySettings): ReminderBackground {
  if (settings.backgroundId === CUSTOM_BACKGROUND_ID && settings.customBackgroundUri) {
    return {
      id: CUSTOM_BACKGROUND_ID,
      name: "我的图片",
      source: { uri: settings.customBackgroundUri },
      fallbackColor: "#E7EFE8",
      inkColor: "#17302D",
      accentColor: "#C96857",
    };
  }
  return getBackground(settings.backgroundId);
}

export function getAvailableBackgrounds(settings: DisplaySettings): ReminderBackground[] {
  const custom = settings.customBackgroundUri ? getBackgroundForSettings({ ...settings, backgroundId: CUSTOM_BACKGROUND_ID }) : null;
  return custom ? [...BACKGROUNDS, custom] : BACKGROUNDS;
}
