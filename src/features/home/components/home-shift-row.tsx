import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import type { ShiftWithPay } from "@/domain/pay/period-summary";
import { fromIso, startOfLocalDay, toLocalDateKey } from "@/domain/time/time";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatDayLabel, formatHours, formatStatementMoney, formatTime } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

type TagTone = "muted" | "accent" | "warning";
type Tag = { key: string; label: string; tone: TagTone };

function MinimalTag({ tag }: { tag: Tag }) {
  const theme = useAppThemeColors();
  const bg =
    tag.tone === "warning"
      ? colorWithAlpha(theme.warning, theme.isDark ? 0.18 : 0.13)
      : tag.tone === "accent"
        ? colorWithAlpha(theme.accent, theme.isDark ? 0.18 : 0.12)
        : colorWithAlpha(theme.background, theme.isDark ? 0.75 : 0.85);
  const textClass =
    tag.tone === "warning" ? "text-warning" : tag.tone === "accent" ? "text-accent" : "text-muted";

  return (
    <View className="rounded-md px-2 py-0.5" style={{ backgroundColor: bg }}>
      <Text
        className={`font-manrope-semibold text-[11px] leading-4 ${textClass}`}
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {tag.label}
      </Text>
    </View>
  );
}

/**
 * Modern, minimalistic mobile shift card:
 *   [Weekday / Day]  │  [08:00 – 16:00 + subtle metadata]     [Pay / Hours]
 * Adapts typography, padding, and column widths across small, medium, and large phones.
 */
export function HomeShiftRow({ item }: { item: ShiftWithPay }) {
  const { t } = useTranslation();
  const { direction, language, isRTL } = useAppLocalization();
  const { size } = useScreenSize();
  const isCompact = size === "small";

  const { shift, job, pay } = item;
  const start = fromIso(shift.startAt);
  const end = shift.endAt ? fromIso(shift.endAt) : null;
  const isToday = toLocalDateKey(start) === toLocalDateKey(new Date());
  const weekday = t("dates.shortWeekdays", { returnObjects: true })[start.getDay()];

  // Calendar days between start and end (rounded, so DST days still count as one).
  const extraDays = end ? Math.round((startOfLocalDay(end).getTime() - startOfLocalDay(start).getTime()) / 86_400_000) : 0;
  const clockRange = `${formatTime(start)} – ${end ? formatTime(end) : t("shiftRow.now")}`;
  const amount = formatStatementMoney(pay.total, job.currencyCode);
  const label = shift.label?.trim() ?? "";
  const note = shift.note?.trim() ?? "";

  const tags: Tag[] = [];
  if (pay.overtimeMinutes > 0) {
    tags.push({ key: "ot", label: t("home.row.overtime", { hours: formatHours(pay.overtimeMinutes) }), tone: "warning" });
  }
  if (pay.holidayMinutes > 0) {
    tags.push({ key: "holiday", label: t("home.row.holiday", { hours: formatHours(pay.holidayMinutes) }), tone: "accent" });
  }
  if (pay.isRestDay) {
    tags.push({ key: "rest", label: t("home.row.restDay"), tone: "accent" });
  }
  if (pay.isNightShift) {
    tags.push({ key: "night", label: t("home.row.night"), tone: "muted" });
  }
  if (pay.tips > 0) {
    tags.push({ key: "tips", label: t("home.row.tips", { amount: formatStatementMoney(pay.tips, job.currencyCode) }), tone: "muted" });
  }
  if (pay.bonus > 0) {
    tags.push({ key: "bonus", label: t("home.row.bonus", { amount: formatStatementMoney(pay.bonus, job.currencyCode) }), tone: "muted" });
  }

  const hasSecondaryLine = label !== "" || tags.length > 0;

  const accessibilityLabel = [
    formatDayLabel(start, language),
    label || null,
    `${clockRange}${extraDays > 0 ? ` +${extraDays}` : ""}`,
    formatHours(pay.workedMinutes),
    amount,
    ...tags.map((tag) => tag.label),
    note ? t("home.row.note", { note }) : null,
  ]
    .filter(Boolean)
    .join(", ");

  const dateColWidth = bySize(size, { small: 36, medium: 40, large: 44 });
  const timeFontSize = bySize(size, { small: 15, medium: 16, large: 17 });
  const dayFontSize = bySize(size, { small: 17, medium: 19, large: 20 });

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={`flex-row items-center rounded-[20px] bg-surface ${isCompact ? "mx-4 gap-3 px-3.5 py-3" : "mx-5 gap-3.5 px-4 py-3.5"}`}
      style={({ pressed }) => ({
        direction,
        opacity: pressed ? 0.72 : 1,
      })}
      onPress={() => router.push(`/shifts/${shift.id}`)}
    >
      {/* Minimal date column */}
      <View className="shrink-0 items-center justify-center gap-0.5" style={{ width: dateColWidth }}>
        <Text
          className={`text-center font-manrope-semibold text-[11px] uppercase ${isToday ? "text-accent" : "text-muted"}`}
          maxFontSizeMultiplier={1.15}
          numberOfLines={1}
        >
          {weekday}
        </Text>
        <Text
          className={`text-center font-manrope-bold ${isToday ? "text-accent" : "text-foreground"}`}
          maxFontSizeMultiplier={1.15}
          numberOfLines={1}
          style={{ fontSize: dayFontSize, lineHeight: Math.round(dayFontSize * 1.15), fontVariant: ["tabular-nums"] }}
        >
          {start.getDate()}
        </Text>
      </View>

      {/* Crisp vertical shift-color accent line */}
      <View
        className="w-[3px] shrink-0 self-stretch rounded-full"
        style={{ backgroundColor: shift.color ?? job.color, minHeight: 34 }}
      />

      {/* Main content */}
      <View className="min-w-0 flex-1 gap-1.5">
        <View className="flex-row items-center justify-between gap-2.5">
          {/* Start: clock range (+ optional label underneath if no tags, or clean first line) */}
          <View className="min-w-0 flex-1 gap-0.5">
            <View className="flex-row items-baseline gap-1.5">
              <Text
                className="font-manrope-bold text-foreground"
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                style={{
                  fontSize: timeFontSize,
                  lineHeight: Math.round(timeFontSize * 1.3),
                  fontVariant: ["tabular-nums"],
                  writingDirection: "ltr",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {clockRange}
              </Text>
              {extraDays > 0 ? (
                <Text
                  className="font-manrope-bold text-[11px] text-accent"
                  maxFontSizeMultiplier={1.15}
                  style={{ fontVariant: ["tabular-nums"], writingDirection: "ltr" }}
                >
                  {`+${extraDays}`}
                </Text>
              ) : null}
            </View>

            {label !== "" && tags.length === 0 ? (
              <Text className="font-manrope-medium text-xs text-muted" maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {label}
              </Text>
            ) : null}
          </View>

          {/* End: pay + worked duration */}
          <View className="max-w-[44%] shrink items-end gap-0.5">
            <Text
              adjustsFontSizeToFit
              className="font-manrope-bold text-foreground"
              maxFontSizeMultiplier={1.2}
              minimumFontScale={0.78}
              numberOfLines={1}
              style={{
                fontSize: timeFontSize,
                lineHeight: Math.round(timeFontSize * 1.3),
                direction: "ltr",
                writingDirection: "ltr",
                textAlign: isRTL ? "left" : "right",
                fontVariant: ["tabular-nums"],
              }}
            >
              {amount}
            </Text>
            <Text
              className="font-sans text-xs text-muted"
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              style={{
                direction: "ltr",
                textAlign: isRTL ? "left" : "right",
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatHours(pay.workedMinutes)}
            </Text>
          </View>
        </View>

        {hasSecondaryLine && tags.length > 0 ? (
          <View className="flex-row flex-wrap items-center gap-1.5">
            {label !== "" ? (
              <Text className="pe-0.5 font-manrope-medium text-xs text-muted" maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {label}
              </Text>
            ) : null}
            {tags.map((tag) => (
              <MinimalTag key={tag.key} tag={tag} />
            ))}
          </View>
        ) : null}

        {note !== "" ? (
          <Text className="font-sans text-xs text-muted" maxFontSizeMultiplier={1.2} numberOfLines={1}>
            {note}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
