import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { useNextPlannedShift } from "@/data/hooks/queries";
import { formatMinuteOfDay, fromLocalDateKey, toLocalDateKey } from "@/domain/time/time";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatDayLabel } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon } from "@/shared/ui/filled-icon";
import { useScreenSize } from "@/shared/ui/use-screen-size";

/** Compact banner for the next shift from the weekly schedule, if one is planned. */
export function NextPlannedShiftCard() {
  const { t } = useTranslation();
  const { direction, language } = useAppLocalization();
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const next = useNextPlannedShift(toLocalDateKey(new Date()));
  if (!next.data) return null;
  const plan = next.data;
  const isToday = plan.date === toLocalDateKey(new Date());

  return (
    <Pressable
      accessibilityRole="button"
      className={`min-h-14 flex-row items-center gap-3 rounded-[24px] bg-surface ${size === "small" ? "px-3.5 py-2.5" : "px-4 py-3"}`}
      style={({ pressed }) => ({ direction, opacity: pressed ? 0.72 : 1 })}
      onPress={() => router.push("/tools/weekly-schedule")}
    >
      <View className="size-10 items-center justify-center rounded-xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
        <FilledIcon name="week" size={20} tone="accent" />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-manrope-medium text-xs text-muted" maxFontSizeMultiplier={1.2} numberOfLines={1}>
          {t("home.nextPlanned")}
        </Text>
        <Text className="font-manrope-semibold text-sm text-foreground" maxFontSizeMultiplier={1.25} numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
          {isToday ? t("home.today") : formatDayLabel(fromLocalDateKey(plan.date), language)} · {formatMinuteOfDay(plan.startMinute)}–
          {formatMinuteOfDay(plan.endMinute)}
        </Text>
      </View>
      <FilledIcon name="chevron-right" size={20} tone="muted" />
    </Pressable>
  );
}
