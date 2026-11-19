import { ImageBackground, Pressable, Text, View } from "react-native";
import { getBackgroundForSettings } from "@/lib/reminder/backgrounds";
import { CUSTOM_SAFE_AREA_HEIGHT, getBackgroundPresentation } from "@/lib/reminder/background-presentation";
import { formatOccurrence, getColorStage, getDisplayProjection, stageColors } from "@/lib/reminder/rules";
import { getReminderSymbol } from "@/lib/reminder/symbols";
import type { DisplaySettings, TodoItem } from "@/lib/reminder/types";

interface ReminderPreviewProps {
  items: TodoItem[];
  settings: DisplaySettings;
  expanded?: boolean;
  onPublish?: () => void;
  publishBusy?: boolean;
}

function symbolFor(item: TodoItem): string {
  return item.symbolType === "textBadge" ? item.symbolValue : getReminderSymbol(item.symbolValue, item.symbolType).label;
}

export function ReminderPreview({ items, settings, expanded = false, onPublish, publishBusy = false }: ReminderPreviewProps) {
  const background = getBackgroundForSettings(settings);
  const presentation = getBackgroundPresentation(background.id);
  const projection = getDisplayProjection(settings.displayMode);
  const visibleItems = expanded ? items : items.slice(0, 3);
  const contentPosition = settings.lockScreenPosition === "TOP" ? "flex-start" : settings.lockScreenPosition === "BOTTOM" ? "flex-end" : "center";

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
        key={`${background.id}-${typeof background.source === "number" ? background.source : background.source.uri}`}
        source={background.source}
        resizeMode="cover"
        imageStyle={{ opacity: 0.92 }}
        style={{ minHeight: expanded ? 280 : 222, justifyContent: contentPosition }}
      >
        <View className="p-5" style={{ backgroundColor: `rgba(255,255,255,${presentation.contentOverlayOpacity})` }}>
          <View className="mb-5 flex-row items-start justify-between">
            <Text className="pt-1 text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: background.inkColor }}>
              LOCK SCREEN / PREVIEW
            </Text>
            <View className="items-end">
              {onPublish && !expanded ? (
                <Pressable
                  onPress={onPublish}
                  disabled={publishBusy}
                  accessibilityLabel="发布到壁纸"
                  style={({ pressed }) => ({
                    opacity: publishBusy ? 0.55 : pressed ? 0.75 : 1,
                    borderRadius: 999,
                    backgroundColor: "#17302D",
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                  })}
                >
                  <Text className="text-[10px] font-bold text-[#FFF9EA]">{publishBusy ? "发布中…" : "发布到壁纸"}</Text>
                </Pressable>
              ) : null}
              <Text className="mt-1 text-[10px] font-semibold" style={{ color: background.inkColor }}>
                {items.length ? `${items.length} 件` : "暂无"}
              </Text>
            </View>
          </View>
          {visibleItems.length ? (
            <View className="gap-3">
              {visibleItems.map((item) => {
                const stage = getColorStage(item);
                const stageColor = stageColors[stage].solid;
                const symbol = symbolFor(item);
                return (
                  <View key={item.id} className="flex-row items-center">
                    <View className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stageColor }} />
                    <View className="flex-1">
                      {projection.showTime ? (
                        <Text className="text-[10px] font-medium" style={{ color: background.inkColor, opacity: 0.68 }} numberOfLines={1}>
                          {formatOccurrence(item)}
                        </Text>
                      ) : null}
                      <View className="mt-0.5 flex-row items-center">
                        {projection.showText ? (
                          <Text className="flex-1 text-[18px] font-bold leading-6" style={{ color: background.inkColor }} numberOfLines={1}>
                            {item.text}
                          </Text>
                        ) : null}
                        {projection.showSymbol ? (
                          <Text className={item.symbolType === "textBadge" ? "ml-2 text-[22px] font-black" : "ml-2 text-[28px]"} style={{ color: stageColor }}>
                            {symbol}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                );
              })}
              {!expanded && items.length > 3 ? (
                <Text className="pt-1 text-[11px] font-semibold" style={{ color: background.inkColor, opacity: 0.72 }}>
                  还有 {items.length - 3} 件，点击查看全部
                </Text>
              ) : null}
            </View>
          ) : (
            <Text className="text-[18px] font-bold" style={{ color: background.inkColor }}>
              暂无同步到锁屏的事项
            </Text>
          )}
        </View>
        {presentation.showsSafeAreaLabel ? (
          <>
            <View className="absolute inset-x-0 top-0 bg-black/10" style={{ height: CUSTOM_SAFE_AREA_HEIGHT, opacity: presentation.safeAreaOpacity / 0.1 }} />
            <View className="absolute inset-x-0 bottom-0 bg-black/10" style={{ height: CUSTOM_SAFE_AREA_HEIGHT, opacity: presentation.safeAreaOpacity / 0.1 }} />
            <View className="absolute left-3 top-3 rounded-full bg-black/30 px-2 py-1">
              <Text className="text-[9px] font-bold tracking-[1px] text-white">安全区预览</Text>
            </View>
          </>
        ) : null}
      </ImageBackground>
    </View>
  );
}
