import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";

import { addLocalDays, formatMinuteOfDay, minuteOfDay, startOfLocalDay } from "@/domain/time/time";
import { localizedWeekday } from "@/localization/dates";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatDate, formatHours } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon, type FilledIconName } from "@/shared/ui/filled-icon";
import { minuteToReferenceDate } from "@/shared/ui/form/date-time-field";
import { PickerPressable } from "@/shared/ui/form/picker-pressable";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

/** Quick date pill ("Today", "Yesterday"). */
function QuickDayPill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useAppThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className="min-h-10 items-center justify-center rounded-full border px-3.5 py-1.5"
      hitSlop={4}
      style={({ pressed }) => ({
        backgroundColor: selected ? colorWithAlpha(theme.accent, theme.isDark ? 0.2 : 0.15) : theme.background,
        borderColor: selected ? theme.accent : "transparent",
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      <Text
        className={`font-manrope-semibold text-xs ${selected ? "text-accent" : "text-foreground"}`}
        maxFontSizeMultiplier={1.25}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** One-tap previous / next day stepper button. */
function DayStepButton({ icon, label, onPress }: { icon: "chevron-left" | "chevron-right"; label: string; onPress: () => void }) {
  const theme = useAppThemeColors();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="size-10 items-center justify-center rounded-full"
      hitSlop={4}
      style={({ pressed }) => ({
        backgroundColor: theme.background,
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      <FilledIcon name={icon} size={22} tone="foreground" />
    </Pressable>
  );
}

/** Tappable clock well ("Start 08:00" or "End 16:00"). */
function TimeWell({
  label,
  icon,
  minute,
  highlighted,
  accessibilityExtra,
  onChange,
}: {
  label: string;
  icon: FilledIconName;
  minute: number;
  highlighted?: boolean;
  accessibilityExtra?: string;
  onChange: (minute: number) => void;
}) {
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const display = formatMinuteOfDay(minute);
  const fontSize = bySize(size, { small: 28, medium: 34, large: 40 });
  const padClass = size === "small" ? "px-3 py-2.5" : "px-3.5 py-3";

  return (
    <PickerPressable
      accessibilityValue={accessibilityExtra ? `${display}, ${accessibilityExtra}` : display}
      className={`min-w-0 flex-1 justify-between gap-1.5 rounded-2xl border ${padClass}`}
      label={label}
      mode="time"
      style={{
        backgroundColor: highlighted
          ? colorWithAlpha(theme.accent, theme.isDark ? 0.14 : 0.1)
          : colorWithAlpha(theme.background, theme.isDark ? 0.6 : 0.72),
        borderColor: highlighted ? colorWithAlpha(theme.accent, 0.45) : colorWithAlpha(theme.border, 0.55),
      }}
      value={minuteToReferenceDate(minute)}
      onChange={(date) => onChange(minuteOfDay(date))}
    >
      <View className="flex-row items-center justify-between gap-1">
        <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
          <FilledIcon name={icon} size={15} tone="accent" />
          <Text className="min-w-0 flex-1 font-manrope-semibold text-xs text-muted" maxFontSizeMultiplier={1.25} numberOfLines={1}>
            {label}
          </Text>
        </View>
        <FilledIcon name="clock" size={14} tone="muted" />
      </View>
      <Text
        adjustsFontSizeToFit
        className="font-manrope-bold text-foreground"
        maxFontSizeMultiplier={1.15}
        minimumFontScale={0.65}
        numberOfLines={1}
        style={{ fontSize, lineHeight: Math.round(fontSize * 1.15), fontVariant: ["tabular-nums"], writingDirection: "ltr" }}
      >
        {display}
      </Text>
    </PickerPressable>
  );
}

/**
 * Primary shift schedule card:
 * 1. Date picker bar + one-tap Today / Yesterday shortcuts + ‹ / › day steppers.
 * 2. Symmetrical Start → End clock wells (native OS time picker).
 * 3. Live paid/worked duration summary + automatic overnight (+1 day) indicator.
 */
export function ShiftTimeCard({
  day,
  startMinute,
  endMinute,
  isRunning,
  totalMinutes,
  unpaidBreakMinutes,
  onDayChange,
  onStartChange,
  onEndChange,
}: {
  day: Date;
  startMinute: number;
  endMinute: number;
  isRunning: boolean;
  totalMinutes: number;
  /** Unpaid break minutes deducted from totalMinutes (0 when paid or no break). */
  unpaidBreakMinutes: number;
  onDayChange: (day: Date) => void;
  onStartChange: (minute: number) => void;
  onEndChange: (minute: number) => void;
}) {
  const { t } = useTranslation();
  const { direction, language } = useAppLocalization();
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const today = startOfLocalDay(new Date());
  const yesterday = addLocalDays(today, -1);
  const isToday = day.getTime() === today.getTime();
  const isYesterday = day.getTime() === yesterday.getTime();
  const endsNextDay = !isRunning && endMinute <= startMinute;
  const workedMinutes = Math.max(0, totalMinutes - unpaidBreakMinutes);
  const padding = bySize(size, { small: 14, medium: 18, large: 20 });

  return (
    <View
      className="gap-3.5 overflow-hidden rounded-[28px] border"
      style={{
        backgroundColor: theme.surface,
        borderColor: colorWithAlpha(theme.accent, theme.isDark ? 0.34 : 0.24),
        direction,
        padding,
      }}
    >
      <LinearGradient
        colors={[colorWithAlpha(theme.accent, theme.isDark ? 0.14 : 0.1), colorWithAlpha(theme.accent, 0.02), colorWithAlpha(theme.accent, 0)]}
        end={{ x: 0.85, y: 1 }}
        locations={[0, 0.55, 1]}
        pointerEvents="none"
        start={{ x: 0, y: 0 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Date picker row */}
      <PickerPressable
        accessibilityValue={`${localizedWeekday(day, language)}, ${formatDate(day)}`}
        className="min-h-14 flex-row items-center gap-3 rounded-2xl border px-3 py-2.5"
        label={t("shift.date")}
        mode="date"
        style={{
          backgroundColor: colorWithAlpha(theme.background, theme.isDark ? 0.6 : 0.72),
          borderColor: colorWithAlpha(theme.border, 0.55),
        }}
        value={day}
        onChange={(date) => onDayChange(startOfLocalDay(date))}
      >
        <View className="size-10 items-center justify-center rounded-xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
          <FilledIcon name="calendar" size={20} tone="accent" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-manrope-medium text-xs text-muted" maxFontSizeMultiplier={1.25} numberOfLines={1}>
            {localizedWeekday(day, language)}
          </Text>
          <Text
            className={`font-manrope-bold text-foreground ${size === "small" ? "text-base" : "text-lg"}`}
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatDate(day)}
          </Text>
        </View>
        <View className="size-9 items-center justify-center rounded-full" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.12) }}>
          <FilledIcon name="edit-calendar" size={18} tone="accent" />
        </View>
      </PickerPressable>

      {/* Quick day shortcuts + day steppers */}
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row flex-wrap items-center gap-2">
          <QuickDayPill label={t("shift.today")} selected={isToday} onPress={() => onDayChange(today)} />
          <QuickDayPill label={t("shift.yesterday")} selected={isYesterday} onPress={() => onDayChange(yesterday)} />
        </View>
        <View className="flex-row items-center gap-1.5">
          <DayStepButton icon="chevron-left" label={t("shift.previousDay")} onPress={() => onDayChange(addLocalDays(day, -1))} />
          <DayStepButton icon="chevron-right" label={t("shift.followingDay")} onPress={() => onDayChange(addLocalDays(day, 1))} />
        </View>
      </View>

      {/* Start → End clock wells */}
      <View className={`flex-row items-center ${size === "small" ? "gap-1.5" : "gap-2.5"}`}>
        <TimeWell icon="play" label={t("shift.start")} minute={startMinute} onChange={onStartChange} />
        <FilledIcon name="chevron-right" size={size === "small" ? 18 : 20} tone="muted" />
        {isRunning ? (
          <View
            className={`min-w-0 flex-1 justify-center gap-1.5 self-stretch rounded-2xl border ${size === "small" ? "px-3 py-2.5" : "px-3.5 py-3"}`}
            style={{
              backgroundColor: colorWithAlpha(theme.accent, 0.14),
              borderColor: colorWithAlpha(theme.accent, 0.4),
            }}
          >
            <FilledIcon name="timer" size={20} tone="accent" />
            <Text className="font-manrope-bold text-sm text-accent" maxFontSizeMultiplier={1.25}>
              {t("shift.stillOnShift")}
            </Text>
          </View>
        ) : (
          <TimeWell
            accessibilityExtra={endsNextDay ? t("shift.endsNextDayBadge") : undefined}
            highlighted={endsNextDay}
            icon="stop"
            label={t("shift.end")}
            minute={endMinute}
            onChange={onEndChange}
          />
        )}
      </View>

      {/* Duration & overnight summary strip */}
      <View
        className="flex-row flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: colorWithAlpha(theme.border, 0.65) }}
      >
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <FilledIcon name="work" size={16} tone="accent" />
            <Text className="font-manrope-bold text-sm text-foreground" maxFontSizeMultiplier={1.25} style={{ fontVariant: ["tabular-nums"] }}>
              {!isRunning && unpaidBreakMinutes > 0
                ? t("shift.paidTime", { hours: formatHours(workedMinutes) })
                : t("shift.totalTime", { hours: formatHours(totalMinutes) })}
            </Text>
          </View>
          {!isRunning && unpaidBreakMinutes > 0 ? (
            <Text className="ps-[22px] font-sans text-xs text-muted" maxFontSizeMultiplier={1.25} style={{ fontVariant: ["tabular-nums"] }}>
              {t("shift.shiftSpanWithBreak", { total: formatHours(totalMinutes), minutes: unpaidBreakMinutes })}
            </Text>
          ) : null}
        </View>
        {endsNextDay ? (
          <View
            className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
            style={{ backgroundColor: colorWithAlpha(theme.accent, theme.isDark ? 0.2 : 0.14) }}
          >
            <FilledIcon name="night" size={14} tone="accent" />
            <Text className="font-manrope-semibold text-xs text-accent" maxFontSizeMultiplier={1.2}>
              {t("shift.endsNextDayBadge")}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
