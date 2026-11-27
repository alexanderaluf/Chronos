import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, View } from "react-native";

import type { ShiftTemplate } from "@/domain/entities";
import { formatMinuteOfDay } from "@/domain/time/time";
import { useAppLocalization } from "@/localization/localization-provider";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon } from "@/shared/ui/filled-icon";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

/** Rows shown before "Show all". */
const VISIBLE_ROWS = 2;

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) rows.push(items.slice(index, index + size));
  return rows;
}

/** One fixed shift: name and hours. Same width as every other tile. */
function FixedShiftTile({ template, selected, onPress }: { template: ShiftTemplate; selected: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const { isRTL } = useAppLocalization();
  const theme = useAppThemeColors();
  const hours =
    template.startMinute !== null && template.endMinute !== null
      ? `${formatMinuteOfDay(template.startMinute)}–${formatMinuteOfDay(template.endMinute)}`
      : t("templates.variableHours");

  return (
    <Pressable
      accessibilityLabel={`${template.name}, ${hours}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className="min-h-14 min-w-0 flex-1 flex-row items-stretch overflow-hidden rounded-2xl border"
      style={({ pressed }) => ({
        backgroundColor: selected ? colorWithAlpha(theme.accent, 0.14) : theme.background,
        borderColor: selected ? theme.accent : "transparent",
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      <View className="min-w-0 flex-1 justify-center gap-0.5 px-3 py-2">
        <View className="flex-row items-center gap-1">
          <Text
            className={`min-w-0 flex-1 font-manrope-semibold text-sm ${selected ? "text-accent" : "text-foreground"}`}
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
          >
            {template.name}
          </Text>
          {selected ? <FilledIcon name="check" size={16} tone="accent" /> : null}
        </View>
        <Text
          className="font-sans text-xs text-muted"
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={{ fontVariant: ["tabular-nums"], writingDirection: "ltr", textAlign: isRTL ? "right" : "left" }}
        >
          {hours}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * "Start from a fixed shift": the job's presets as an even grid of tiles in
 * one compact card (2 columns, 3 on large phones). Every row spans the full
 * width; long lists fold after two rows. Tapping a tile fills in the shift;
 * tapping it again clears the choice.
 */
export function FixedShiftPicker({
  templates,
  selectedId,
  onSelect,
  onAdd,
}: {
  templates: ShiftTemplate[];
  selectedId: string;
  onSelect: (template: ShiftTemplate | undefined) => void;
  onAdd: () => void;
}) {
  const { t } = useTranslation();
  const theme = useAppThemeColors();
  const { size } = useScreenSize();
  const [showAll, setShowAll] = useState(false);
  const columns = bySize(size, { small: 2, medium: 2, large: 3 });
  const limit = columns * VISIBLE_ROWS;
  // Keep the chosen preset visible even when the list is folded.
  const selectedIndex = templates.findIndex((template) => template.id === selectedId);
  const folded = !showAll && templates.length > limit;
  const visible = folded
    ? selectedIndex >= limit
      ? [...templates.slice(0, limit - 1), templates[selectedIndex]]
      : templates.slice(0, limit)
    : templates;

  return (
    <View className="gap-3 rounded-[28px] bg-surface p-3">
      <View className="flex-row items-center gap-3 ps-1">
        <View className="size-9 items-center justify-center rounded-xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
          <FilledIcon name="repeat" size={20} tone="accent" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-manrope-semibold text-base text-foreground" numberOfLines={1}>
            {t("shift.quickFill")}
          </Text>
          <Text className="font-sans text-xs text-muted" numberOfLines={2}>
            {t("shift.quickFillHint")}
          </Text>
        </View>
        <Pressable
          accessibilityLabel={t("shift.newFixedShift")}
          accessibilityRole="button"
          className="min-h-9 flex-row items-center gap-1 rounded-full px-3"
          hitSlop={6}
          style={({ pressed }) => ({ backgroundColor: colorWithAlpha(theme.accent, 0.14), opacity: pressed ? 0.68 : 1 })}
          onPress={() => {
            Keyboard.dismiss();
            onAdd();
          }}
        >
          <FilledIcon name="add" size={16} tone="accent" weight={600} />
          <Text className="font-manrope-semibold text-xs text-accent">{t("common.add")}</Text>
        </Pressable>
      </View>

      <View className="gap-2">
        {chunk(visible, columns).map((row, rowIndex) => (
          <View key={rowIndex} className="flex-row gap-2">
            {row.map((template) => (
              <FixedShiftTile
                key={template.id}
                selected={template.id === selectedId}
                template={template}
                onPress={() => onSelect(template.id === selectedId ? undefined : template)}
              />
            ))}
            {/* Empty cells keep the last row's tiles the same width as the rest. */}
            {Array.from({ length: columns - row.length }, (_, index) => (
              <View key={`empty-${index}`} className="flex-1" />
            ))}
          </View>
        ))}
      </View>

      {templates.length > limit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showAll }}
          className="min-h-9 flex-row items-center justify-center gap-1"
          hitSlop={4}
          style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
          onPress={() => setShowAll((value) => !value)}
        >
          <Text className="font-manrope-semibold text-sm text-accent">
            {showAll ? t("shift.showFewerFixed") : t("shift.showAllFixed", { count: templates.length })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
