import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";

import { useAppLocalization } from "@/localization/localization-provider";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon } from "@/shared/ui/filled-icon";

/**
 * Optional fields, folded away so the page shows only what most shifts need.
 * The row uses the Plutus settings-row look (pastel icon tile, title, hint).
 */
export function MoreOptionsSection({ initiallyOpen, children }: { initiallyOpen: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  const { isRTL } = useAppLocalization();
  const theme = useAppThemeColors();
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <View className="gap-4">
      <Pressable
        accessibilityHint={t("shift.moreOptionsHint")}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="min-h-16 flex-row items-center gap-3 rounded-[28px] bg-surface px-4 py-3"
        style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
        onPress={() => {
          Keyboard.dismiss();
          setOpen((value) => !value);
        }}
      >
        <View className="size-10 items-center justify-center rounded-2xl" style={{ backgroundColor: colorWithAlpha(theme.accent, 0.16) }}>
          <FilledIcon name="tune" size={22} tone="accent" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-manrope-semibold text-base text-foreground">{t("shift.moreOptions")}</Text>
          <Text className="font-sans text-xs text-muted" numberOfLines={2}>
            {t("shift.moreOptionsHint")}
          </Text>
        </View>
        <View style={{ transform: [{ rotate: open ? (isRTL ? "-90deg" : "90deg") : "0deg" }] }}>
          <FilledIcon name="chevron-right" size={24} tone="muted" />
        </View>
      </Pressable>
      {open ? (
        <Animated.View className="gap-5" entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}
