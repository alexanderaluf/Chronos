import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";

import type { ShiftPay } from "@/domain/pay/shift-pay";
import { formatHours, formatMoney, formatStatementMoney } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon, type FilledIconName } from "@/shared/ui/filled-icon";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

type FactTone = "default" | "accent" | "warning";

function Fact({ icon, label, tone = "default" }: { icon: FilledIconName; label: string; tone?: FactTone }) {
  const theme = useAppThemeColors();
  const iconColor = tone === "warning" ? theme.warning : tone === "accent" ? theme.accent : theme.muted;
  const textClass = tone === "warning" ? "text-warning" : tone === "accent" ? "text-accent" : "text-foreground";
  return (
    <View className="flex-row items-center gap-1.5 rounded-full bg-background/70 px-3 py-1.5">
      <FilledIcon color={iconColor} name={icon} size={14} />
      <Text className={`font-manrope-semibold text-xs ${textClass}`} maxFontSizeMultiplier={1.3} style={{ fontVariant: ["tabular-nums"] }}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Live shift pay summary, positioned right above the primary Save button so
 * changes to hours, breaks, tips, bonus, or rate update immediately in view.
 */
export function ShiftEarningsCard({
  pay,
  currency,
  isRunning,
  details,
}: {
  pay: ShiftPay | null;
  currency: string;
  isRunning: boolean;
  details: ReactNode;
}) {
  const { t } = useTranslation();
  const theme = useAppThemeColors();
  const { size } = useScreenSize();
  const [open, setOpen] = useState(false);
  const amountSize = bySize(size, { small: 28, medium: 34, large: 38 });
  const padding = bySize(size, { small: 16, medium: 18, large: 20 });

  return (
    <View className="gap-3">
      <View
        className="gap-3 rounded-[28px] border"
        style={{
          backgroundColor: colorWithAlpha(theme.accent, theme.isDark ? 0.14 : 0.11),
          borderColor: colorWithAlpha(theme.accent, theme.isDark ? 0.3 : 0.22),
          padding,
        }}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            <FilledIcon name="payments" size={20} tone="accent" />
            <Text className="font-manrope-bold text-sm text-foreground" maxFontSizeMultiplier={1.25} numberOfLines={1}>
              {t("shift.earningsTitle")}
            </Text>
          </View>
          {pay ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              className="min-h-9 flex-row items-center gap-1.5 rounded-full bg-background/70 px-3 py-1.5"
              hitSlop={6}
              style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
              onPress={() => {
                Keyboard.dismiss();
                setOpen((value) => !value);
              }}
            >
              <FilledIcon name={open ? "close" : "info"} size={16} tone="accent" />
              <Text className="font-manrope-semibold text-xs text-accent" maxFontSizeMultiplier={1.2}>
                {open ? t("shift.hideCalculation") : t("shift.showCalculation")}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {pay ? (
          <>
            <Text
              adjustsFontSizeToFit
              className="font-manrope-bold text-foreground"
              maxFontSizeMultiplier={1.2}
              minimumFontScale={0.6}
              numberOfLines={1}
              style={{ fontSize: amountSize, lineHeight: Math.round(amountSize * 1.18), fontVariant: ["tabular-nums"] }}
            >
              {formatMoney(pay.total, currency)}
            </Text>
            <View className="flex-row flex-wrap gap-1.5">
              <Fact icon="work" label={t("shift.workedChip", { hours: formatHours(pay.workedMinutes) })} />
              {pay.overtimeMinutes > 0 ? <Fact icon="more-time" label={t("shift.overtimeChip", { hours: formatHours(pay.overtimeMinutes) })} tone="warning" /> : null}
              {pay.holidayMinutes > 0 ? <Fact icon="celebration" label={t("shift.holidayChip", { hours: formatHours(pay.holidayMinutes) })} tone="accent" /> : null}
              {pay.isNightShift ? <Fact icon="night" label={t("shift.nightChip")} /> : null}
              {pay.isRestDay ? <Fact icon="weekend" label={t("shift.restDayChip")} tone="accent" /> : null}
              {pay.bonus > 0 ? <Fact icon="gift" label={t("shift.bonusChip", { amount: formatStatementMoney(pay.bonus, currency) })} /> : null}
              {pay.tips > 0 ? <Fact icon="tips" label={t("shift.tipsChip", { amount: formatStatementMoney(pay.tips, currency) })} /> : null}
            </View>
          </>
        ) : (
          <Text className="font-sans text-sm leading-5 text-muted">{isRunning ? t("shift.earningsRunning") : t("shift.earningsInvalid")}</Text>
        )}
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
