import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { useJobs } from "@/data/hooks/queries";
import type { Shift } from "@/domain/entities";
import { formatDuration, fromIso } from "@/domain/time/time";
import { useNow } from "@/features/shifts/hooks/use-now";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatTime } from "@/shared/lib/format";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { FilledIcon } from "@/shared/ui/filled-icon";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

/**
 * High-visibility live shift banner: shows the running HH:MM:SS timer (tap to
 * edit start time or notes) and a full-width thumb-friendly Clock-out button
 * that never truncates in English, Hebrew, or Russian on any phone size.
 */
export function ActiveShiftCard({ openShift, onToggle }: { openShift: Shift; onToggle: () => void }) {
  const { t } = useTranslation();
  const { direction } = useAppLocalization();
  const { size } = useScreenSize();
  const theme = useAppThemeColors();
  const now = useNow(1_000);
  const jobs = useJobs();
  const start = fromIso(openShift.startAt);
  const job = jobs.data?.find((item) => item.id === openShift.jobId);
  const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 1000));

  const mainFontSize = bySize(size, { small: 32, medium: 38, large: 44 });
  const secondsFontSize = bySize(size, { small: 18, medium: 22, large: 25 });
  const padding = bySize(size, { small: 14, medium: 18, large: 20 });

  return (
    <View
      className="gap-3.5 rounded-[28px]"
      style={{ backgroundColor: theme.accent, direction, padding }}
    >
      <Pressable
        accessibilityHint={t("home.tapToEditRunning")}
        accessibilityRole="button"
        className="gap-1.5"
        style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}
        onPress={() => router.push(`/shifts/${openShift.id}`)}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            <View
              className="flex-row items-center gap-1 rounded-full px-2.5 py-0.5"
              style={{ backgroundColor: colorWithAlpha(theme.accentForeground, 0.14) }}
            >
              <FilledIcon color={theme.accentForeground} name="timer" size={13} />
              <Text
                className="font-manrope-bold text-xs text-accent-foreground"
                maxFontSizeMultiplier={1.2}
              >
                {t("home.liveBadge")}
              </Text>
            </View>
            <Text
              className="min-w-0 flex-1 font-manrope-medium text-xs text-accent-foreground"
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              style={{ opacity: 0.85 }}
            >
              {job
                ? t("home.onShiftAtSince", { job: job.name, time: formatTime(start) })
                : t("home.onShiftSince", { time: formatTime(start) })}
            </Text>
          </View>
          <FilledIcon color={colorWithAlpha(theme.accentForeground, 0.7)} name="edit-note" size={20} />
        </View>

        <Text
          adjustsFontSizeToFit
          className="font-manrope-bold text-accent-foreground"
          maxFontSizeMultiplier={1.15}
          minimumFontScale={0.65}
          numberOfLines={1}
          style={{
            fontSize: mainFontSize,
            lineHeight: Math.round(mainFontSize * 1.15),
            fontVariant: ["tabular-nums"],
            writingDirection: "ltr",
          }}
        >
          {formatDuration(Math.floor(elapsedSeconds / 60))}
          <Text
            className="font-manrope-semibold text-accent-foreground"
            style={{
              fontSize: secondsFontSize,
              opacity: 0.78,
              fontVariant: ["tabular-nums"],
            }}
          >
            :{String(elapsedSeconds % 60).padStart(2, "0")}
          </Text>
        </Text>

        <Text
          className="font-sans text-xs text-accent-foreground"
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={{ opacity: 0.74 }}
        >
          {t("home.tapToEditRunning")}
        </Text>
      </Pressable>

      <Pressable
        accessibilityLabel={t("home.clockOut")}
        accessibilityRole="button"
        className="min-h-12 flex-row items-center justify-center gap-2 rounded-full px-5"
        style={({ pressed }) => ({
          backgroundColor: theme.accentForeground,
          opacity: pressed ? 0.82 : 1,
        })}
        onPress={onToggle}
      >
        <FilledIcon color={theme.accent} name="stop" size={22} weight={600} />
        <Text
          adjustsFontSizeToFit
          className="font-manrope-bold text-sm"
          maxFontSizeMultiplier={1.25}
          minimumFontScale={0.8}
          numberOfLines={1}
          style={{ color: theme.accent }}
        >
          {t("home.clockOut")}
        </Text>
      </Pressable>
    </View>
  );
}
