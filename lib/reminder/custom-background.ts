import { File, Paths } from "expo-file-system";
import { CUSTOM_BACKGROUND_ID } from "./types";

export { CUSTOM_BACKGROUND_ID };
const CUSTOM_BACKGROUND_FILENAME = "lockremind-custom-wallpaper.jpg";

function getPlatformOS(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("react-native") as { Platform: { OS: string } }).Platform.OS;
  } catch {
    return "web";
  }
}

export interface CustomBackgroundResult {
  uri: string;
  persisted: boolean;
}

/**
 * Copies the picker cache result into the app document directory on native platforms.
 * Web keeps the browser-selected URI for the current session because it has no native
 * document directory owned by this app.
 */
export async function persistCustomBackground(sourceUri: string): Promise<CustomBackgroundResult> {
  if (getPlatformOS() === "web") return { uri: sourceUri, persisted: false };

  const source = new File(sourceUri);
  const destination = new File(Paths.document, CUSTOM_BACKGROUND_FILENAME);
  await source.copy(destination, { overwrite: true });
  return { uri: destination.uri, persisted: true };
}

export function removeCustomBackground(uri: string | null): void {
  if (!uri || getPlatformOS() === "web") return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Cleanup is best-effort; clearing the setting is still safe.
  }
}
