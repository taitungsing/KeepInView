import { ImageBackground, Text, View } from "react-native";
import { getBackgroundForSettings } from "@/lib/reminder/backgrounds";
import { CUSTOM_SAFE_AREA_HEIGHT, getBackgroundPresentation } from "@/lib/reminder/background-presentation";
import { formatOccurrence, getColorStage, getDisplayProjection, stageColors } from "@/lib/reminder/rules";
import { getReminderSymbol } from "@/lib/reminder/symbols";
import type { DisplaySettings, TodoItem } from "@/lib/reminder/types";

interface ReminderPreviewProps {
  item: TodoItem | null;
  settings: DisplaySettings;
}

export function ReminderPreview({ item, settings }: ReminderPreviewProps) {
  const background = getBackgroundForSettings(settings);
  const presentation = getBackgroundPresentation(background.id);
  const projection = getDisplayProjection(settings.displayMode);
  const stage = item ? getColorStage(item) : "GREEN";
  const stageColor = stageColors[stage].solid;
  const ink = background.inkColor;
  const symbol = item
    ? item.symbolType === "textBadge"
      ? item.symbolValue
      : getReminderSymbol(item.symbolValue).label
    : "✦";

  return (
    <View
      className="overflow-hidden rounded-[28px]"
      style={{
        backgroundColor: background.fallbackColor,
        shadowColor: "#17302D",
        shadowOpacity: 0.12,
        shadowRadius: 22,
        shadowOffset: { width: 0, height: 12 },
        elevation: 4,
      }}
    >
      <ImageBackground
        source={background.source}
        resizeMode="cover"
        imageStyle={{ opacity: 0.92 }}
        style={{ minHeight: 222, justifyContent: "flex-end" }}
      >
        <View className="p-5" style={{ backgroundColor: `rgba(255,255,255,${presentation.contentOverlayOpacity})` }}>
          <View className="mb-9 flex-row items-center justify-between">
            <Text className="text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: ink }}>
              LOCK SCREEN / PREVIEW
            </Text>
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: stageColor }} />
          </View>
          <Text className="text-[12px] font-medium" style={{ color: ink, opacity: 0.72 }}>
            {projection.showTime ? (item ? formatOccurrence(item) : "今天 · 留给自己") : ""}
          </Text>
          <View className="mt-2 min-h-[48px] flex-row items-end">
            {projection.showText ? (
              <Text className="flex-1 text-[22px] font-bold leading-7" style={{ color: ink }} numberOfLines={2}>
                {item?.text ?? "把重要的事，留在眼前"}
              </Text>
            ) : null}
            {projection.showSymbol ? (
              <Text
                className={item?.symbolType === "textBadge" ? "ml-3 text-[28px] font-black leading-[34px]" : "ml-3 text-[40px] leading-[44px]"}
                style={{ color: stageColor }}
              >
                {symbol}
              </Text>
            ) : null}
          </View>
        </View>
        {presentation.showsSafeAreaLabel ? (
          <>
            <View
              className="absolute inset-x-0 top-0 bg-black/10"
              style={{ height: CUSTOM_SAFE_AREA_HEIGHT, opacity: presentation.safeAreaOpacity / 0.1 }}
            />
            <View
              className="absolute inset-x-0 bottom-0 bg-black/10"
              style={{ height: CUSTOM_SAFE_AREA_HEIGHT, opacity: presentation.safeAreaOpacity / 0.1 }}
            />
            <View className="absolute left-3 top-3 rounded-full bg-black/30 px-2 py-1">
              <Text className="text-[9px] font-bold tracking-[1px] text-white">安全区预览</Text>
            </View>
          </>
        ) : null}
      </ImageBackground>
    </View>
  );
}
