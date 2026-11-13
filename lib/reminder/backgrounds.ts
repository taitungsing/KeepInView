import type { ReminderBackground } from "./types";

export const BACKGROUNDS: ReminderBackground[] = [
  {
    id: "mist-lines",
    name: "雾线",
    uri: "/manus-storage/async-images/fCEsNeFcXy1HO2KSkASCRd/image-2.webp",
    fallbackColor: "#E8E4D9",
    inkColor: "#17302D",
    accentColor: "#6FA77A",
  },
  {
    id: "night-orbit",
    name: "夜航",
    uri: "/manus-storage/async-images/fCEsNeFcXy1HO2KSkASCRd/image-3.webp",
    fallbackColor: "#203432",
    inkColor: "#FFF9EA",
    accentColor: "#D7AA53",
  },
  {
    id: "paper-garden",
    name: "纸园",
    uri: "/manus-storage/async-images/fCEsNeFcXy1HO2KSkASCRd/image-4.webp",
    fallbackColor: "#EDE1CF",
    inkColor: "#263A35",
    accentColor: "#B86F55",
  },
];

export const DEFAULT_DISPLAY_SETTINGS = {
  displayMode: "TEXT_SYMBOL" as const,
  backgroundId: BACKGROUNDS[0].id,
};

export function getBackground(id: string): ReminderBackground {
  return BACKGROUNDS.find((background) => background.id === id) ?? BACKGROUNDS[0];
}
