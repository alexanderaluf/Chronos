import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePeriodReport } from "@/data/hooks/queries";
import { parsePeriodKey, toLocalDateKey } from "@/domain/time/time";
import { useClockInOut } from "@/features/shifts/hooks/use-clock-in-out";
import { usePeriodNavigation } from "@/features/shifts/hooks/use-period-key";
import { useAppLocalization } from "@/localization/localization-provider";
import { formatDate, formatMonthLabel } from "@/shared/lib/format";
import { BOTTOM_NAVIGATION_CLEARANCE } from "@/shared/navigation/bottom-navigation";
import { colorWithAlpha, useAppThemeColors } from "@/shared/theme/app-theme";
import { Text, TextAlignmentProvider } from "@/shared/ui/app-text";
import { AppSpinner } from "@/shared/ui/controls/app-spinner";
import { FilledIcon } from "@/shared/ui/filled-icon";
import { HolidayPayNotice } from "@/shared/ui/holiday-pay-notice";
import { PeriodSwitcher } from "@/shared/ui/period-switcher";
import { useScreenSize } from "@/shared/ui/use-screen-size";

import { ActiveShiftCard } from "./components/active-shift-card";
import { HomeShiftRow } from "./components/home-shift-row";
import { NextPlannedShiftCard } from "./components/next-planned-shift-card";

/**
 * Home: clean, shifts-focused mobile ledger (salary breakdown lives on Stats).
 * Shows the live running shift (if clocked in), period switcher, next planned
 * shift (if scheduled), and minimalist shift cards newest-first.
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const { language, direction } = useAppLocalization();
  const insets = useSafeAreaInsets();
  const { size } = useScreenSize();
  const isCompact = size === "small";
  const theme = useAppThemeColors();
  const navigation = usePeriodNavigation();
  const clock = useClockInOut();
  const report = usePeriodReport(navigation.periodKey);
  const selected = parsePeriodKey(navigation.periodKey);
  const summary = report.data?.period.key === navigation.periodKey ? report.data : undefined;
  // The report sorts oldest first; Home shows newest first.
  const shifts = [...(summary?.shifts ?? [])].reverse();
  const periodLabel =
    summary && summary.period.start.getDate() !== 1
      ? `${formatDate(summary.period.start)} – ${formatDate(new Date(summary.period.end.getTime() - 1))}`
      : formatMonthLabel(new Date(selected.year, selected.month - 1, 1), language);

  function openNewShiftForDisplayedPeriod() {
    if (navigation.isCurrent || !summary) {
      router.push("/shifts/new");
      return;
    }
    router.push({ pathname: "/shifts/new", params: { date: toLocalDateKey(summary.period.start) } });
  }

  return (
    <TextAlignmentProvider>
      <View className="flex-1 bg-background" style={{ direction }}>
        <FlatList
          key={navigation.periodKey}
          className="flex-1"
          contentContainerStyle={{
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + BOTTOM_NAVIGATION_CLEARANCE,
          }}
          contentInsetAdjustmentBehavior="never"
          data={shifts}
          extraData={language}
          ItemSeparatorComponent={() => <View className="h-2" />}
          keyExtractor={(item) => item.shift.id}
          ListEmptyComponent={
            <View className={`${isCompact ? "px-4" : "px-5"} pt-2`}>
              {!summary && !report.error ? (
                <View className="min-h-48 items-center justify-center gap-3 rounded-[24px] bg-surface p-6">
                  <AppSpinner />
                  <Text className="text-center text-sm text-muted">{t("common.loading")}</Text>
                </View>
              ) : report.error ? (
                <View className="items-center gap-3 rounded-[24px] bg-surface p-6">
                  <View className="size-12 items-center justify-center rounded-full bg-danger/15">
                    <FilledIcon name="info" size={24} tone="danger" />
                  </View>
                  <Text className="text-center font-manrope-semibold text-base text-foreground">
                    {t("home.shiftListError")}
                  </Text>
                </View>
              ) : (
                <View className="items-center gap-4 rounded-[24px] bg-surface px-6 py-8">
                  <View
                    className="size-14 items-center justify-center rounded-full"
                    style={{ backgroundColor: colorWithAlpha(theme.accent, 0.14) }}
                  >
                    <FilledIcon name="edit-calendar" size={26} tone="accent" />
                  </View>
                  <View className="items-center gap-1">
                    <Text className="text-center font-manrope-bold text-base text-foreground">
                      {t("home.shiftListEmpty")}
                    </Text>
                    <Text className="text-center font-sans text-xs leading-5 text-muted">
                      {t("home.shiftListHint")}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    className="min-h-11 flex-row items-center justify-center gap-1.5 rounded-full bg-accent px-5"
                    style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}
                    onPress={openNewShiftForDisplayedPeriod}
                  >
                    <FilledIcon name="add" size={18} tone="accent-foreground" weight={600} />
                    <Text className="font-manrope-bold text-sm text-accent-foreground">
                      {t("shift.addShift")}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          }
          ListHeaderComponent={
            <View className={`${isCompact ? "gap-3 px-4 pb-3" : "gap-3.5 px-5 pb-3.5"}`}>
              {clock.openShift ? (
                <ActiveShiftCard openShift={clock.openShift} onToggle={() => void clock.toggle()} />
              ) : null}

              <View className="gap-2">
                <PeriodSwitcher
                  label={periodLabel}
                  onNext={navigation.next}
                  onPrevious={navigation.previous}
                  onReset={navigation.reset}
                />
                {!navigation.isCurrent ? (
                  <Pressable
                    accessibilityRole="button"
                    className="min-h-9 flex-row items-center gap-1.5 self-center rounded-full px-3.5 py-1.5"
                    hitSlop={6}
                    style={({ pressed }) => ({
                      backgroundColor: colorWithAlpha(theme.accent, theme.isDark ? 0.18 : 0.14),
                      opacity: pressed ? 0.68 : 1,
                    })}
                    onPress={navigation.reset}
                  >
                    <FilledIcon name="calendar" size={14} tone="accent" />
                    <Text className="font-manrope-semibold text-xs text-accent" maxFontSizeMultiplier={1.2}>
                      {t("home.backToCurrent")}
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <HolidayPayNotice status={summary?.holidayStatus} />

              {navigation.isCurrent ? <NextPlannedShiftCard /> : null}
            </View>
          }
          renderItem={({ item }) => <HomeShiftRow item={item} />}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </TextAlignmentProvider>
  );
}
