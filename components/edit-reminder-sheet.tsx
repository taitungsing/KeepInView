import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NewTodoInput } from "@/hooks/use-reminder-store";
import type { TodoItem } from "@/lib/reminder/types";

const SYMBOLS = [
  { id: "dot", label: "•" },
  { id: "wave", label: "⌁" },
  { id: "star", label: "✦" },
  { id: "moon", label: "☾" },
  { id: "home", label: "⌂" },
  { id: "flag", label: "⚑" },
];

function toInputTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseInputTime(value: string): string | null | "invalid" {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(" ", "T");
  const date = new Date(normalized.length === 16 ? `${normalized}:00` : normalized);
  if (Number.isNaN(date.getTime())) return "invalid";
  return date.toISOString();
}

interface EditReminderSheetProps {
  visible: boolean;
  item: TodoItem | null;
  defaultText?: string;
  onClose: () => void;
  onSave: (input: NewTodoInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export function EditReminderSheet({
  visible,
  item,
  defaultText = "",
  onClose,
  onSave,
  onDelete,
}: EditReminderSheetProps) {
  const [text, setText] = useState(item?.text ?? defaultText);
  const [time, setTime] = useState(toInputTime(item?.occurAt ?? null));
  const [isImportant, setIsImportant] = useState(item?.isImportant ?? false);
  const [isUrgent, setIsUrgent] = useState(item?.isUrgent ?? false);
  const [symbolId, setSymbolId] = useState(item?.symbolId ?? "dot");
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!text.trim()) {
      setError("先写下这件事，再保存");
      return;
    }
    const parsedTime = parseInputTime(time);
    if (parsedTime === "invalid") {
      setError("时间格式示例：2026-11-20 09:30；留空表示不设时间");
      return;
    }
    await onSave({ text, occurAt: parsedTime, isImportant, isUrgent, symbolId });
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1 justify-end"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable className="absolute inset-0 bg-black/30" onPress={onClose} />
        <View className="max-h-[88%] rounded-t-[32px] bg-[#FFFCF6] px-5 pb-8 pt-4">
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
            <Pressable onPress={onClose} hitSlop={12}>
              <Text className="text-2xl text-[#6F7C75]">×</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <TextInput
              autoFocus={!item}
              value={text}
              onChangeText={setText}
              placeholder="例如：给妈妈打电话"
              placeholderTextColor="#A5AAA3"
              multiline
              className="min-h-[78px] rounded-2xl border border-[#E2DED2] bg-[#F6F2E9] px-4 py-3 text-[17px] leading-6 text-[#17302D]"
            />
            <Text className="mb-2 mt-5 text-[12px] font-semibold text-[#6F7C75]">发生时间</Text>
            <TextInput
              value={time}
              onChangeText={setTime}
              placeholder="2026-11-20 09:30（可留空）"
              placeholderTextColor="#A5AAA3"
              className="rounded-2xl border border-[#E2DED2] bg-[#F6F2E9] px-4 py-3 text-[15px] text-[#17302D]"
            />
            <Text className="mb-2 mt-5 text-[12px] font-semibold text-[#6F7C75]">代表符号</Text>
            <View className="flex-row flex-wrap gap-2">
              {SYMBOLS.map((symbol) => (
                <Pressable
                  key={symbol.id}
                  onPress={() => setSymbolId(symbol.id)}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.7 : 1,
                    width: 46,
                    height: 42,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: symbolId === symbol.id ? "#17302D" : "#E2DED2",
                    backgroundColor: symbolId === symbol.id ? "#DDE9E0" : "#F6F2E9",
                  })}
                >
                  <Text className="text-2xl text-[#17302D]">{symbol.label}</Text>
                </Pressable>
              ))}
            </View>
            <View className="mt-5 flex-row gap-2">
              <Pressable
                onPress={() => setIsImportant((value) => !value)}
                className={`flex-1 rounded-2xl border px-4 py-3 ${isImportant ? "border-[#C79C4A] bg-[#F7EFD9]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-center text-[13px] font-semibold text-[#6D654E]">{isImportant ? "★ 已标重要" : "☆ 标记重要"}</Text>
              </Pressable>
              <Pressable
                onPress={() => setIsUrgent((value) => !value)}
                className={`flex-1 rounded-2xl border px-4 py-3 ${isUrgent ? "border-[#C96857] bg-[#F8E4DF]" : "border-[#E2DED2] bg-[#F6F2E9]"}`}
              >
                <Text className="text-center text-[13px] font-semibold text-[#81564D]">{isUrgent ? "! 已标紧急" : "! 标记紧急"}</Text>
              </Pressable>
            </View>
            {error ? <Text className="mt-3 text-[12px] text-[#C96857]">{error}</Text> : null}
            <Pressable
              onPress={handleSave}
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
