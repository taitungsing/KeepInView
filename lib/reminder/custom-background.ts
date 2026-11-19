import { File, Paths } from "expo-file-system";
import { CUSTOM_BACKGROUND_ID } from "./types";

export { CUSTOM_BACKGROUND_ID };
const CUSTOM_BACKGROUND_PREFIX = "lockremind-custom-wallpaper";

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

export async function persistCustomBackground(sourceUri: string): Promise<CustomBackgroundResult> {
  if (getPlatformOS() === "web") return { uri: sourceUri, persisted: false };
  const source = new File(sourceUri);
  const filename = `${CUSTOM_BACKGROUND_PREFIX}-${Date.now()}.jpg`;
  const destination = new File(Paths.document, filename);
  await source.copy(destination, { overwrite: true });
  return { uri: destination.uri, persisted: true };
}

export function removeCustomBackground(uri: string | null): void {
  if (!uri || getPlatformOS() === "web") return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // 清理失败不阻止设置先切换到新资源。
  }
}
