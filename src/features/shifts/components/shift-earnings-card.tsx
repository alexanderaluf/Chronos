import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";

import type { ShiftPay } from "@/domain/pay/shift-pay";
import { formatHours, formatMoney } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon, type FilledIconName } from "@/shared/ui/filled-icon";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

function Fact({ icon, label }: { icon: FilledIconName; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5 rounded-full bg-background/60 px-3 py-1.5">
      <FilledIcon name={icon} size={15} tone="muted" />
      <Text className="font-manrope-semibold text-xs text-foreground" maxFontSizeMultiplier={1.4} style={{ fontVariant: ["tabular-nums"] }}>
        {label}
      </Text>
    </View>
  );
}

/**
 * What this shift pays, updated live while the user edits. The total and a
 * few plain facts (hours, overtime, night…) are always visible; the full
 * calculation opens on request, so the page stays simple.
 */
export function ShiftEarningsCard({
  pay,
  currency,
  isRunning,
  details,
}: {
  /** null = no estimate (running shift or an invalid field). */
  pay: ShiftPay | null;
  currency: string;
  isRunning: boolean;
  /** The full breakdown and notes, shown on request. */
  details: ReactNode;
}) {
  const { t } = useTranslation();
  const theme = useAppThemeColors();
  const { size } = useScreenSize();
  const [open, setOpen] = useState(false);
  const amountSize = bySize(size, { small: 28, medium: 32, large: 36 });

  return (
    <View className="gap-3">
      <View className="gap-3 rounded-[28px] p-5" style={{ backgroundColor: colorWithAlpha(theme.accent, theme.isDark ? 0.14 : 0.12) }}>
        <View className="flex-row items-center gap-2">
          <FilledIcon name="payments" size={20} tone="accent" />
          <Text className="font-manrope-semibold text-sm text-foreground">{t("shift.earningsTitle")}</Text>
        </View>
        {pay ? (
          <>
            <Text
              adjustsFontSizeToFit
              className="font-manrope-bold text-foreground"
              maxFontSizeMultiplier={1.2}
              minimumFontScale={0.6}
              numberOfLines={1}
              style={{ fontSize: amountSize, lineHeight: amountSize * 1.2, fontVariant: ["tabular-nums"] }}
            >
              {formatMoney(pay.total, currency)}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <Fact icon="work" label={t("shift.workedChip", { hours: formatHours(pay.workedMinutes) })} />
              {pay.overtimeMinutes > 0 ? <Fact icon="more-time" label={t("shift.overtimeChip", { hours: formatHours(pay.overtimeMinutes) })} /> : null}
              {pay.holidayMinutes > 0 ? <Fact icon="celebration" label={t("shift.holidayChip", { hours: formatHours(pay.holidayMinutes) })} /> : null}
              {pay.isNightShift ? <Fact icon="night" label={t("shift.nightChip")} /> : null}
              {pay.isRestDay ? <Fact icon="weekend" label={t("shift.restDayChip")} /> : null}
            </View>
          </>
        ) : (
          <Text className="font-sans text-sm leading-5 text-muted">{isRunning ? t("shift.earningsRunning") : t("shift.earningsInvalid")}</Text>
        )}
        {pay ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            className="min-h-11 flex-row items-center gap-2 self-start"
            hitSlop={6}
            style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
            onPress={() => setOpen((value) => !value)}
          >
            <FilledIcon name={open ? "close" : "info"} size={18} tone="accent" />
            <Text className="font-manrope-semibold text-sm text-accent">{open ? t("shift.hideCalculation") : t("shift.showCalculation")}</Text>
          </Pressable>
        ) : null}
      </View>
      {open && pay ? (
        <Animated.View
          className="gap-3"
          entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
          exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)}
        >
          {details}
        </Animated.View>
      ) : null}
    </View>
  );
}
