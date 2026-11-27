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

const VISIBLE_ROWS = 2;

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) rows.push(items.slice(index, index + size));
  return rows;
}

/** One fixed shift preset: color dot, name, and clock hours. */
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
      className="min-h-14 min-w-0 flex-1 flex-row items-center rounded-2xl border px-3 py-2"
      style={({ pressed }) => ({
        backgroundColor: selected ? colorWithAlpha(theme.accent, theme.isDark ? 0.18 : 0.14) : theme.background,
        borderColor: selected ? theme.accent : "transparent",
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      <View className="min-w-0 flex-1 justify-center gap-0.5">
        <View className="flex-row items-center gap-2">
          <View className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: template.color }} />
          <Text
            className={`min-w-0 flex-1 font-manrope-semibold text-sm ${selected ? "text-accent" : "text-foreground"}`}
            maxFontSizeMultiplier={1.25}
            numberOfLines={1}
          >
            {template.name}
          </Text>
          {selected ? <FilledIcon name="check" size={16} tone="accent" /> : null}
        </View>
        <Text
          className="ps-[18px] font-sans text-xs text-muted"
          maxFontSizeMultiplier={1.25}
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
 * Compact one-tap preset bar for jobs with fixed shifts.
 * Adapts column count to screen size and item count (1 column when single,
 * 2 columns on small/medium phones, up to 3 on large phones).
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

  const columns =
    templates.length === 1
      ? 1
      : bySize(size, {
          small: 2,
          medium: 2,
          large: templates.length >= 3 ? 3 : 2,
        });
  const limit = columns * VISIBLE_ROWS;
  const selectedIndex = templates.findIndex((template) => template.id === selectedId);
  const folded = !showAll && templates.length > limit;
  const visible = folded
    ? selectedIndex >= limit
      ? [...templates.slice(0, limit - 1), templates[selectedIndex]]
      : templates.slice(0, limit)
    : templates;

  const padding = bySize(size, { small: 12, medium: 14, large: 16 });

  return (
    <View className="gap-2.5 rounded-[28px] bg-surface" style={{ padding }}>
      <View className="flex-row items-center gap-2.5 ps-1">
        <View className="size-8 items-center justify-center rounded-xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
          <FilledIcon name="repeat" size={18} tone="accent" />
        </View>
        <Text className="min-w-0 flex-1 font-manrope-bold text-sm text-foreground" maxFontSizeMultiplier={1.25} numberOfLines={1}>
          {t("shift.quickFill")}
        </Text>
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
          <FilledIcon name="add" size={15} tone="accent" weight={600} />
          <Text className="font-manrope-semibold text-xs text-accent" maxFontSizeMultiplier={1.25}>
            {t("common.add")}
          </Text>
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
          className="min-h-10 flex-row items-center justify-center gap-1"
          hitSlop={4}
          style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
          onPress={() => setShowAll((value) => !value)}
        >
          <Text className="font-manrope-semibold text-xs text-accent">
            {showAll ? t("shift.showFewerFixed") : t("shift.showAllFixed", { count: templates.length })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
