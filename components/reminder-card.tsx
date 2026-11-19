import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { formatOccurrence, stageColors } from "@/lib/reminder/rules";
import { getReminderSymbol } from "@/lib/reminder/symbols";
import type { ColorStage, TodoItem } from "@/lib/reminder/types";

interface ReminderCardProps {
  item: TodoItem;
  stage: ColorStage;
  onToggleSync: () => void;
  onComplete: () => void;
  onPress: () => void;
}

function Flag({ label, active, color, soft }: { label: string; active: boolean; color: string; soft: string }) {
  if (!active) return null;
  return (
    <View className="rounded-full px-2 py-1" style={{ backgroundColor: soft }}>
      <Text className="text-[10px] font-bold" style={{ color }}>
        {label}
      </Text>
    </View>
  );
}

export function ReminderCard({ item, stage, onToggleSync, onComplete, onPress }: ReminderCardProps) {
  const color = stageColors[stage];
  const showOnLockScreen = item.showOnLockScreen !== false;
  const symbol = item.symbolType === "textBadge" ? item.symbolValue : getReminderSymbol(item.symbolValue, item.symbolType).label;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.88 : showOnLockScreen ? 1 : 0.72,
        backgroundColor: "#FFFCF6",
        borderColor: showOnLockScreen ? "#E2DED2" : "#C9CEC6",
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
          <Text className={item.symbolType === "textBadge" ? "text-[16px] font-black" : "text-2xl"} style={{ color: color.solid }} numberOfLines={1}>
            {symbol}
          </Text>
        </View>
        <View className="flex-1 pr-2">
          <Text className="text-[16px] font-semibold leading-6" style={{ color: "#17302D" }} numberOfLines={1}>
            {item.text}
          </Text>
          <View className="mt-2 flex-row items-center">
            <View className="mr-2 h-2 w-2 rounded-full" style={{ backgroundColor: color.solid }} />
            <Text className="flex-1 text-[12px]" style={{ color: "#68766F" }} numberOfLines={1}>
              {formatOccurrence(item)} · {color.label}
              {item.repeatDaily ? " · 每日" : ""}
            </Text>
          </View>
          <View className="mt-2 flex-row items-center gap-2">
            <Flag label="重要" active={item.isImportant} color="#B8862F" soft="#F7EFD9" />
            <Flag label="紧急" active={item.isUrgent} color="#C96857" soft="#F8E4DF" />
          </View>
        </View>
        <View className="items-end">
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel={showOnLockScreen ? "已同步到锁屏，点击关闭" : "未同步到锁屏，点击开启"}
              accessibilityState={{ checked: showOnLockScreen }}
              onPress={onToggleSync}
              hitSlop={8}
              style={({ pressed }) => ({
                opacity: pressed ? 0.55 : 1,
                height: 34,
                width: 34,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 17,
                borderWidth: 1,
                borderColor: showOnLockScreen ? color.solid : "#AEB7B0",
                backgroundColor: showOnLockScreen ? "#FFFCF6" : "#E9ECEA",
              })}
            >
              <Ionicons name={showOnLockScreen ? "checkmark" : "remove"} size={17} color={showOnLockScreen ? color.solid : "#8D9591"} />
            </Pressable>
            <Pressable
              accessibilityLabel="标记完成并移出当前提醒"
              onPress={onComplete}
              hitSlop={8}
              style={({ pressed }) => ({
                opacity: pressed ? 0.55 : 1,
                height: 34,
                width: 34,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 17,
                borderWidth: 1,
                borderColor: "#D6B8AE",
                backgroundColor: "#FFF8F4",
              })}
            >
              <Ionicons name="close" size={17} color="#C96857" />
            </Pressable>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
