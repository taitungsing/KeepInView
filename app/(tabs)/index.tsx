import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { EditReminderSheet } from "@/components/edit-reminder-sheet";
import { ReminderCard } from "@/components/reminder-card";
import { ReminderPreview } from "@/components/reminder-preview";
import { ScreenContainer } from "@/components/screen-container";
import { useReminderStore } from "@/hooks/use-reminder-store";
import { BACKGROUNDS, getAvailableBackgrounds, getBackgroundForSettings } from "@/lib/reminder/backgrounds";
import { applyAndroidLockScreen } from "@/lib/reminder/android-wallpaper";
import { CUSTOM_BACKGROUND_ID, persistCustomBackground, removeCustomBackground } from "@/lib/reminder/custom-background";
import { getColorStage, getDefaultDateForTime, getLocalDateString, sortLockScreenItems, stageColors } from "@/lib/reminder/rules";
import { parseSpeechTranscript } from "@/lib/reminder/speech-parser";
import { DEFAULT_REMINDER_SYMBOL_ID } from "@/lib/reminder/symbols";
import { localizeKnownText, useI18n } from "@/lib/i18n";
import type { DisplayMode, LockScreenPosition, TodoItem } from "@/lib/reminder/types";

const MODES: { id: DisplayMode; labelKey: "all" | "text" | "symbol"; shortKey: "all" | "text" | "symbol" }[] = [
  { id: "TEXT_SYMBOL", labelKey: "all", shortKey: "all" },
  { id: "TEXT", labelKey: "text", shortKey: "text" },
  { id: "SYMBOL", labelKey: "symbol", shortKey: "symbol" },
];

const LOCK_SCREEN_POSITIONS: { id: LockScreenPosition; labelKey: "top" | "center" | "bottom" }[] = [
  { id: "TOP", labelKey: "top" },
  { id: "CENTER", labelKey: "center" },
  { id: "BOTTOM", labelKey: "bottom" },
];

export default function HomeScreen() {
  return <ReminderHome />;
}

function ReminderHome() {
  const { language, t } = useI18n();
  const store = useReminderStore();
  const [now, setNow] = useState(() => new Date());
  const [editorVisible, setEditorVisible] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [editingItem, setEditingItem] = useState<TodoItem | null>(null);
  const [editorDefaultText, setEditorDefaultText] = useState("");
  const [editorAutoStartVoice, setEditorAutoStartVoice] = useState(false);
  const [quickText, setQuickText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TodoItem | null>(null);
  const [feedbackTitle, setFeedbackTitle] = useState(t("operationHint"));
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [androidGuideVisible, setAndroidGuideVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [previewVisible, setPreviewVisible] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const show = Keyboard.addListener("keyboardDidShow", (event) => setKeyboardHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const lockScreenItems = useMemo(() => sortLockScreenItems(store.lockScreenItems, now), [now, store.lockScreenItems]);
  const selectedBackground = getBackgroundForSettings(store.settings);
  const availableBackgrounds = getAvailableBackgrounds(store.settings);
  const stages = useMemo(
    () =>
      lockScreenItems.reduce(
        (result, item) => {
          const stage = getColorStage(item, now);
          result[stage] += 1;
          return result;
        },
        { GREEN: 0, YELLOW: 0, RED: 0, GRAY: 0 } as Record<"GREEN" | "YELLOW" | "RED" | "GRAY", number>,
      ),
    [now, lockScreenItems],
  );

  async function saveQuickText() {
    const draft = parseSpeechTranscript(quickText, new Date());
    const saved = await store.addItem({
      text: draft.rawTranscript || draft.parsedText || quickText,
      occurDate: draft.parsedDate ?? (draft.parsedTime ? getDefaultDateForTime(draft.parsedTime) : getLocalDateString(new Date())),
      occurTime: draft.parsedTime,
      isImportant: false,
      isUrgent: false,
      symbolType: "emoji",
      symbolValue: DEFAULT_REMINDER_SYMBOL_ID,
      repeatDaily: false,
    });
    if (!saved) {
      setFeedback(t("saveReminderFirst"));
      return;
    }
    setQuickText("");
    setFeedback(draft.parseWarnings.length > 0 ? `${localizeKnownText(draft.parseWarnings[0])} ${t("reminderSaved")}.` : t("savedWithDateTime"));
  }

  async function chooseCustomBackground() {
    setBackgroundBusy(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setFeedback(t("permissionPhoto"));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        allowsMultipleSelection: false,
        quality: 0.88,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const asset = result.assets[0];
      if (asset.mimeType && !asset.mimeType.startsWith("image/")) {
        setFeedback(t("imageUnavailable"));
        return;
      }
      const previousUri = store.settings.customBackgroundUri;
      const persisted = await persistCustomBackground(asset.uri);
      await store.updateSettings({ backgroundId: CUSTOM_BACKGROUND_ID, customBackgroundUri: persisted.uri });
      if (previousUri && previousUri !== persisted.uri) removeCustomBackground(previousUri);
      setFeedback(t("customBackgroundSaved"));
    } catch {
      setFeedback(t("imageUnavailable"));
    } finally {
      setBackgroundBusy(false);
    }
  }

  async function clearCustomBackground() {
    removeCustomBackground(store.settings.customBackgroundUri);
    await store.updateSettings({ backgroundId: BACKGROUNDS[0].id, customBackgroundUri: null });
    setFeedback(t("customBackgroundRemoved"));
  }

  function openNewItem(defaultText = "", autoStartVoice = false) {
    setEditingItem(null);
    setEditorDefaultText(defaultText);
    setEditorAutoStartVoice(autoStartVoice);
    setEditorSession((value) => value + 1);
    setEditorVisible(true);
  }

  function openEditItem(item: TodoItem) {
    setEditingItem(item);
    setEditorDefaultText("");
    setEditorAutoStartVoice(false);
    setEditorSession((value) => value + 1);
    setEditorVisible(true);
  }

  async function saveEditor(input: Parameters<typeof store.addItem>[0]) {
    if (editingItem) {
      const saved = await store.updateItem(editingItem.id, input);
      if (saved) setFeedback(t("reminderUpdated"));
      return saved;
    }
    const saved = await store.addItem(input);
    if (saved) setFeedback(t("reminderSaved"));
    return saved;
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await store.deleteItem(deleteTarget.id);
    setDeleteTarget(null);
  }

  async function applyAndroidWallpaper() {
    setWallpaperBusy(true);
    const result = await applyAndroidLockScreen(lockScreenItems, store.settings);
    setWallpaperBusy(false);
    setFeedbackTitle(result.status === "APPLIED" ? t("published") : t("publishFailed"));
    setFeedback(result.message);
  }

  async function openAndroidNotificationSettings(kind: "apps" | "lockScreen") {
    try {
      if (Platform.OS === "android" && typeof Linking.sendIntent === "function") {
        const action = kind === "apps" ? "android.settings.ALL_APPS_NOTIFICATION_SETTINGS" : "android.settings.LOCK_SCREEN_SHOW_NOTIFICATIONS";
        try {
          await Linking.sendIntent(action);
          return;
        } catch {
          try {
            await Linking.sendIntent("android.settings.NOTIFICATION_SETTINGS");
            return;
          } catch {
            await Linking.openSettings();
            return;
          }
        }
      }
      await Linking.openSettings();
    } catch {
      setFeedbackTitle(t("notificationSettings"));
      setFeedback(kind === "apps" ? t("appNotificationFallback") : t("lockScreenNotificationFallback"));
    }
  }

  if (!store.hydrated) {
    return (
      <ScreenContainer>
        <View className="flex-1 items-center justify-center bg-[#F4F1EA]">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#17302D]">
            <Text className="text-2xl text-[#FFF9EA]">⌁</Text>
          </View>
          <Text className="mt-4 text-[14px] font-semibold text-[#17302D]">{t("loading")}</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer containerClassName="bg-[#F4F1EA]" edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "web" ? undefined : "padding"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 172 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row items-start justify-between">
            <View>
              <Text className="text-[11px] font-bold tracking-[2px] text-[#6F7C75]">{t("brand")}</Text>
              <Text className="mt-0.5 text-[21px] font-bold text-[#17302D]">
                {lockScreenItems.length ? t("countTitle", { count: lockScreenItems.length }) : t("emptyTitle")}
              </Text>
            </View>
            <Pressable
              accessibilityLabel={t("voiceStart")}
              onPress={() => openNewItem(quickText, true)}
              hitSlop={12}
              style={({ pressed }) => ({
                opacity: pressed ? 0.55 : 1,
                height: 38,
                width: 38,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 19,
                backgroundColor: "#E3ECE5",
              })}
            >
              <Ionicons name="mic-outline" size={20} color="#17302D" />
            </Pressable>
          </View>

          <View className="mt-5 flex-row items-end justify-between">
            <View>
              <Text className="text-[12px] font-medium text-[#758078]">{new Intl.DateTimeFormat(language === "zh-TW" ? "zh-TW" : language === "zh-CN" ? "zh-CN" : "en-US", { month: "long", day: "numeric", weekday: "short" }).format(new Date())}</Text>
            </View>
            <View className="items-end">
              <View className="flex-row items-center justify-end gap-x-2">
                {(["GREEN", "YELLOW", "RED", "GRAY"] as const).map((stage) => (
                  <View key={stage} className="flex-row items-center">
                    <View className="mr-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stageColors[stage].solid }} />
                    <View className="flex-row items-baseline">
                      <Text className="text-[16px] font-bold text-[#17302D]">{stages[stage]}</Text>
                      <Text className="ml-0.5 text-[9px] font-medium text-[#758078]">
                        {stage === "GREEN" ? ">24hr" : stage === "YELLOW" ? "≤24hr" : stage === "RED" ? "≤2hr" : language === "en" ? "Due" : "到点"}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View className="mt-6">
            <Pressable onPress={() => setPreviewVisible(true)} accessibilityLabel={t("lockScreenPreview")}>
              <ReminderPreview
                items={lockScreenItems}
                settings={store.settings}
                now={now}
                onPublish={Platform.OS === "android" ? () => void applyAndroidWallpaper() : undefined}
                publishBusy={wallpaperBusy}
              />
            </Pressable>
            <View className="mt-3 flex-row items-center justify-between">
              <Text className="text-[12px] font-semibold text-[#6F7C75]">{t("lockScreenPreview")} · {selectedBackground.id === CUSTOM_BACKGROUND_ID ? t("myImage") : selectedBackground.name}</Text>
              <Text className="text-[11px] font-medium text-[#8B958F]">
                {t(LOCK_SCREEN_POSITIONS.find((option) => option.id === store.settings.lockScreenPosition)?.labelKey ?? "center")} · {t(MODES.find((option) => option.id === store.settings.displayMode)?.shortKey ?? "all")}
              </Text>
            </View>
            <Text className="mt-1 text-[10px] leading-4 text-[#8B958F]">{t("sortHint")}</Text>
          </View>

          <View className="mt-4 rounded-[22px] border border-[#E2DED2] bg-[#F9F6EF] p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
              <Text className="text-[13px] font-bold text-[#17302D]">{t("lockScreenPosition")}</Text>
                <Text className="text-[11px] text-[#7E8981]">{t("lockScreenPositionHint")}</Text>
              </View>
              <View className="flex-row gap-1.5">
                {LOCK_SCREEN_POSITIONS.map((option) => {
                  const selected = store.settings.lockScreenPosition === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => void store.updateSettings({ lockScreenPosition: option.id })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      className={`rounded-lg border px-2.5 py-2 ${selected ? "border-[#17302D] bg-[#DDE9E0]" : "border-[#E2DED2] bg-[#F4F1EA]"}`}
                    >
                      <Text className={`text-[11px] font-bold ${selected ? "text-[#17302D]" : "text-[#778179]"}`}>{t(option.labelKey)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View className="mt-3 rounded-[22px] border border-[#E2DED2] bg-[#F9F6EF] p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[13px] font-bold text-[#17302D]">{t("lockScreenMode")}</Text>
                <Text className="text-[11px] text-[#7E8981]">{t("lockScreenModeHint")}</Text>
              </View>
              <View className="flex-row gap-1.5">
                {MODES.map((mode) => {
                  const selected = store.settings.displayMode === mode.id;
                  return (
                    <Pressable
                      key={mode.id}
                      onPress={() => void store.updateSettings({ displayMode: mode.id })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      className={`rounded-lg border px-2.5 py-2 ${selected ? "border-[#17302D] bg-[#DDE9E0]" : "border-[#E2DED2] bg-[#F4F1EA]"}`}
                    >
                      <Text className={`text-[11px] font-bold ${selected ? "text-[#17302D]" : "text-[#778179]"}`}>{t(mode.shortKey)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View className="mt-7 flex-row items-center justify-between">
            <Text className="text-[18px] font-bold text-[#17302D]">{t("editReminder")}</Text>
            <Pressable onPress={() => openNewItem()} hitSlop={10} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
              <Text className="text-[13px] font-bold text-[#567A63]">{t("createReminder")}</Text>
            </Pressable>
          </View>

          {store.error ? (
            <View className="mt-3 rounded-2xl border border-[#E5C4B7] bg-[#F8E4DF] p-4">
              <Text className="text-[13px] font-semibold text-[#81564D]">{store.error}</Text>
              <Pressable onPress={() => void store.retry()} className="mt-2">
                <Text className="text-[12px] font-bold text-[#C96857]">{t("reload")}</Text>
              </Pressable>
            </View>
          ) : null}
          <View className="mt-3">
            {store.activeItems.length > 0 ? (
              store.activeItems.map((item) => (
                <ReminderCard
                  key={item.id}
                  item={item}
                  stage={getColorStage(item, now)}
                  onToggleSync={() => void store.updateItem(item.id, { showOnLockScreen: !item.showOnLockScreen })}
                  onDelete={() => setDeleteTarget(item)}
                  onPress={() => openEditItem(item)}
                />
              ))
            ) : (
              <View className="rounded-[24px] border border-dashed border-[#C9CEC6] bg-[#F9F6EF] px-5 py-7">
                <Text className="text-[28px] text-[#6FA77A]">✦</Text>
                <Text className="mt-3 text-[17px] font-bold text-[#17302D]">{t("noActiveReminders")}</Text>
                <Text className="mt-1 max-w-[280px] text-[13px] leading-5 text-[#758078]">
                  {t("noReminderHint")}
                </Text>
                <Pressable
                  onPress={() => openNewItem()}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.8 : 1,
                    alignSelf: "flex-start",
                    marginTop: 16,
                    borderRadius: 15,
                    backgroundColor: "#17302D",
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                  })}
                >
                  <Text className="text-[13px] font-bold text-[#FFF9EA]">{t("writeOne")}</Text>
                </Pressable>
              </View>
            )}
          </View>

          <View className="mt-7 rounded-[24px] border border-[#E2DED2] bg-[#F9F6EF] p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[13px] font-bold text-[#17302D]">{t("localNotifications")}</Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#7E8981]">{t("localNotificationsHint")}</Text>
              </View>
              <Switch
                value={store.settings.notificationsEnabled}
                onValueChange={(value) => void store.updateSettings({ notificationsEnabled: value })}
                trackColor={{ false: "#C9CEC6", true: "#9CC4A4" }}
                thumbColor={store.settings.notificationsEnabled ? "#17302D" : "#F4F1EA"}
              />
            </View>
            <View className="mt-3 border-t border-[#E2DED2] pt-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] text-[#53615A]">{t("sound")}</Text>
                <Switch
                  value={store.settings.soundEnabled}
                  disabled={!store.settings.notificationsEnabled}
                  onValueChange={(value) => void store.updateSettings({ soundEnabled: value })}
                  trackColor={{ false: "#D5D9D2", true: "#9CC4A4" }}
                  thumbColor={store.settings.soundEnabled ? "#17302D" : "#F4F1EA"}
                />
              </View>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-[13px] text-[#53615A]">{t("vibration")}</Text>
                <Switch
                  value={store.settings.vibrationEnabled}
                  disabled={!store.settings.notificationsEnabled}
                  onValueChange={(value) => void store.updateSettings({ vibrationEnabled: value })}
                  trackColor={{ false: "#D5D9D2", true: "#9CC4A4" }}
                  thumbColor={store.settings.vibrationEnabled ? "#17302D" : "#F4F1EA"}
                />
              </View>
            </View>
          </View>

          <View className="mt-7">
            <View className="flex-row items-end justify-between">
              <View>
                <Text className="text-[18px] font-bold text-[#17302D]">{t("backgroundImages")}</Text>
                <Text className="mt-1 text-[12px] text-[#7E8981]">{t("backgroundHint")}</Text>
              </View>
              <Text className="text-[11px] font-semibold text-[#7E8981]">{t("backgroundCount", { count: availableBackgrounds.length })}</Text>
            </View>
            <Pressable
              onPress={() => void chooseCustomBackground()}
              disabled={backgroundBusy}
              className="mt-3 flex-row items-center rounded-[18px] border border-dashed border-[#BFC9BE] bg-[#FFFCF6] px-3 py-3"
              style={({ pressed }) => ({ opacity: pressed || backgroundBusy ? 0.65 : 1 })}
            >
              <View className="mr-3 h-10 w-10 items-center justify-center rounded-[14px] bg-[#E3EEE5]">
                <Ionicons name="image-outline" size={20} color="#17302D" />
              </View>
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-[#17302D]">
                  {backgroundBusy ? t("processingImage") : t("chooseImage")}
                </Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#7E8981]">{t("imageCropHint")}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#7E8981" />
            </Pressable>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3" contentContainerStyle={{ gap: 10 }}>
              {availableBackgrounds.map((background) => {
                const selected = background.id === store.settings.backgroundId;
                return (
                  <Pressable
                    key={background.id}
                    onPress={() => void store.updateSettings({ backgroundId: background.id })}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.78 : 1,
                      width: 86,
                      height: 104,
                      overflow: "hidden",
                      borderRadius: 18,
                      borderWidth: selected ? 2 : 1,
                      borderColor: selected ? "#17302D" : "#E2DED2",
                      backgroundColor: background.fallbackColor,
                    })}
                  >
                    {background.source ? <Image source={background.source} resizeMode="cover" style={{ flex: 1, opacity: 0.9 }} /> : null}
                    <View className="absolute inset-x-0 bottom-0 bg-black/20 px-2 py-1.5">
                      <Text className="text-[11px] font-bold text-white">{background.name}</Text>
                    </View>
                    {selected ? (
                      <View className="absolute right-2 top-2 h-5 w-5 items-center justify-center rounded-full bg-[#17302D]">
                        <Ionicons name="checkmark" size={13} color="#FFF9EA" />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            {store.settings.customBackgroundUri ? (
              <Pressable onPress={() => void clearCustomBackground()} className="mt-2 self-start px-1 py-1">
                <Text className="text-[11px] font-semibold text-[#A65D4C]">{t("removeCustomImage")}</Text>
              </Pressable>
            ) : null}
          </View>
          {store.notificationNotice ? (
            <View className="mt-4 rounded-2xl border border-[#E8D5A8] bg-[#FFF7DF] p-4">
              <Text className="text-[12px] leading-5 text-[#806B38]">{store.notificationNotice}</Text>
            </View>
          ) : null}
          {Platform.OS === "android" ? (
            <Pressable
              onPress={() => setAndroidGuideVisible(true)}
              accessibilityLabel={t("openNotificationGuide")}
              className="mt-3 flex-row items-center rounded-2xl border border-[#C9D8CB] bg-[#E8F0E8] px-4 py-3"
            >
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#DDE9E0]">
                <Ionicons name="settings-outline" size={18} color="#17302D" />
              </View>
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-[#17302D]">{t("notificationSettings")}</Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#53615A]">{t("systemNotificationHint")}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#6F7C75" />
            </Pressable>
          ) : null}
        </ScrollView>

        <View
          className="absolute inset-x-0 border-t border-[#E2DED2] bg-[#F4F1EA] px-5 pb-3 pt-3"
          style={{ bottom: keyboardHeight }}
        >
            <View className="flex-row items-center rounded-[22px] border-2 border-[#17302D] bg-[#FFFCF6] px-3 py-2">
              <TextInput
                value={quickText}
                onChangeText={setQuickText}
              onSubmitEditing={() => void saveQuickText()}
              returnKeyType="done"
                placeholder={t("quickPlaceholder")}
                placeholderTextColor="#98A099"
                maxLength={12}
                className="min-h-[42px] flex-1 px-2 text-[15px] text-[#17302D]"
            />
            <Pressable
              onPress={() => {
                openNewItem(quickText, true);
                setQuickText("");
              }}
              accessibilityLabel={t("voiceStart")}
              hitSlop={8}
              style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 8 })}
            >
              <Ionicons name="mic-outline" size={20} color="#6F7C75" />
            </Pressable>
            <Pressable
              onPress={() => void saveQuickText()}
              accessibilityLabel={t("saveReminder")}
              hitSlop={8}
              style={({ pressed }) => ({
                opacity: pressed ? 0.78 : 1,
                height: 38,
                width: 38,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 19,
                backgroundColor: "#17302D",
              })}
            >
              <Ionicons name="arrow-up" size={18} color="#FFF9EA" />
            </Pressable>
          </View>
          <Text className="mt-2 text-center text-[10px] font-medium text-[#8D9690]">{t("localOnly")}</Text>
        </View>
      </KeyboardAvoidingView>

      <EditReminderSheet
        key={`${editingItem?.id ?? "new-reminder"}-${editorSession}`}
        visible={editorVisible}
        item={editingItem}
        defaultText={editorDefaultText}
        autoStartVoice={editorAutoStartVoice}
        onClose={() => setEditorVisible(false)}
        onSave={saveEditor}
        onDelete={
          editingItem
            ? async () => {
                setEditorVisible(false);
                setDeleteTarget(editingItem);
              }
            : undefined
        }
      />

      <Modal visible={Boolean(previewVisible)} transparent animationType="slide" onRequestClose={() => setPreviewVisible(false)}>
        <View className="flex-1 justify-end bg-black/35">
          <View className="max-h-[82%] rounded-t-[30px] bg-[#FFFCF6] px-5 pb-8 pt-5">
            <View className="mb-4 flex-row items-center justify-between">
              <View>
                <Text className="text-[18px] font-bold text-[#17302D]">{t("lockScreenPreview")}</Text>
                <Text className="mt-1 text-[11px] text-[#758078]">{t("allSyncedItems", { count: lockScreenItems.length })}</Text>
              </View>
              <Pressable onPress={() => setPreviewVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#6F7C75" />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <ReminderPreview items={lockScreenItems} settings={store.settings} now={now} expanded />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(deleteTarget)} transparent animationType="fade" onRequestClose={() => setDeleteTarget(null)}>
        <View className="flex-1 items-center justify-center bg-black/35 px-7">
          <View className="w-full rounded-[26px] bg-[#FFFCF6] p-5">
            <Text className="text-[19px] font-bold text-[#17302D]">{t("deleteReminder")}</Text>
            <Text className="mt-2 text-[13px] leading-5 text-[#758078]">{t("deleteReminderBody")}</Text>
            <View className="mt-5 flex-row gap-3">
              <Pressable onPress={() => setDeleteTarget(null)} className="flex-1 rounded-2xl bg-[#F0EEE6] py-3">
                <Text className="text-center text-[13px] font-bold text-[#6F7C75]">{t("cancel")}</Text>
              </Pressable>
              <Pressable onPress={() => void confirmDelete()} className="flex-1 rounded-2xl bg-[#C96857] py-3">
                <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">{t("confirmDelete")}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <Pressable className="flex-1 items-center justify-center bg-black/30 px-7" onPress={() => setFeedback(null)}>
          <View className="w-full rounded-[24px] bg-[#FFFCF6] p-5">
            <Text className="text-[17px] font-bold text-[#17302D]">{feedbackTitle}</Text>
            <Text className="mt-2 text-[13px] leading-5 text-[#758078]">{feedback}</Text>
            <Pressable onPress={() => setFeedback(null)} className="mt-5 rounded-2xl bg-[#17302D] py-3">
              <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">{t("ok")}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={androidGuideVisible} transparent animationType="slide" onRequestClose={() => setAndroidGuideVisible(false)}>
        <View className="flex-1 justify-end bg-black/35">
          <View className="rounded-t-[28px] bg-[#FFFCF6] px-5 pb-8 pt-5">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[19px] font-bold text-[#17302D]">{t("notificationGuideTitle")}</Text>
                <Text className="mt-1 text-[12px] text-[#7E8981]">{t("notificationGuideSubtitle")}</Text>
              </View>
              <Pressable onPress={() => setAndroidGuideVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#6F7C75" />
              </Pressable>
            </View>
            <View className="mt-5 gap-3">
              <Text className="text-[13px] font-semibold text-[#17302D]">{t("specificAppTitle")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">1. {t("stepOpenSettings")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">2. {t("stepNotifications")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">3. {t("stepAppNotifications")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">4. {t("stepChooseApp")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">5. {t("stepDisableApp")}</Text>
              <Pressable onPress={() => void openAndroidNotificationSettings("apps")} className="mt-2 rounded-2xl bg-[#DDE9E0] py-3">
                <Text className="text-center text-[13px] font-bold text-[#17302D]">{t("openAppNotifications")}</Text>
              </Pressable>
              <Text className="mt-2 text-[13px] font-semibold text-[#17302D]">{t("allLockScreenTitle")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">1. {t("stepOpenSettings")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">2. {t("stepNotifications")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">3. {t("stepLockScreen")}</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">4. {t("stepDisableLockScreen")}</Text>
              <Pressable onPress={() => void openAndroidNotificationSettings("lockScreen")} className="mt-2 rounded-2xl bg-[#DDE9E0] py-3">
                <Text className="text-center text-[13px] font-bold text-[#17302D]">{t("openLockScreenNotifications")}</Text>
              </Pressable>
            </View>
            <Pressable onPress={() => setAndroidGuideVisible(false)} className="mt-3 rounded-2xl bg-[#17302D] py-3">
              <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">{t("ok")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

    </ScreenContainer>
  );
}
