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
import { prepareIosLockScreen } from "@/lib/reminder/ios-lock-screen";
import { getColorStage, stageColors } from "@/lib/reminder/rules";
import { parseSpeechTranscript } from "@/lib/reminder/speech-parser";
import type { DisplayMode, LockScreenPosition, TodoItem } from "@/lib/reminder/types";

const MODES: { id: DisplayMode; label: string; short: string }[] = [
  { id: "TEXT_SYMBOL", label: "文字 + 符号", short: "全显" },
  { id: "TEXT", label: "文字", short: "文字" },
  { id: "SYMBOL", label: "符号", short: "符号" },
];

const LOCK_SCREEN_POSITIONS: { id: LockScreenPosition; label: string }[] = [
  { id: "TOP", label: "上方" },
  { id: "CENTER", label: "中间" },
  { id: "BOTTOM", label: "下方" },
];

const formatToday = () =>
  new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "short" }).format(new Date());

export default function HomeScreen() {
  return <ReminderHome />;
}

function ReminderHome() {
  const store = useReminderStore();
  const [now, setNow] = useState(() => new Date());
  const [editorVisible, setEditorVisible] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [editingItem, setEditingItem] = useState<TodoItem | null>(null);
  const [editorDefaultText, setEditorDefaultText] = useState("");
  const [editorAutoStartVoice, setEditorAutoStartVoice] = useState(false);
  const [quickText, setQuickText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [undoTarget, setUndoTarget] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TodoItem | null>(null);
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [iosBusy, setIosBusy] = useState(false);
  const [iosGuideVisible, setIosGuideVisible] = useState(false);
  const [iosGuideMessage, setIosGuideMessage] = useState("先生成一张适合锁屏的提醒图片。");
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

  const lockScreenItems = store.lockScreenItems;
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
      occurDate: draft.parsedDate,
      occurTime: draft.parsedTime,
      isImportant: false,
      isUrgent: false,
      symbolType: "emoji",
      symbolValue: "•",
      repeatDaily: false,
    });
    if (!saved) {
      setFeedback("先写下一件要记得的事");
      return;
    }
    setQuickText("");
    setFeedback(draft.parseWarnings.length > 0 ? `${draft.parseWarnings[0]}，事项已保存。` : "已识别日期和时刻并保存");
  }

  async function chooseCustomBackground() {
    setBackgroundBusy(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync(false);
      if (!permission.granted) {
        setFeedback("没有照片权限，仍可以继续使用内置背景");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [9, 19.5],
        quality: 0.88,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const previousUri = store.settings.customBackgroundUri;
      const persisted = await persistCustomBackground(result.assets[0].uri);
      await store.updateSettings({ backgroundId: CUSTOM_BACKGROUND_ID, customBackgroundUri: persisted.uri });
      if (previousUri && previousUri !== persisted.uri) removeCustomBackground(previousUri);
      setFeedback("自定义背景已保存；预览中的上下安全区会尽量避开重要内容");
    } catch {
      setFeedback("图片暂时无法使用，请换一张图片再试");
    } finally {
      setBackgroundBusy(false);
    }
  }

  async function clearCustomBackground() {
    removeCustomBackground(store.settings.customBackgroundUri);
    await store.updateSettings({ backgroundId: BACKGROUNDS[0].id, customBackgroundUri: null });
    setFeedback("已移除自定义背景，回到内置背景");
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
      if (saved) setFeedback("提醒已更新");
      return saved;
    }
    const saved = await store.addItem(input);
    if (saved) setFeedback("已加入提醒");
    return saved;
  }

  async function completeItem(item: TodoItem) {
    await store.toggleComplete(item.id);
    setUndoTarget(item.id);
    setFeedback(item.repeatDaily ? "今天的每日提醒已完成" : "提醒已完成");
  }

  async function undoComplete() {
    if (!undoTarget) return;
    await store.restoreItem(undoTarget);
    setUndoTarget(null);
    setFeedback("已撤销完成");
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await store.deleteItem(deleteTarget.id);
    setDeleteTarget(null);
    setFeedback("已从当前提醒中移除");
  }

  async function applyAndroidWallpaper() {
    setWallpaperBusy(true);
    const result = await applyAndroidLockScreen(lockScreenItems, store.settings);
    setWallpaperBusy(false);
    setFeedback(result.message);
  }

  async function prepareIosWallpaper() {
    setIosGuideVisible(true);
    setIosBusy(true);
    const result = await prepareIosLockScreen(lockScreenItems, store.settings);
    setIosGuideMessage(result.message);
    setIosBusy(false);
  }

  if (!store.hydrated) {
    return (
      <ScreenContainer>
        <View className="flex-1 items-center justify-center bg-[#F4F1EA]">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#17302D]">
            <Text className="text-2xl text-[#FFF9EA]">⌁</Text>
          </View>
          <Text className="mt-4 text-[14px] font-semibold text-[#17302D]">正在打开你的提醒</Text>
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
              <Text className="text-[11px] font-bold tracking-[2px] text-[#6F7C75]">LOCKREMIND</Text>
              <Text className="mt-0.5 text-[21px] font-bold text-[#17302D]">
                {lockScreenItems.length ? `${lockScreenItems.length}件在眼前` : "留在眼前的事"}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="开始语音输入"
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
              <Text className="text-[12px] font-medium text-[#758078]">{formatToday()}</Text>
            </View>
            <View className="items-end">
              <View className="flex-row flex-wrap justify-end gap-x-3 gap-y-1">
                {(["GREEN", "YELLOW", "RED", "GRAY"] as const).map((stage) => (
                  <View key={stage} className="items-center">
                    <View className="flex-row items-center">
                      <View className="mr-1 h-2 w-2 rounded-full" style={{ backgroundColor: stageColors[stage].solid }} />
                      <Text className="text-[16px] font-bold text-[#17302D]">{stages[stage]}</Text>
                    </View>
                    <Text className="mt-0.5 text-[9px] font-medium text-[#758078]">
                      {stage === "GREEN" ? ">24h" : stage === "YELLOW" ? "≤24h" : stage === "RED" ? "≤2h" : "到点"}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View className="mt-6">
            <Pressable onPress={() => setPreviewVisible(true)} accessibilityLabel="打开完整锁屏预览">
              <ReminderPreview
                items={lockScreenItems}
                settings={store.settings}
                onPublish={Platform.OS === "android" ? () => void applyAndroidWallpaper() : undefined}
                publishBusy={wallpaperBusy}
              />
            </Pressable>
            <View className="mt-3 flex-row items-center justify-between">
              <Text className="text-[12px] font-semibold text-[#6F7C75]">锁屏预览 · {selectedBackground.name}</Text>
              <Text className="text-[11px] font-medium text-[#8B958F]">{LOCK_SCREEN_POSITIONS.find((option) => option.id === store.settings.lockScreenPosition)?.label}显示</Text>
            </View>
            <View className="mt-4 rounded-[22px] border border-[#E2DED2] bg-[#F9F6EF] p-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-[13px] font-bold text-[#17302D]">锁屏内容位置</Text>
                  <Text className="mt-1 text-[11px] text-[#7E8981]">避开 Pixel 时钟、天气和底部指纹区</Text>
                </View>
                <Ionicons name="resize-outline" size={20} color="#6F7C75" />
              </View>
              <View className="mt-4">
                <View className="h-1 rounded-full bg-[#C9CEC6]">
                  <View
                    className="h-1 rounded-full bg-[#6FA77A]"
                    style={{ width: store.settings.lockScreenPosition === "TOP" ? "16%" : store.settings.lockScreenPosition === "BOTTOM" ? "84%" : "50%" }}
                  />
                </View>
                <View className="-mt-2 flex-row justify-between px-[2px]">
                  {LOCK_SCREEN_POSITIONS.map((option) => (
                    <View key={option.id} className="h-5 w-5 items-center justify-center rounded-full bg-[#F9F6EF]">
                      <View className={`h-3 w-3 rounded-full ${store.settings.lockScreenPosition === option.id ? "bg-[#17302D]" : "bg-[#AEB8AF]"}`} />
                    </View>
                  ))}
                </View>
                <View className="mt-1 flex-row justify-between">
                  <Text className="text-[10px] font-medium text-[#7E8981]">上方</Text>
                  <Text className="text-[10px] font-medium text-[#7E8981]">中间</Text>
                  <Text className="text-[10px] font-medium text-[#7E8981]">下方</Text>
                </View>
              </View>
              <View className="mt-3 flex-row gap-2">
                {LOCK_SCREEN_POSITIONS.map((option) => {
                  const selected = store.settings.lockScreenPosition === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => void store.updateSettings({ lockScreenPosition: option.id })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      className={`flex-1 rounded-xl border px-2 py-2.5 ${selected ? "border-[#17302D] bg-[#DDE9E0]" : "border-[#E2DED2] bg-[#F4F1EA]"}`}
                    >
                      <Text className={`text-center text-[12px] font-bold ${selected ? "text-[#17302D]" : "text-[#778179]"}`}>{option.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View className="mt-3 flex-row items-center justify-end gap-5">
              {Platform.OS !== "android" ? (
                <Pressable
                  onPress={() => void prepareIosWallpaper()}
                  disabled={iosBusy}
                  accessibilityLabel="生成 iOS 锁屏图并查看设置引导"
                  style={({ pressed }) => ({
                    opacity: iosBusy ? 0.55 : pressed ? 0.72 : 1,
                    height: 56,
                    width: 56,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: "#D9B98B",
                    backgroundColor: "#FFF7DF",
                  })}
                >
                  <Ionicons name="logo-apple" size={28} color="#806B38" />
                </Pressable>
              ) : null}
            </View>
          </View>

          <View className="mt-7 flex-row items-center justify-between">
            <Text className="text-[18px] font-bold text-[#17302D]">编辑提醒</Text>
            <Pressable onPress={() => openNewItem()} hitSlop={10} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
              <Text className="text-[13px] font-bold text-[#567A63]">+ 新建</Text>
            </Pressable>
          </View>

          {store.error ? (
            <View className="mt-3 rounded-2xl border border-[#E5C4B7] bg-[#F8E4DF] p-4">
              <Text className="text-[13px] font-semibold text-[#81564D]">{store.error}</Text>
              <Pressable onPress={() => void store.retry()} className="mt-2">
                <Text className="text-[12px] font-bold text-[#C96857]">重新读取</Text>
              </Pressable>
            </View>
          ) : null}
          {store.notificationNotice ? (
            <View className="mt-3 rounded-2xl border border-[#E8D5A8] bg-[#FFF7DF] p-4">
              <Text className="text-[12px] leading-5 text-[#806B38]">{store.notificationNotice}</Text>
            </View>
          ) : null}
          {Platform.OS === "android" ? (
            <Pressable
              onPress={() => setAndroidGuideVisible(true)}
              accessibilityLabel="打开 Pixel 系统锁屏通知设置引导"
              className="mt-3 flex-row items-center rounded-2xl border border-[#C9D8CB] bg-[#E8F0E8] px-4 py-3"
            >
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#DDE9E0]">
                <Ionicons name="settings-outline" size={18} color="#17302D" />
              </View>
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-[#17302D]">系统锁屏通知设置</Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#53615A]">关闭其他 App 的锁屏通知，为提醒预留清晰位置</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#6F7C75" />
            </Pressable>
          ) : null}

          <View className="mt-3">
            {store.activeItems.length > 0 ? (
              store.activeItems.map((item) => (
                <ReminderCard
                  key={item.id}
                  item={item}
                  stage={getColorStage(item, now)}
                  onToggleSync={() => void store.updateItem(item.id, { showOnLockScreen: !item.showOnLockScreen })}
                  onComplete={() => void completeItem(item)}
                  onPress={() => openEditItem(item)}
                />
              ))
            ) : (
              <View className="rounded-[24px] border border-dashed border-[#C9CEC6] bg-[#F9F6EF] px-5 py-7">
                <Text className="text-[28px] text-[#6FA77A]">✦</Text>
                <Text className="mt-3 text-[17px] font-bold text-[#17302D]">还没有正在提醒的事</Text>
                <Text className="mt-1 max-w-[280px] text-[13px] leading-5 text-[#758078]">
                  写下一个即将发生的动作，或者先用符号把它留在锁屏上。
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
                  <Text className="text-[13px] font-bold text-[#FFF9EA]">写下一件事</Text>
                </Pressable>
              </View>
            )}
          </View>

          <View className="mt-7 rounded-[24px] border border-[#E2DED2] bg-[#F9F6EF] p-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[13px] font-bold text-[#17302D]">锁屏显示方式</Text>
                <Text className="mt-1 text-[11px] text-[#7E8981]">时间始终显示，内容由你决定</Text>
              </View>
              <Ionicons name="eye-outline" size={20} color="#6F7C75" />
            </View>
            <View className="mt-4 flex-row gap-2">
              {MODES.map((mode) => {
                const selected = store.settings.displayMode === mode.id;
                return (
                  <Pressable
                    key={mode.id}
                    onPress={() => void store.updateSettings({ displayMode: mode.id })}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.72 : 1,
                      flex: 1,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: selected ? "#17302D" : "#E2DED2",
                      backgroundColor: selected ? "#DDE9E0" : "#F4F1EA",
                      paddingVertical: 10,
                      alignItems: "center",
                    })}
                  >
                    <Text className="text-[12px] font-bold" style={{ color: selected ? "#17302D" : "#778179" }}>
                      {mode.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-7 rounded-[24px] border border-[#E2DED2] bg-[#F9F6EF] p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[13px] font-bold text-[#17302D]">本机提醒通知</Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#7E8981]">只在事项有完整日期和时刻时排程，不上传提醒内容。</Text>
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
                <Text className="text-[13px] text-[#53615A]">声音</Text>
                <Switch
                  value={store.settings.soundEnabled}
                  disabled={!store.settings.notificationsEnabled}
                  onValueChange={(value) => void store.updateSettings({ soundEnabled: value })}
                  trackColor={{ false: "#D5D9D2", true: "#9CC4A4" }}
                  thumbColor={store.settings.soundEnabled ? "#17302D" : "#F4F1EA"}
                />
              </View>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-[13px] text-[#53615A]">震动</Text>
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
                <Text className="text-[18px] font-bold text-[#17302D]">背景</Text>
                <Text className="mt-1 text-[12px] text-[#7E8981]">淡一点，让提醒更清楚</Text>
              </View>
              <Text className="text-[11px] font-semibold text-[#7E8981]">{availableBackgrounds.length} 张背景</Text>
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
                  {backgroundBusy ? "正在处理图片…" : "从本机选择图片"}
                </Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#7E8981]">选择后可裁切，预览会保留上下锁屏安全区</Text>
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
                    <Image source={background.source} resizeMode="cover" style={{ flex: 1, opacity: 0.9 }} />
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
                <Text className="text-[11px] font-semibold text-[#A65D4C]">移除自定义图片</Text>
              </Pressable>
            ) : null}
          </View>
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
                placeholder="写下现在不能忘的事…"
                placeholderTextColor="#98A099"
                maxLength={48}
                className="min-h-[42px] flex-1 px-2 text-[15px] text-[#17302D]"
            />
            <Pressable
              onPress={() => {
                openNewItem(quickText, true);
                setQuickText("");
              }}
              accessibilityLabel="用语音填写提醒"
              hitSlop={8}
              style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 8 })}
            >
              <Ionicons name="mic-outline" size={20} color="#6F7C75" />
            </Pressable>
            <Pressable
              onPress={() => void saveQuickText()}
              accessibilityLabel="保存事项"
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
          <Text className="mt-2 text-center text-[10px] font-medium text-[#8D9690]">本机保存 · 不上传你的提醒内容</Text>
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
                <Text className="text-[18px] font-bold text-[#17302D]">锁屏预览</Text>
                <Text className="mt-1 text-[11px] text-[#758078]">全部 {lockScreenItems.length} 件同步事项</Text>
              </View>
              <Pressable onPress={() => setPreviewVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#6F7C75" />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <ReminderPreview items={lockScreenItems} settings={store.settings} expanded />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(deleteTarget)} transparent animationType="fade" onRequestClose={() => setDeleteTarget(null)}>
        <View className="flex-1 items-center justify-center bg-black/35 px-7">
          <View className="w-full rounded-[26px] bg-[#FFFCF6] p-5">
            <Text className="text-[19px] font-bold text-[#17302D]">移除这件提醒？</Text>
            <Text className="mt-2 text-[13px] leading-5 text-[#758078]">删除后不会再出现在当前锁屏预览，也不会触发后续提醒。</Text>
            <View className="mt-5 flex-row gap-3">
              <Pressable onPress={() => setDeleteTarget(null)} className="flex-1 rounded-2xl bg-[#F0EEE6] py-3">
                <Text className="text-center text-[13px] font-bold text-[#6F7C75]">先不删</Text>
              </Pressable>
              <Pressable onPress={() => void confirmDelete()} className="flex-1 rounded-2xl bg-[#C96857] py-3">
                <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">确认删除</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <Pressable className="flex-1 items-center justify-center bg-black/30 px-7" onPress={() => setFeedback(null)}>
          <View className="w-full rounded-[24px] bg-[#FFFCF6] p-5">
            <Text className="text-[17px] font-bold text-[#17302D]">提醒</Text>
            <Text className="mt-2 text-[13px] leading-5 text-[#758078]">{feedback}</Text>
            {undoTarget ? (
              <Pressable onPress={() => void undoComplete()} className="mt-5 rounded-2xl bg-[#DDE9E0] py-3">
                <Text className="text-center text-[13px] font-bold text-[#17302D]">撤销完成</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => { setFeedback(null); setUndoTarget(null); }} className="mt-3 rounded-2xl bg-[#17302D] py-3">
              <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">知道了</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={androidGuideVisible} transparent animationType="slide" onRequestClose={() => setAndroidGuideVisible(false)}>
        <View className="flex-1 justify-end bg-black/35">
          <View className="rounded-t-[28px] bg-[#FFFCF6] px-5 pb-8 pt-5">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[19px] font-bold text-[#17302D]">Pixel 锁屏通知设置</Text>
                <Text className="mt-1 text-[12px] text-[#7E8981]">关闭其他 App 的锁屏通知，可为提醒预留中间安全区</Text>
              </View>
              <Pressable onPress={() => setAndroidGuideVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#6F7C75" />
              </Pressable>
            </View>
            <View className="mt-5 gap-3">
              <Text className="text-[13px] font-semibold text-[#17302D]">关闭指定 App 的锁屏通知</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">1. 打开系统设置。</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">2. 进入“通知”。</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">3. 打开“应用通知”。</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">4. 选择要调整的 App。</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">5. 关闭“不希望出现在锁屏的 App 通知”。</Text>
              <Text className="mt-2 text-[13px] font-semibold text-[#17302D]">如果要全部隐藏锁屏通知</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">在“通知”中打开“锁屏界面上的通知”，再关闭“在锁屏界面上显示通知”。</Text>
            </View>
            <Pressable onPress={() => void Linking.openSettings()} className="mt-5 rounded-2xl bg-[#DDE9E0] py-3">
              <Text className="text-center text-[13px] font-bold text-[#17302D]">打开本 App 系统设置</Text>
            </Pressable>
            <Pressable onPress={() => setAndroidGuideVisible(false)} className="mt-3 rounded-2xl bg-[#17302D] py-3">
              <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">知道了</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={iosGuideVisible} transparent animationType="slide" onRequestClose={() => setIosGuideVisible(false)}>
        <View className="flex-1 justify-end bg-black/35">
          <View className="rounded-t-[28px] bg-[#FFFCF6] px-5 pb-8 pt-5">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[19px] font-bold text-[#17302D]">iOS 锁屏设置</Text>
                <Text className="mt-1 text-[12px] text-[#7E8981]">图片和文字按照当前隐私模式生成</Text>
              </View>
              <Pressable onPress={() => setIosGuideVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#6F7C75" />
              </Pressable>
            </View>
            <View className="mt-4 rounded-2xl bg-[#E8F0E8] p-4">
              <Text className="text-[13px] leading-5 text-[#31533B]">{iosGuideMessage}</Text>
            </View>
            <View className="mt-5 gap-3">
              <Text className="text-[13px] font-semibold text-[#17302D]">手动设置步骤</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">1. 在照片 App 中打开刚生成的锁屏图片。</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">2. 点击分享或“用作墙纸”，选择锁定屏幕。</Text>
              <Text className="text-[13px] leading-5 text-[#53615A]">3. 返回本 App，可继续用通知提醒具体时间。</Text>
            </View>
            <Text className="mt-5 text-[11px] leading-4 text-[#8B958F]">WidgetKit 锁屏小组件需要用户在系统锁屏编辑器中手动添加；系统权限、裁切和显示内容由 iOS 控制。</Text>
            <Pressable onPress={() => setIosGuideVisible(false)} className="mt-5 rounded-2xl bg-[#17302D] py-3">
              <Text className="text-center text-[13px] font-bold text-[#FFF9EA]">知道了</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
