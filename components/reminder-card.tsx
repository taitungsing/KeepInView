import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { formatOccurrence, stageColors } from "@/lib/reminder/rules";
import { getReminderSymbol } from "@/lib/reminder/symbols";
import type { ColorStage, TodoItem } from "@/lib/reminder/types";

interface ReminderCardProps {
  item: TodoItem;
  stage: ColorStage;
  onComplete: () => void;
  onPress: () => void;
  onDelete: () => void;
}

export function ReminderCard({ item, stage, onComplete, onPress, onDelete }: ReminderCardProps) {
  const color = stageColors[stage];
  const symbol = item.symbolType === "textBadge" ? item.symbolValue : getReminderSymbol(item.symbolValue).label;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.88 : 1,
        backgroundColor: "#FFFCF6",
        borderColor: "#E2DED2",
        borderWidth: 1,
        borderRadius: 24,
        padding: 16,
        marginBottom: 12,
        shadowColor: "#17302D",
        shadowOpacity: 0.05,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 2,
      })}
    >
      <View className="flex-row items-start">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: color.soft }}>
          <Text
            className={item.symbolType === "textBadge" ? "text-[16px] font-black" : "text-2xl"}
            style={{ color: color.solid }}
            numberOfLines={1}
          >
            {symbol}
          </Text>
        </View>
        <View className="flex-1 pr-2">
          <View className="flex-row items-center">
            <Text className="flex-1 text-[16px] font-semibold leading-6" style={{ color: "#17302D" }} numberOfLines={2}>
              {item.text}
            </Text>
            {item.isUrgent ? (
              <View className="ml-2 rounded-full px-2 py-1" style={{ backgroundColor: "#F8E4DF" }}>
                <Text className="text-[10px] font-bold" style={{ color: "#C96857" }}>
                  紧急
                </Text>
              </View>
            ) : null}
          </View>
          <View className="mt-2 flex-row items-center">
            <View className="mr-2 h-2 w-2 rounded-full" style={{ backgroundColor: color.solid }} />
            <Text className="flex-1 text-[12px]" style={{ color: "#68766F" }}>
              {formatOccurrence(item)} · {color.label}
              {item.repeatDaily ? " · 每日" : ""}
            </Text>
            {item.isImportant ? (
              <Text className="ml-2 text-[12px] font-semibold" style={{ color: "#B8862F" }}>
                · 重要
              </Text>
            ) : null}
          </View>
        </View>
        <View className="items-end">
          <Pressable
            accessibilityLabel="完成事项"
            onPress={onComplete}
            hitSlop={10}
            style={({ pressed }) => ({
              opacity: pressed ? 0.55 : 1,
              height: 30,
              width: 30,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 15,
              borderWidth: 1,
              borderColor: color.solid,
              backgroundColor: "#FFFCF6",
            })}
          >
            <Ionicons name="checkmark" size={17} color={color.solid} />
          </Pressable>
          <Pressable
            accessibilityLabel="打开事项更多操作"
            onPress={onDelete}
            hitSlop={10}
            style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1, marginTop: 14 })}
          >
            <Ionicons name="ellipsis-horizontal" size={18} color="#95A09A" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}
