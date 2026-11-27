import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";

import type { Job } from "@/domain/entities";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatMoney } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon, type FilledIconName } from "@/shared/ui/filled-icon";
import { CardAction, InputCard } from "@/shared/ui/form/cards";
import { SHIFT_COLORS } from "@/shared/ui/form/color-picker";
import { EditableInput } from "@/shared/ui/form/editable-input";
import { inputToMinor, minorToInput } from "@/shared/ui/form/input-format";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

type FocusTarget = "tips" | "bonus" | "rate" | "label" | "note" | null;

function currencySymbol(code: string) {
  return code === "ILS" ? "₪" : code;
}

/** One-tap chip to add or inspect an optional shift detail. */
function ExtraChip({
  icon,
  label,
  colorDot,
  active = false,
  dashed = false,
  onPress,
}: {
  icon?: FilledIconName;
  label: string;
  colorDot?: string;
  active?: boolean;
  dashed?: boolean;
  onPress: () => void;
}) {
  const theme = useAppThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      className={`min-h-11 flex-row items-center gap-2 rounded-full px-3.5 py-2 ${dashed ? "border border-dashed" : "border"}`}
      hitSlop={4}
      style={({ pressed }) => ({
        backgroundColor: active
          ? colorWithAlpha(theme.accent, theme.isDark ? 0.18 : 0.14)
          : dashed
            ? "transparent"
            : theme.surface,
        borderColor: active ? theme.accent : dashed ? theme.border : colorWithAlpha(theme.border, 0.5),
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      {colorDot ? <View className="size-3 rounded-full" style={{ backgroundColor: colorDot }} /> : null}
      {icon ? <FilledIcon name={icon} size={17} tone={active || dashed ? "accent" : "muted"} /> : null}
      <Text
        className={`font-manrope-semibold text-xs ${active || dashed ? "text-accent" : "text-foreground"}`}
        maxFontSizeMultiplier={1.25}
        numberOfLines={1}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Balanced 5 × 2 color swatch grid for phone screens of all widths. */
function ShiftColorGrid({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const { t } = useTranslation();
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const swatchSize = size === "small" ? 34 : 38;
  const rows = [SHIFT_COLORS.slice(0, 5), SHIFT_COLORS.slice(5, 10)];

  return (
    <View className="gap-2.5 pt-1">
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row items-center justify-between">
          {row.map((color) => {
            const selected = color.toLowerCase() === value.toLowerCase();
            return (
              <Pressable
                key={color}
                accessibilityLabel={t("common.color", { color })}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                className="min-h-11 flex-1 items-center justify-center"
                onPress={() => {
                  Keyboard.dismiss();
                  onChange(color);
                }}
              >
                <View
                  className="items-center justify-center rounded-full"
                  style={{
                    width: swatchSize,
                    height: swatchSize,
                    backgroundColor: color,
                    borderWidth: selected ? 2.5 : 0,
                    borderColor: theme.foreground,
                  }}
                >
                  {selected ? <FilledIcon color="#1d2a22" name="check" size={18} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * Progressive optional extras for a shift:
 * - Zero clutter by default: shows clear one-tap chips (+ Tips, + Bonus,
 *   Rate · ₪45/h, + Name & color, + Note).
 * - Tapping a chip opens its card immediately (and focuses text/number inputs).
 * - Existing shifts automatically open any field that has saved custom data.
 */
export function ShiftExtrasSection({
  job,
  isExisting,
  tips,
  customBonus,
  customHourlyRate,
  label,
  color,
  note,
  showFixedShiftPromo,
  onTipsChange,
  onCustomBonusChange,
  onCustomHourlyRateChange,
  onLabelChange,
  onColorChange,
  onNoteChange,
  onCreateFixedShift,
}: {
  job: Job;
  isExisting: boolean;
  tips: string;
  customBonus: string | null;
  customHourlyRate: string | null;
  label: string;
  color: string;
  note: string;
  showFixedShiftPromo: boolean;
  onTipsChange: (value: string) => void;
  onCustomBonusChange: (value: string | null) => void;
  onCustomHourlyRateChange: (value: string | null) => void;
  onLabelChange: (value: string) => void;
  onColorChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onCreateFixedShift: () => void;
}) {
  const { t } = useTranslation();
  const { direction } = useAppLocalization();
  const { size } = useScreenSize();
  const isHourly = job.payType === "hourly";
  const currency = job.currencyCode;
  const symbol = <Text className="font-sans text-base text-muted">{currencySymbol(currency)}</Text>;

  const hasInitialTips = tips.trim() !== "" && Number(tips.replace(",", ".")) > 0;
  const hasCustomColor = color.toLowerCase() !== job.color.toLowerCase();

  const [tipsOpen, setTipsOpen] = useState(hasInitialTips);
  const [bonusOpen, setBonusOpen] = useState(isExisting && customBonus !== null);
  const [rateOpen, setRateOpen] = useState(isExisting && isHourly && customHourlyRate !== null);
  const [identityOpen, setIdentityOpen] = useState(isExisting && (label.trim() !== "" || hasCustomColor));
  const [noteOpen, setNoteOpen] = useState(note.trim() !== "");
  const [focusTarget, setFocusTarget] = useState<FocusTarget>(null);

  const showChipsBar =
    !tipsOpen || !bonusOpen || (isHourly && !rateOpen) || !identityOpen || !noteOpen || showFixedShiftPromo;

  const enterAnimation = FadeInDown.duration(180).reduceMotion(ReduceMotion.System);
  const cardPadding = bySize(size, { small: 14, medium: 16, large: 18 });

  const effectiveRateMinor =
    customHourlyRate !== null && customHourlyRate.trim() !== ""
      ? (inputToMinor(customHourlyRate) ?? job.hourlyRate)
      : job.hourlyRate;
  const effectiveBonusMinor =
    customBonus !== null ? (inputToMinor(customBonus) ?? 0) : job.defaultShiftBonus;

  return (
    <View className="gap-3.5" style={{ direction }}>
      {showChipsBar ? (
        <View className="gap-2.5">
          <View className="flex-row flex-wrap items-baseline justify-between gap-1 px-1">
            <Text className="font-manrope-bold text-sm text-foreground" maxFontSizeMultiplier={1.25}>
              {t("shift.extrasTitle")}
            </Text>
            <Text className="font-sans text-xs text-muted" maxFontSizeMultiplier={1.25}>
              {t("shift.extrasHint")}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {!tipsOpen ? (
              <ExtraChip
                icon="tips"
                label={`+ ${t("shift.addTips")}`}
                onPress={() => {
                  setFocusTarget("tips");
                  setTipsOpen(true);
                }}
              />
            ) : null}

            {!bonusOpen ? (
              <ExtraChip
                active={customBonus !== null || job.defaultShiftBonus > 0}
                icon="gift"
                label={
                  Number.isFinite(effectiveBonusMinor) && effectiveBonusMinor > 0
                    ? t("shift.bonusActiveChip", { amount: formatMoney(effectiveBonusMinor, currency) })
                    : `+ ${t("shift.addBonus")}`
                }
                onPress={() => {
                  if (customBonus === null) {
                    onCustomBonusChange(job.defaultShiftBonus > 0 ? minorToInput(job.defaultShiftBonus) : "");
                  }
                  setFocusTarget("bonus");
                  setBonusOpen(true);
                }}
              />
            ) : null}

            {isHourly && !rateOpen ? (
              <ExtraChip
                active={customHourlyRate !== null}
                icon="payments"
                label={t("shift.rateChip", {
                  amount: formatMoney(Number.isFinite(effectiveRateMinor) ? effectiveRateMinor : job.hourlyRate, currency),
                })}
                onPress={() => {
                  if (customHourlyRate === null) {
                    onCustomHourlyRateChange(minorToInput(job.hourlyRate));
                  }
                  setFocusTarget("rate");
                  setRateOpen(true);
                }}
              />
            ) : null}

            {!identityOpen ? (
              <ExtraChip
                active={label.trim() !== "" || hasCustomColor}
                colorDot={color}
                icon={label.trim() !== "" ? undefined : "palette"}
                label={label.trim() !== "" ? label.trim() : `+ ${t("shift.addNameAndColor")}`}
                onPress={() => {
                  setFocusTarget(label.trim() === "" ? "label" : null);
                  setIdentityOpen(true);
                }}
              />
            ) : null}

            {!noteOpen ? (
              <ExtraChip
                icon="notes"
                label={`+ ${t("shift.addNote")}`}
                onPress={() => {
                  setFocusTarget("note");
                  setNoteOpen(true);
                }}
              />
            ) : null}

            {showFixedShiftPromo ? (
              <ExtraChip dashed icon="repeat" label={t("shift.newFixedShift")} onPress={onCreateFixedShift} />
            ) : null}
          </View>
        </View>
      ) : null}

      {tipsOpen ? (
        <Animated.View entering={enterAnimation}>
          <InputCard
            action={
              <CardAction
                label={t("shift.removeExtra")}
                onPress={() => {
                  onTipsChange("");
                  setFocusTarget(null);
                  setTipsOpen(false);
                }}
              />
            }
            autoFocus={focusTarget === "tips"}
            icon="tips"
            keyboardType="decimal-pad"
            label={t("shift.tips")}
            trailing={symbol}
            value={tips}
            onChangeText={onTipsChange}
          />
        </Animated.View>
      ) : null}

      {bonusOpen ? (
        <Animated.View entering={enterAnimation}>
          <InputCard
            action={
              <CardAction
                label={
                  job.defaultShiftBonus > 0
                    ? t("shift.useDefaultRate", { amount: formatMoney(job.defaultShiftBonus, currency) })
                    : t("shift.removeExtra")
                }
                onPress={() => {
                  onCustomBonusChange(null);
                  setFocusTarget(null);
                  setBonusOpen(false);
                }}
              />
            }
            autoFocus={focusTarget === "bonus"}
            icon="gift"
            keyboardType="decimal-pad"
            label={t("shift.thisShift", { label: t("shift.bonus") })}
            selectTextOnFocus
            trailing={symbol}
            value={customBonus ?? ""}
            onChangeText={(text) => onCustomBonusChange(text)}
          />
        </Animated.View>
      ) : null}

      {isHourly && rateOpen ? (
        <Animated.View entering={enterAnimation}>
          <InputCard
            action={
              <CardAction
                label={t("shift.useDefaultRate", { amount: formatMoney(job.hourlyRate, currency) })}
                onPress={() => {
                  onCustomHourlyRateChange(null);
                  setFocusTarget(null);
                  setRateOpen(false);
                }}
              />
            }
            autoFocus={focusTarget === "rate"}
            icon="payments"
            keyboardType="decimal-pad"
            label={t("shift.thisShift", { label: t("shift.baseHourlyRate") })}
            selectTextOnFocus
            trailing={symbol}
            value={customHourlyRate ?? minorToInput(job.hourlyRate)}
            onChangeText={(text) => onCustomHourlyRateChange(text)}
          />
        </Animated.View>
      ) : null}

      {identityOpen ? (
        <Animated.View className="gap-3 rounded-[28px] bg-surface" entering={enterAnimation} style={{ padding: cardPadding }}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2">
              <FilledIcon name="palette" size={18} tone="muted" />
              <Text className="font-manrope-semibold text-sm text-foreground" numberOfLines={1}>
                {t("shift.addNameAndColor")}
              </Text>
            </View>
            <CardAction
              label={t("shift.removeExtra")}
              onPress={() => {
                onLabelChange("");
                onColorChange(job.color);
                setFocusTarget(null);
                setIdentityOpen(false);
              }}
            />
          </View>
          <EditableInput
            autoFocus={focusTarget === "label"}
            label={t("shift.name")}
            placeholder={t("shift.namePlaceholder")}
            value={label}
            onChangeText={onLabelChange}
          />
          <ShiftColorGrid value={color} onChange={onColorChange} />
        </Animated.View>
      ) : null}

      {noteOpen ? (
        <Animated.View entering={enterAnimation}>
          <InputCard
            action={
              <CardAction
                label={t("shift.removeExtra")}
                onPress={() => {
                  onNoteChange("");
                  setFocusTarget(null);
                  setNoteOpen(false);
                }}
              />
            }
            autoFocus={focusTarget === "note"}
            icon="notes"
            label={t("shift.notes")}
            multiline
            placeholder={t("shift.notesPlaceholder")}
            value={note}
            onChangeText={onNoteChange}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}
