import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { formatMinuteOfDay, minuteOfDay, startOfLocalDay } from "@/domain/time/time";
import { localizedWeekday } from "@/localization/dates";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatDate, formatHours } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon, type FilledIconName } from "@/shared/ui/filled-icon";
import { ChipGroup, ChoiceChip } from "@/shared/ui/form/choice-chip";
import { minuteToReferenceDate } from "@/shared/ui/form/date-time-field";
import { PickerPressable } from "@/shared/ui/form/picker-pressable";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

function addDays(day: Date, days: number) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

/** One big tappable clock time ("Start 08:00"). */
function TimeButton({
  label,
  icon,
  minute,
  badge,
  onChange,
}: {
  label: string;
  icon: FilledIconName;
  minute: number;
  /** Small accent note under the time, e.g. "Next day". */
  badge?: string;
  onChange: (minute: number) => void;
}) {
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const display = formatMinuteOfDay(minute);
  const fontSize = bySize(size, { small: 34, medium: 42, large: 48 });
  return (
    <PickerPressable
      accessibilityValue={badge ? `${display}, ${badge}` : display}
      className="min-w-0 flex-1 gap-1 rounded-2xl px-3 py-3"
      label={label}
      mode="time"
      style={{ backgroundColor: colorWithAlpha(theme.background, theme.isDark ? 0.5 : 0.55) }}
      value={minuteToReferenceDate(minute)}
      onChange={(date) => onChange(minuteOfDay(date))}
    >
      <View className="flex-row items-center gap-1.5">
        <FilledIcon name={icon} size={16} tone="accent" />
        <Text className="font-manrope-medium text-xs text-muted" numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text
        adjustsFontSizeToFit
        className="font-manrope-bold text-foreground"
        maxFontSizeMultiplier={1.15}
        minimumFontScale={0.6}
        numberOfLines={1}
        style={{ fontSize, lineHeight: fontSize * 1.15, fontVariant: ["tabular-nums"], writingDirection: "ltr" }}
      >
        {display}
      </Text>
      <Text className="font-manrope-semibold text-xs text-accent" numberOfLines={1}>
        {badge ?? " "}
      </Text>
    </PickerPressable>
  );
}

/**
 * The heart of the shift editor: which day, from when to when, and for how
 * long. Big tappable times open the native time picker; "Today" and
 * "Yesterday" cover most entries in one tap.
 */
export function ShiftTimeCard({
  day,
  startMinute,
  endMinute,
  isRunning,
  totalMinutes,
  onDayChange,
  onStartChange,
  onEndChange,
}: {
  day: Date;
  startMinute: number;
  endMinute: number;
  /** A shift that is still running has no end time yet. */
  isRunning: boolean;
  /** Time from start to end (or until now while running). */
  totalMinutes: number;
  onDayChange: (day: Date) => void;
  onStartChange: (minute: number) => void;
  onEndChange: (minute: number) => void;
}) {
  const { t } = useTranslation();
  const { direction, language } = useAppLocalization();
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const today = startOfLocalDay(new Date());
  const yesterday = addDays(today, -1);
  const endsNextDay = !isRunning && endMinute <= startMinute;
  const padding = bySize(size, { small: 14, medium: 18, large: 20 });

  return (
    <View
      className="gap-4 overflow-hidden rounded-[28px] border"
      style={{ backgroundColor: theme.surface, borderColor: colorWithAlpha(theme.accent, theme.isDark ? 0.36 : 0.28), direction, padding }}
    >
      <LinearGradient
        colors={[colorWithAlpha(theme.accent, theme.isDark ? 0.16 : 0.12), colorWithAlpha(theme.accent, 0.03), colorWithAlpha(theme.accent, 0)]}
        end={{ x: 0.8, y: 1 }}
        locations={[0, 0.6, 1]}
        pointerEvents="none"
        start={{ x: 0, y: 0 }}
        style={StyleSheet.absoluteFill}
      />

      <PickerPressable
        accessibilityValue={`${localizedWeekday(day, language)}, ${formatDate(day)}`}
        className="flex-row items-center gap-3"
        label={t("shift.date")}
        mode="date"
        value={day}
        onChange={(date) => onDayChange(startOfLocalDay(date))}
      >
        <View className="size-11 items-center justify-center rounded-2xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
          <FilledIcon name="calendar" size={22} tone="accent" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-manrope-medium text-xs text-muted" numberOfLines={1}>
            {localizedWeekday(day, language)}
          </Text>
          <Text className="font-manrope-bold text-lg text-foreground" numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
            {formatDate(day)}
          </Text>
        </View>
        <FilledIcon name="edit-calendar" size={20} tone="muted" />
      </PickerPressable>

      <ChipGroup>
        <ChoiceChip label={t("shift.today")} selected={day.getTime() === today.getTime()} onPress={() => onDayChange(today)} />
        <ChoiceChip label={t("shift.yesterday")} selected={day.getTime() === yesterday.getTime()} onPress={() => onDayChange(yesterday)} />
      </ChipGroup>

      <View className="flex-row items-center gap-2">
        <TimeButton icon="play" label={t("shift.start")} minute={startMinute} onChange={onStartChange} />
        <FilledIcon name="chevron-right" size={22} tone="muted" />
        {isRunning ? (
          <View className="min-w-0 flex-1 justify-center gap-1 rounded-2xl px-3 py-3" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.14), alignSelf: "stretch" }}>
            <FilledIcon name="timer" size={22} tone="accent" />
            <Text className="font-manrope-bold text-base text-accent">{t("shift.stillOnShift")}</Text>
          </View>
        ) : (
          <TimeButton badge={endsNextDay ? t("shift.nextDay") : undefined} icon="stop" label={t("shift.end")} minute={endMinute} onChange={onEndChange} />
        )}
      </View>

      <View className="flex-row items-center gap-2 border-t pt-3" style={{ borderColor: colorWithAlpha(theme.border, 0.8) }}>
        <FilledIcon name="clock" size={18} tone="muted" />
        <Text className="font-manrope-semibold text-sm text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {t("shift.totalTime", { hours: formatHours(totalMinutes) })}
        </Text>
      </View>
    </View>
  );
}
