import { ImageBackground, Pressable, Text, View } from "react-native";
import { useI18n } from "@/lib/i18n";
import { getBackgroundForSettings } from "@/lib/reminder/backgrounds";
import { CUSTOM_SAFE_AREA_HEIGHT, getBackgroundPresentation } from "@/lib/reminder/background-presentation";
import { formatReminderMeta, getColorStage, getDisplayProjection, stageColors } from "@/lib/reminder/rules";
import { getReminderSymbol } from "@/lib/reminder/symbols";
import type { DisplaySettings, TodoItem } from "@/lib/reminder/types";

interface ReminderPreviewProps {
  items: TodoItem[];
  settings: DisplaySettings;
  now?: Date;
  expanded?: boolean;
  onPublish?: () => void;
  publishBusy?: boolean;
}

function symbolFor(item: TodoItem): string {
  return item.symbolType === "textBadge" ? item.symbolValue : getReminderSymbol(item.symbolValue, item.symbolType).label;
}

export function ReminderPreview({ items, settings, now = new Date(), expanded = false, onPublish, publishBusy = false }: ReminderPreviewProps) {
  const { t } = useI18n();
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
        key={`${background.id}-${typeof background.source === "number" ? background.source : background.source?.uri ?? background.fallbackColor}`}
        source={background.source}
        resizeMode="cover"
        imageStyle={{ opacity: 0.92 }}
        style={{ minHeight: expanded ? 280 : 222, justifyContent: contentPosition }}
      >
        <View className="p-5" style={{ backgroundColor: `rgba(255,255,255,${presentation.contentOverlayOpacity})` }}>
          <View className="mb-4 flex-row items-start justify-between">
            <Text className="pt-1 text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: background.inkColor }}>
              {t("lockScreenPreview")}
            </Text>
            <View className="items-end">
              {onPublish && !expanded ? (
                <Pressable
                  onPress={onPublish}
                  disabled={publishBusy}
                  accessibilityLabel={t("publish")}
                  style={({ pressed }) => ({
                    opacity: publishBusy ? 0.55 : pressed ? 0.75 : 1,
                    borderRadius: 999,
                    backgroundColor: "#17302D",
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    transform: [{ translateY: -2 }],
                  })}
                >
                  <Text className="text-[13px] font-bold text-[#FFF9EA]">{publishBusy ? t("publishing") : t("publish")}</Text>
                </Pressable>
              ) : null}
              <Text className="mt-1 text-[10px] font-semibold" style={{ color: background.inkColor }}>
                {items.length ? t("allSyncedItems", { count: items.length }) : t("noActiveReminders")}
              </Text>
            </View>
          </View>
          {visibleItems.length ? (
            <View className="gap-3">
              {visibleItems.map((item) => {
                const stage = getColorStage(item, now);
                const stageColor = stageColors[stage];
                const symbol = symbolFor(item);
                return (
                  <View key={item.id} className="flex-row items-center">
                    {projection.showSymbol ? (
                      <View
                        className="mr-3 h-12 w-12 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: stageColor.soft, borderColor: stageColor.solid, borderWidth: 3 }}
                      >
                        <Text className={item.symbolType === "textBadge" ? "text-[16px] font-black" : "text-2xl"} style={{ color: stageColor.solid }} numberOfLines={1}>
                          {symbol}
                        </Text>
                      </View>
                    ) : null}
                    <View className="flex-1">
                      {projection.showText ? (
                        <Text className="text-[18px] font-bold leading-6" style={{ color: background.inkColor }} numberOfLines={1}>
                          {item.text}
                        </Text>
                      ) : null}
                      {projection.showTime ? (
                        <Text className="mt-1 text-[10px] font-medium" style={{ color: background.inkColor, opacity: 0.75 }} numberOfLines={1}>
                          {formatReminderMeta(item, stage)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
              {!expanded && items.length > 3 ? (
                <Text className="pt-1 text-[11px] font-semibold" style={{ color: background.inkColor, opacity: 0.72 }}>
                  {t("moreItems", { count: items.length - 3 })}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text className="text-[18px] font-bold" style={{ color: background.inkColor }}>
              {t("noReminderHint")}
            </Text>
          )}
        </View>
        {presentation.showsSafeAreaLabel ? (
          <>
            <View className="absolute inset-x-0 top-0 bg-black/10" style={{ height: CUSTOM_SAFE_AREA_HEIGHT, opacity: presentation.safeAreaOpacity / 0.1 }} />
            <View className="absolute inset-x-0 bottom-0 bg-black/10" style={{ height: CUSTOM_SAFE_AREA_HEIGHT, opacity: presentation.safeAreaOpacity / 0.1 }} />
          </>
        ) : null}
      </ImageBackground>
    </View>
  );
}
