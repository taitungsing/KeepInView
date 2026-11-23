import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { formatReminderMeta, stageColors } from "@/lib/reminder/rules";
import { getReminderSymbol } from "@/lib/reminder/symbols";
import { useI18n } from "@/lib/i18n";
import type { ColorStage, TodoItem } from "@/lib/reminder/types";

interface ReminderCardProps {
  item: TodoItem;
  stage: ColorStage;
  onToggleSync: () => void;
  onDelete: () => void;
  onPress: () => void;
}

export function ReminderCard({ item, stage, onToggleSync, onDelete, onPress }: ReminderCardProps) {
  const { t } = useI18n();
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
        padding: 14,
        marginBottom: 12,
        shadowColor: "#17302D",
        shadowOpacity: 0.05,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 2,
      })}
    >
      <View className="flex-row items-center">
        <View
          className="mr-3 h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: color.soft, borderColor: color.solid, borderWidth: 3 }}
        >
          <Text className={item.symbolType === "textBadge" ? "text-[16px] font-black" : "text-2xl"} style={{ color: color.solid }} numberOfLines={1}>
            {symbol}
          </Text>
        </View>
        <View className="flex-1 pr-2">
          <Text className="text-[17px] font-bold leading-6" style={{ color: "#17302D" }} numberOfLines={1}>
            {item.text}
          </Text>
          <Text className="mt-1 text-[11px] font-medium" style={{ color: "#68766F" }} numberOfLines={1}>
            {formatReminderMeta(item, stage)}
          </Text>
        </View>
        <View className="items-end">
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel={showOnLockScreen ? t("syncedLockScreen") : t("unsyncedLockScreen")}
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
              accessibilityLabel={t("deleteThisReminder")}
              onPress={onDelete}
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
