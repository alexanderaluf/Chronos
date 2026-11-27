import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, View } from "react-native";

import { useAppLocalization } from "@/localization/localization-provider";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon } from "@/shared/ui/filled-icon";
import { EditableInput } from "@/shared/ui/form/editable-input";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

const PRESET_ROWS = [
  [0, 15, 30],
  [45, 60],
] as const;
const ALL_PRESETS = [0, 15, 30, 45, 60] as const;

function BreakOptionCell({
  label,
  selected,
  icon,
  onPress,
}: {
  label: string;
  selected: boolean;
  icon?: "edit-note";
  onPress: () => void;
}) {
  const theme = useAppThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className="min-h-11 min-w-0 flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border px-2 py-2"
      style={({ pressed }) => ({
        backgroundColor: selected ? colorWithAlpha(theme.accent, theme.isDark ? 0.2 : 0.14) : theme.background,
        borderColor: selected ? theme.accent : "transparent",
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      {icon ? <FilledIcon name={icon} size={16} tone={selected ? "accent" : "muted"} /> : null}
      <Text
        adjustsFontSizeToFit
        className={`text-center font-manrope-semibold text-sm ${selected ? "text-accent" : "text-foreground"}`}
        maxFontSizeMultiplier={1.25}
        minimumFontScale={0.8}
        numberOfLines={1}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Self-contained Break card: shows paid/unpaid rule badge and a symmetrical
 * 3 × 2 grid of preset durations (None, 15, 30, 45, 60 min, Other) that fits
 * small, medium, and large phone screens cleanly without jagged chip wrapping.
 */
export function BreakPicker({
  value,
  isUnpaid,
  onChange,
}: {
  value: string;
  isUnpaid: boolean;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const { direction } = useAppLocalization();
  const theme = useAppThemeColors();
  const { size } = useScreenSize();
  const trimmed = value.trim();
  const current = trimmed === "" ? 0 : Number(trimmed);
  const isPreset = /^\d+$/.test(trimmed) && ALL_PRESETS.some((preset) => preset === current);
  const [isCustom, setIsCustom] = useState(!isPreset && trimmed !== "");
  const [focusCustom, setFocusCustom] = useState(false);
  const showInput = isCustom || (!isPreset && trimmed !== "");
  const padding = bySize(size, { small: 14, medium: 16, large: 18 });

  return (
    <View className="gap-3 rounded-[28px] bg-surface" style={{ direction, padding }}>
      <View className="flex-row items-center gap-3">
        <View className="size-9 items-center justify-center rounded-xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
          <FilledIcon name="coffee" size={18} tone="accent" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-manrope-bold text-base text-foreground" maxFontSizeMultiplier={1.25} numberOfLines={1}>
            {t("shift.breakTitle")}
          </Text>
          <Text className="font-sans text-xs text-muted" maxFontSizeMultiplier={1.25} numberOfLines={1}>
            {isUnpaid ? t("shift.breakUnpaidHint") : t("shift.breakPaidHint")}
          </Text>
        </View>
        <View className="rounded-full bg-background px-2.5 py-1">
          <Text className="font-manrope-semibold text-xs text-muted" maxFontSizeMultiplier={1.2}>
            {isUnpaid ? t("shift.unpaidBadge") : t("shift.paidBadge")}
          </Text>
        </View>
      </View>

      <View className="gap-2">
        <View className="flex-row gap-2">
          {PRESET_ROWS[0].map((minutes) => (
            <BreakOptionCell
              key={minutes}
              label={minutes === 0 ? t("shift.breakNone") : t("shift.breakMinutes", { minutes })}
              selected={!showInput && current === minutes}
              onPress={() => {
                setIsCustom(false);
                setFocusCustom(false);
                onChange(String(minutes));
              }}
            />
          ))}
        </View>
        <View className="flex-row gap-2">
          {PRESET_ROWS[1].map((minutes) => (
            <BreakOptionCell
              key={minutes}
              label={t("shift.breakMinutes", { minutes })}
              selected={!showInput && current === minutes}
              onPress={() => {
                setIsCustom(false);
                setFocusCustom(false);
                onChange(String(minutes));
              }}
            />
          ))}
          <BreakOptionCell
            icon="edit-note"
            label={t("shift.breakOther")}
            selected={showInput}
            onPress={() => {
              setIsCustom(true);
              setFocusCustom(true);
              if (ALL_PRESETS.some((preset) => preset === current)) onChange("");
            }}
          />
        </View>
      </View>

      {showInput ? (
        <View className="pt-0.5">
          <EditableInput
            autoFocus={focusCustom}
            keyboardType="number-pad"
            label={t("shift.breakLength")}
            numeric
            placeholder="20"
            trailing={<Text className="font-sans text-sm text-muted">{t("units.minutesSuffix")}</Text>}
            value={value}
            onChangeText={onChange}
          />
        </View>
      ) : null}
    </View>
  );
}
