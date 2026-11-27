import type { ReactNode } from "react";
import { Keyboard, Pressable, View } from "react-native";

import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";

import { Text } from "../app-text";
import { FilledIcon, type FilledIconName } from "../filled-icon";

/**
 * A rounded one-tap choice (Plutus style): quick values such as break length,
 * "Today", or a fixed shift. Place several in a `ChipGroup`; they wrap onto
 * more lines on narrow phones. At least 44pt tall for comfortable tapping.
 */
export function ChoiceChip({
  label,
  detail,
  selected = false,
  color,
  icon,
  tone = "default",
  onPress,
}: {
  label: string;
  /** Second, muted part, e.g. "08:00 – 16:00". */
  detail?: string;
  selected?: boolean;
  /** A color dot before the label. */
  color?: string;
  icon?: FilledIconName;
  /** "add" = dashed outline in accent, for "New …" chips. */
  tone?: "default" | "add";
  onPress: () => void;
}) {
  const theme = useAppThemeColors();
  const isAdd = tone === "add";
  return (
    <Pressable
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityRole={isAdd ? "button" : "radio"}
      accessibilityState={isAdd ? undefined : { checked: selected }}
      className={`min-h-11 flex-row items-center gap-2 rounded-full px-4 py-2 ${isAdd ? "border border-dashed" : "border"}`}
      hitSlop={4}
      style={({ pressed }) => ({
        backgroundColor: selected ? colorWithAlpha(theme.accent, 0.16) : isAdd ? "transparent" : theme.surface,
        borderColor: selected ? theme.accent : isAdd ? theme.border : "transparent",
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    >
      {color ? <View className="size-2.5 rounded-full" style={{ backgroundColor: color }} /> : null}
      {icon ? <FilledIcon name={icon} size={18} tone={selected || isAdd ? "accent" : "muted"} /> : null}
      <Text
        className={`font-manrope-semibold text-sm ${selected || isAdd ? "text-accent" : "text-foreground"}`}
        maxFontSizeMultiplier={1.4}
        numberOfLines={1}
      >
        {label}
      </Text>
      {detail ? (
        <Text
          className="font-sans text-xs text-muted"
          maxFontSizeMultiplier={1.4}
          numberOfLines={1}
          style={{ fontVariant: ["tabular-nums"], writingDirection: "ltr" }}
        >
          {detail}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Chips in rows that wrap to the screen width. */
export function ChipGroup({ children }: { children: ReactNode }) {
  return <View className="flex-row flex-wrap gap-2">{children}</View>;
}
