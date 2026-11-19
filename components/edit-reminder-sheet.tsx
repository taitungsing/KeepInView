import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import type { NewTodoInput } from "@/hooks/use-reminder-store";
import {
  formatDateInputValue,
  formatTimeInputValue,
  isValidBadge,
  parseDateInput,
  parseTimeInput,
  truncateReminderText,
} from "@/lib/reminder/rules";
import { parseSpeechTranscript } from "@/lib/reminder/speech-parser";
import { REMINDER_SYMBOLS, SYMBOL_CATEGORIES } from "@/lib/reminder/symbols";
import type { SymbolType, TodoItem } from "@/lib/reminder/types";

function initialDate(item: TodoItem | null): string {
  return formatDateInputValue(item?.occurDate ?? null);
}

function initialTime(item: TodoItem | null): string {
  return formatTimeInputValue(item?.occurTime ?? null);
}

interface EditReminderSheetProps {
  visible: boolean;
  item: TodoItem | null;
  defaultText?: string;
  autoStartVoice?: boolean;
  onClose: () => void;
  onSave: (input: NewTodoInput) => Promise<boolean>;
  onDelete?: () => Promise<void>;
}

export function EditReminderSheet({
  visible,
  item,
  defaultText = "",
  autoStartVoice = false,
  onClose,
  onSave,
  onDelete,
}: EditReminderSheetProps) {
  const [text, setText] = useState(item?.text ?? defaultText);
  const [occurDate, setOccurDate] = useState(initialDate(item));
  const [occurTime, setOccurTime] = useState(initialTime(item));
  const [isImportant, setIsImportant] = useState(item?.isImportant ?? false);
  const [isUrgent, setIsUrgent] = useState(item?.isUrgent ?? false);
  const [symbolType, setSymbolType] = useState<SymbolType>(item?.symbolType ?? "emoji");
  const [symbolValue, setSymbolValue] = useState(item?.symbolValue ?? "•");
  const [customSymbolType, setCustomSymbolType] = useState<SymbolType>("textBadge");
  const [customSymbolInput, setCustomSymbolInput] = useState(item?.symbolType === "textBadge" ? item.symbolValue : "");
  const [repeatDaily, setRepeatDaily] = useState(item?.repeatDaily ?? false);
  const [category, setCategory] = useState<(typeof SYMBOL_CATEGORIES)[number]>("社交");
  const [expandedCategory, setExpandedCategory] = useState<(typeof SYMBOL_CATEGORIES)[number] | null>("社交");
  const [emojiPanelVisible, setEmojiPanelVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const applySpeechTranscript = useCallback((transcript: string) => {
    const draft = parseSpeechTranscript(transcript, new Date());
    setText(Array.from(draft.rawTranscript || draft.parsedText || transcript).slice(0, 48).join(""));
    if (draft.parsedDate) setOccurDate(formatDateInputValue(draft.parsedDate));
    if (draft.parsedTime) setOccurTime(formatTimeInputValue(draft.parsedTime));
    setError(draft.parseWarnings[0] ?? null);
  }, []);
  const handleTextChange = useCallback((value: string) => {
    const draft = parseSpeechTranscript(value, new Date());
    setText(Array.from(value).slice(0, 48).join(""));
    if (draft.parsedDate) setOccurDate(formatDateInputValue(draft.parsedDate));
    if (draft.parsedTime) setOccurTime(formatTimeInputValue(draft.parsedTime));
    if (draft.parsedDate || draft.parsedTime) setError(draft.parseWarnings[0] ?? null);
  }, []);
  const speech = useSpeechRecognition(applySpeechTranscript);
  const startSpeech = speech.start;
  const keyboardVisible = useRef(false);

  useEffect(() => {
    if (Platform.OS === "web" || !visible) return;
    const show = Keyboard.addListener("keyboardDidShow", () => {
      keyboardVisible.current = true;
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      keyboardVisible.current = false;
    });
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!keyboardVisible.current) return false;
      Keyboard.dismiss();
      return true;
    });
    return () => {
      show.remove();
      hide.remove();
      back.remove();
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || !autoStartVoice) return;
    const timer = setTimeout(() => void startSpeech(), 180);
    return () => clearTimeout(timer);
  }, [autoStartVoice, startSpeech, visible]);

  const visibleSymbols = useMemo(() => REMINDER_SYMBOLS.filter((symbol) => symbol.category === category), [category]);

  function closeSheet() {
    speech.cancel();
    onClose();
  }

  async function handleSave() {
    if (!text.trim()) {
      setError("先写下这件事，再保存");
      return;
    }
    const normalizedDate = occurDate.trim() ? parseDateInput(occurDate) : null;
    const normalizedTime = occurTime.trim() ? parseTimeInput(occurTime) : null;
    if (occurDate.trim() && !normalizedDate) {
      setError("日期请输入 4 位 MMDD，例如 1117；也可输入 8 位 YYYYMMDD");
      return;
    }
    if (occurTime.trim() && !normalizedTime) {
      setError("时刻请输入 4 位 HHmm，例如 0930");
      return;
    }
    if (repeatDaily && !normalizedTime) {
      setError("每日提醒需要先填写具体时刻");
      return;
    }
    const customLooksLikeBadge = /^[\u3400-\u9fff]{1,2}$/.test(customSymbolInput.trim());
    const effectiveSymbolType = customSymbolInput.trim() ? (customLooksLikeBadge ? "textBadge" : "emoji") : symbolType;
    const effectiveSymbolValue = customSymbolInput.trim() || symbolValue;
    if (effectiveSymbolType === "textBadge" && !isValidBadge(effectiveSymbolValue)) {
      setError("文字徽标请输入 1–2 个汉字");
      return;
    }
    const saved = await onSave({
      text: truncateReminderText(text),
      occurDate: normalizedDate,
      occurTime: normalizedTime,
      isImportant,
      isUrgent,
      symbolType: effectiveSymbolType,
      symbolValue: effectiveSymbolValue.trim(),
      repeatDaily,
    });
    if (!saved) {
      setError("请检查文字、日期、时刻和每日开关");
      return;
    }
    closeSheet();
  }

  function toggleRepeatDaily() {
    if (!repeatDaily && !parseTimeInput(occurTime)) {
      setError("每日提醒需要先填写具体时刻");
      return;
    }
    setError(null);
    setRepeatDaily((value) => !value);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={closeSheet}>
      <KeyboardAvoidingView
        className="flex-1 justify-end"
        behavior={Platform.OS === "web" ? undefined : "padding"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <Pressable className="absolute inset-0 bg-black/30" onPress={closeSheet} />
        <View className="max-h-[92%] rounded-t-[32px] bg-[#FFFCF6] px-5 pb-8 pt-4">
          <View className="mb-5 items-center">
            <View className="h-1.5 w-12 rounded-full bg-[#D7D7CE]" />
          </View>
          <View className="mb-5 flex-row items-center justify-between">
            <View>
              <Text className="text-[12px] font-semibold uppercase tracking-[2px] text-[#6F7C75]">
                {item ? "EDIT REMINDER" : "NEW REMINDER"}
              </Text>
              <Text className="mt-1 text-[22px] font-bold text-[#17302D]">
                {item ? "调整这件事" : "留下一件要记得的事"}
              </Text>
            </View>
            <Pressable onPress={closeSheet} hitSlop={12} accessibilityLabel="关闭编辑">
              <Text className="text-2xl text-[#6F7C75]">×</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 22 }}
          >
            <View className="flex-row items-start gap-2">
              <TextInput
                autoFocus={!item}
                value={text}
                onChangeText={handleTextChange}
                placeholder="例如：明天 0930 培训"
                placeholderTextColor="#A5AAA3"
                maxLength={48}
                returnKeyType="done"
                className="h-[54px] flex-1 rounded-2xl border-2 border-[#17302D] bg-[#F6F2E9] px-4 py-3 text-[17px] text-[#17302D]"
              />
              <Pressable
                onPress={() => (speech.isListening ? speech.stop() : void speech.start())}
                accessibilityLabel={speech.isListening ? "停止语音输入" : "开始语音输入"}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.72 : 1,
                  height: 48,
                  width: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 17,
                  backgroundColor: speech.isListening ? "#F8E4DF" : "#DDE9E0",
                })}
              >
                <Ionicons name={speech.isListening ? "stop" : "mic"} size={21} color={speech.isListening ? "#C96857" : "#17302D"} />
              </Pressable>
            </View>
            <Text className="mt-2 text-[11px] text-[#89938C]">
              {speech.isListening ? "正在听，请说出日期、时刻和事项…" : "语音结果会先填入编辑区，你可以修改后再保存"}
            </Text>
            {speech.error ? <Text className="mt-2 text-[12px] text-[#C96857]">{speech.error}</Text> : null}

            <View className="mt-5 flex-row gap-2">
              <View className="flex-1">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-[12px] font-semibold text-[#6F7C75]">发生日期</Text>
                  <Text className="text-[10px] font-semibold text-[#A5AAA3]">格式：MMDD</Text>
                </View>
                <TextInput
                  value={occurDate}
                  onChangeText={(value) => setOccurDate(value.replace(/\D/g, "").slice(0, 8))}
                  placeholder="1117 / 20261117"
                  placeholderTextColor="#A5AAA3"
                  keyboardType="number-pad"
                  className="rounded-2xl border border-[#E2DED2] bg-[#F6F2E9] px-3 py-3 text-[14px] text-[#17302D]"
                />
              </View>
              <View className="flex-1">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-[12px] font-semibold text-[#6F7C75]">发生时刻</Text>
                  <Text className="text-[10px] font-semibold text-[#A5AAA3]">格式：HHmm</Text>
                </View>
                <TextInput
                  value={occurTime}
                  onChangeText={(value) => setOccurTime(value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="0930"
                  placeholderTextColor="#A5AAA3"
                  keyboardType="number-pad"
                  className="rounded-2xl border border-[#E2DED2] bg-[#F6F2E9] px-3 py-3 text-[14px] text-[#17302D]"
                />
              </View>
            </View>
            <Text className="mt-2 text-[11px] text-[#89938C]">只有日期或只有时刻时，不会形成完整的定时提醒；留空表示不设时间。</Text>

            <View className="mt-4 flex-row gap-2">
              <Pressable
                onPress={toggleRepeatDaily}
                accessibilityRole="switch"
                accessibilityState={{ checked: repeatDaily }}
                className={`flex-1 rounded-2xl border px-2 py-3 ${repeatDaily ? "border-[#6FA77A] bg-[#E5F0E5]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-center text-[12px] font-bold text-[#17302D]">每日重复</Text>
              </Pressable>
              <Pressable
                onPress={() => setIsImportant((value) => !value)}
                accessibilityRole="switch"
                accessibilityState={{ checked: isImportant }}
                className={`flex-1 rounded-2xl border px-2 py-3 ${isImportant ? "border-[#C79C4A] bg-[#F7EFD9]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-center text-[12px] font-bold text-[#6D654E]">{isImportant ? "已标重要" : "标记重要"}</Text>
              </Pressable>
              <Pressable
                onPress={() => setIsUrgent((value) => !value)}
                accessibilityRole="switch"
                accessibilityState={{ checked: isUrgent }}
                className={`flex-1 rounded-2xl border px-2 py-3 ${isUrgent ? "border-[#C96857] bg-[#F8E4DF]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-center text-[12px] font-bold text-[#81564D]">{isUrgent ? "已标紧急" : "标记紧急"}</Text>
              </Pressable>
            </View>

            <Text className="mb-2 mt-5 text-[12px] font-semibold text-[#6F7C75]">代表符号</Text>
            <View className="mb-3 gap-2">
              {SYMBOL_CATEGORIES.map((itemCategory) => (
                <Pressable
                  key={itemCategory}
                  onPress={() => {
                    setCategory(itemCategory);
                    setExpandedCategory((current) => (current === itemCategory ? null : itemCategory));
                  }}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.68 : 1,
                    borderRadius: 15,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    backgroundColor: expandedCategory === itemCategory ? "#E5F0E5" : "#F0EEE6",
                  })}
                >
                  <View className="flex-row items-center">
                    <Text className="flex-1 text-[11px] font-bold" style={{ color: expandedCategory === itemCategory ? "#17302D" : "#758078" }}>{itemCategory}</Text>
                    <View className="mr-2 flex-row items-center gap-1">
                      {REMINDER_SYMBOLS.filter((symbol) => symbol.category === itemCategory).slice(0, 4).map((symbol) => <Text key={symbol.id} className="text-[17px]">{symbol.label}</Text>)}
                    </View>
                    <Ionicons name={expandedCategory === itemCategory ? "chevron-up" : "chevron-down"} size={15} color={expandedCategory === itemCategory ? "#17302D" : "#758078"} />
                  </View>
                </Pressable>
              ))}
            </View>
            {expandedCategory === category ? (
              <View className="flex-row flex-wrap gap-2">
                {visibleSymbols.map((symbol) => {
                  const selected = symbolType === "emoji" && (symbolValue === symbol.id || symbolValue === symbol.label);
                  return (
                    <Pressable
                      key={symbol.id}
                      onPress={() => {
                        setSymbolType("emoji");
                        setSymbolValue(symbol.id);
                        setCustomSymbolInput("");
                      }}
                      accessibilityLabel={`选择${symbol.hint}符号`}
                      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, width: 58, minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 16, borderWidth: 1, borderColor: selected ? "#17302D" : "#E2DED2", backgroundColor: selected ? "#DDE9E0" : "#F6F2E9" })}
                    >
                      <Text className="text-2xl">{symbol.label}</Text>
                      <Text className="mt-0.5 text-[9px] text-[#758078]">{symbol.hint}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <View className="mt-3 flex-row items-center gap-2">
              <Pressable
                onPress={() => {
                  setCustomSymbolType("emoji");
                  setEmojiPanelVisible((value) => !value);
                }}
                className={`h-12 w-12 items-center justify-center rounded-2xl border ${customSymbolType === "emoji" && customSymbolInput ? "border-[#17302D] bg-[#DDE9E0]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-[22px]">🙂</Text>
              </Pressable>
              <TextInput
                value={customSymbolInput}
                onChangeText={(value) => setCustomSymbolInput(value.slice(0, 4))}
                placeholder="自定义 Emoji 或 1–2 个汉字"
                placeholderTextColor="#A5AAA3"
                maxLength={4}
                className="flex-1 rounded-2xl border border-[#E2DED2] bg-[#F6F2E9] px-3 py-3 text-[14px] text-[#17302D]"
              />
              <Pressable
                onPress={() => {
                  setCustomSymbolType("textBadge");
                  setCustomSymbolInput("关");
                }}
                className={`h-12 w-12 items-center justify-center rounded-2xl border ${customSymbolType === "textBadge" && customSymbolInput ? "border-[#17302D] bg-[#DDE9E0]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-[17px] font-black text-[#17302D]">字</Text>
              </Pressable>
            </View>
            {emojiPanelVisible ? (
              <View className="mt-2 flex-row flex-wrap gap-2 rounded-2xl bg-[#F0EEE6] p-3">
                {["🙂", "🌟", "❤️", "🎈", "🎉", "✅", "🔥", "💡", "📍", "🔔", "☀️", "🌙"].map((emoji) => (
                  <Pressable key={emoji} onPress={() => { setCustomSymbolType("emoji"); setCustomSymbolInput(emoji); setEmojiPanelVisible(false); }} className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFFCF6]">
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {error ? <Text className="mt-3 text-[12px] leading-5 text-[#C96857]">{error}</Text> : null}
            <Pressable
              onPress={() => void handleSave()}
              style={({ pressed }) => ({
                opacity: pressed ? 0.85 : 1,
                marginTop: 20,
                borderRadius: 18,
                backgroundColor: "#17302D",
                paddingVertical: 15,
              })}
            >
              <Text className="text-center text-[15px] font-bold text-[#FFF9EA]">保存这件事</Text>
            </Pressable>
            {item && onDelete ? (
              <Pressable onPress={onDelete} className="mt-3 py-3">
                <Text className="text-center text-[13px] font-semibold text-[#C96857]">删除这件事</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
