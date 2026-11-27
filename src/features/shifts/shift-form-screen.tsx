import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, View } from "react-native";

import { ensureHolidayDataForRange } from "@/data/holidays/holiday-service";
import { useActiveJob, useJob, useSettings, useShift, useShiftTemplate, useShiftTemplates } from "@/data/hooks/queries";
import { useHolidayPremiums } from "@/data/hooks/use-holiday-premiums";
import { createShift, deleteShift, updateShift } from "@/data/repositories/shifts-repository";
import type { AppSettings, Job, Shift, ShiftTemplate } from "@/domain/entities";
import { calculatePayForShift } from "@/domain/pay/period-summary";
import { normalizeSalaryAgreement } from "@/domain/pay/salary-agreement";
import {
  fromIso,
  fromLocalDateKey,
  minuteOfDay,
  shiftRangeFromClockTimes,
  startOfLocalDay,
  type LocalDateKey,
} from "@/domain/time/time";
import { i18n } from "@/localization/i18n";
import { formatHours, formatMoney, getDeviceTimeZone } from "@/shared/lib/format";
import { useAppThemeColors } from "@/shared/theme/app-theme";
import { Text } from "@/shared/ui/app-text";
import { ToggleCard } from "@/shared/ui/form/cards";
import { FormScreen } from "@/shared/ui/form/form-screen";
import { inputToMinor, inputToWholeNumber, minorToInput, required } from "@/shared/ui/form/input-format";
import { HolidayPayNotice } from "@/shared/ui/holiday-pay-notice";
import { AppAlert } from "@/shared/ui/overlay/app-alert";
import { ProfileAvatar } from "@/shared/ui/profile-avatar";
import { LoadingScreen, QueryGate } from "@/shared/ui/query-gate";
import { bySize, useScreenSize } from "@/shared/ui/use-screen-size";

import { BreakPicker } from "./components/break-picker";
import { FixedShiftPicker } from "./components/fixed-shift-picker";
import { ShiftEarningsCard } from "./components/shift-earnings-card";
import { ShiftExtrasSection } from "./components/shift-extras-section";
import { ShiftPayBreakdown } from "./components/shift-pay-breakdown";
import { ShiftTimeCard } from "./components/shift-time-card";

type FormValues = {
  day: Date;
  startMinute: number;
  endMinute: number;
  isRunning: boolean;
  breakMinutes: string;
  /** null = use the global hourly rate from Salary settings. */
  customHourlyRate: string | null;
  /** null = use the global bonus per shift from Salary settings. */
  customBonus: string | null;
  tips: string;
  color: string;
  label: string;
  note: string;
  templateId: string;
};

function roundMinute(minute: number, step: number) {
  return step > 1 ? (Math.round(minute / step) * step) % 1440 : minute;
}

/** Compact job badge in the screen header so the user always sees which job they are logging for. */
function JobHeaderBadge({ job, interactive }: { job: Job; interactive: boolean }) {
  const { t } = useTranslation();
  const theme = useAppThemeColors();
  const { size } = useScreenSize();
  const maxWidth = bySize(size, { small: 112, medium: 148, large: 176 });

  const content = (
    <>
      <ProfileAvatar color={job.color} name={job.name} size={22} />
      <Text
        className="shrink font-manrope-semibold text-xs text-foreground"
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={{ maxWidth }}
      >
        {job.name}
      </Text>
    </>
  );

  if (!interactive) {
    return (
      <View
        className="min-h-9 flex-row items-center gap-2 rounded-full border ps-1.5 pe-3"
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityHint={t("profiles.open")}
      accessibilityLabel={`${job.name}, ${t("profiles.open")}`}
      accessibilityRole="button"
      className="min-h-9 flex-row items-center gap-2 rounded-full border ps-1.5 pe-3"
      hitSlop={6}
      style={({ pressed }) => ({
        backgroundColor: theme.surface,
        borderColor: theme.border,
        opacity: pressed ? 0.68 : 1,
      })}
      onPress={() => {
        Keyboard.dismiss();
        router.push("/profile");
      }}
    >
      {content}
    </Pressable>
  );
}

/** The editable form. `existing` = edit mode; otherwise a new shift. */
function ShiftForm({
  initial,
  job,
  settings,
  existing,
}: {
  initial: FormValues;
  job: Job;
  settings: AppSettings;
  existing?: Shift;
}) {
  const { t } = useTranslation();
  const database = useSQLiteContext();
  const templates = useShiftTemplates();
  const [values, setValues] = useState(initial);
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const isHourly = job.payType === "hourly";
  const step = settings.roundingMinutes;
  const effectiveStart = roundMinute(values.startMinute, step);
  const effectiveEnd = roundMinute(values.endMinute, step);
  const agreement = normalizeSalaryAgreement(existing ? existing.salaryAgreement : job.payRules.salaryAgreement);
  const previewRange = shiftRangeFromClockTimes(values.day, effectiveStart, effectiveEnd);
  // A saved shift keeps the holiday settings it was recorded with; a new one uses the current ones.
  const holidayPay = existing?.holidayPay ?? settings.holidayPay;
  const holidays = useHolidayPremiums(previewRange.start.toISOString(), previewRange.end.toISOString(), holidayPay);

  function buildInput() {
    const range = shiftRangeFromClockTimes(values.day, effectiveStart, effectiveEnd);
    return {
      jobId: existing?.jobId ?? job.id,
      startAt: range.start,
      endAt: values.isRunning ? null : range.end,
      breakMinutes: required(inputToWholeNumber(values.breakMinutes), i18n.t("shift.fields.break")),
      hourlyRate:
        values.customHourlyRate === null
          ? job.hourlyRate
          : required(inputToMinor(values.customHourlyRate), i18n.t("shift.fields.hourlyRate")),
      bonus:
        values.customBonus === null
          ? job.defaultShiftBonus
          : required(inputToMinor(values.customBonus), i18n.t("shift.fields.bonus")),
      tips: required(inputToMinor(values.tips), i18n.t("shift.fields.tips")),
      // New records use exact automatic holiday intervals; keep legacy saved overrides intact.
      isHoliday: existing?.isHoliday ?? false,
      color: values.color,
      label: values.label,
      note: values.note,
    };
  }

  // Live estimate of what this shift pays (null while running or while a field is invalid).
  let estimate: ReturnType<typeof calculatePayForShift> = null;
  try {
    const input = buildInput();
    if (input.endAt) {
      const now = new Date().toISOString();
      estimate = calculatePayForShift(
        {
          id: "draft",
          salaryAgreement: existing ? existing.salaryAgreement : job.payRules.salaryAgreement,
          unpaidBreaks: existing ? existing.unpaidBreaks : job.payRules.unpaidBreaks,
          holidayPay,
          jobId: input.jobId,
          startAt: input.startAt.toISOString(),
          endAt: input.endAt.toISOString(),
          timeZone: getDeviceTimeZone(),
          breakMinutes: input.breakMinutes,
          hourlyRate: input.hourlyRate,
          isHoliday: input.isHoliday,
          bonus: input.bonus,
          tips: input.tips,
          note: null,
          color: null,
          label: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
        job,
        holidays.data?.intervals,
      );
    }
  } catch {
    estimate = null;
  }

  async function save() {
    const input = buildInput();
    const holidayLookup = await ensureHolidayDataForRange(database, input.startAt, input.endAt ?? previewRange.end, holidayPay);
    if (existing) {
      await updateShift(database, existing.id, input);
      return;
    }
    const saved = await createShift(database, { ...input, timeZone: getDeviceTimeZone() });
    const pay = calculatePayForShift(saved, job, holidayLookup.intervals);
    if (settings.showShiftSummaryAfterSave && pay) {
      AppAlert.alert(
        t("shift.savedTitle"),
        [
          t("shift.savedWorked", { hours: formatHours(pay.workedMinutes) }),
          pay.overtimeMinutes > 0 ? t("shift.savedOvertime", { hours: formatHours(pay.overtimeMinutes) }) : null,
          pay.holidayMinutes > 0 ? t("holidayPay.saved", { hours: formatHours(pay.holidayMinutes) }) : null,
          holidayLookup.status !== "ready" && holidayLookup.status !== "disabled" ? t(`holidayPay.status.${holidayLookup.status}`) : null,
          pay.isNightShift ? t("shift.savedNight") : null,
          pay.isRestDay ? t("shift.savedRestDay") : null,
          t("shift.savedPay", { amount: formatMoney(pay.total, job.currencyCode) }),
        ]
          .filter(Boolean)
          .join("\n"),
      );
    }
  }

  const jobTemplates = (templates.data ?? []).filter((template) => template.jobId === job.id);

  function applyTemplate(template: ShiftTemplate | undefined) {
    if (!template) {
      setValues((current) => {
        const previous = jobTemplates.find((item) => item.id === current.templateId);
        return {
          ...current,
          templateId: "",
          label: previous && current.label === previous.name ? "" : current.label,
          color: previous && current.color === previous.color ? job.color : current.color,
          customHourlyRate: previous && previous.hourlyRate !== null ? null : current.customHourlyRate,
          customBonus: previous && previous.bonus > 0 ? null : current.customBonus,
        };
      });
      return;
    }
    setValues((current) => ({
      ...current,
      templateId: template.id,
      startMinute: template.startMinute ?? current.startMinute,
      endMinute: template.endMinute ?? current.endMinute,
      breakMinutes: String(template.breakMinutes),
      customHourlyRate: template.hourlyRate !== null ? minorToInput(template.hourlyRate) : null,
      customBonus: template.bonus > 0 ? minorToInput(template.bonus) : null,
      color: template.color,
      label: template.name,
    }));
  }

  function confirmDelete() {
    if (!existing) return;
    AppAlert.alert(t("shift.deleteTitle"), t("shift.deleteMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          await deleteShift(database, existing.id);
          router.back();
        },
      },
    ]);
  }

  const totalMinutes = Math.max(0, Math.round((previewRange.end.getTime() - previewRange.start.getTime()) / 60_000));
  const usesUnpaidBreaks = existing?.unpaidBreaks ?? job.payRules.unpaidBreaks;
  const parsedBreak = inputToWholeNumber(values.breakMinutes) ?? 0;
  const unpaidBreakMinutes = usesUnpaidBreaks ? parsedBreak : 0;

  return (
    <FormScreen
      headerRight={<JobHeaderBadge interactive={!existing} job={job} />}
      saveLabel={existing ? t("common.saveChanges") : t("shift.addShift")}
      secondaryAction={existing ? { icon: "delete", label: t("shift.deleteShift"), onPress: confirmDelete, tone: "danger" } : undefined}
      title={existing ? t("shift.editTitle") : t("shift.newTitle")}
      onSave={save}
    >
      {/* 1. One-tap preset fill (only when the job has fixed shifts). */}
      {jobTemplates.length > 0 ? (
        <FixedShiftPicker
          selectedId={values.templateId}
          templates={jobTemplates}
          onAdd={() => router.push("/settings/templates/new")}
          onSelect={applyTemplate}
        />
      ) : null}

      {/* 2. When: date, start & end clock wells, and live paid duration. */}
      <ShiftTimeCard
        day={values.day}
        endMinute={effectiveEnd}
        isRunning={values.isRunning}
        startMinute={effectiveStart}
        totalMinutes={totalMinutes}
        unpaidBreakMinutes={unpaidBreakMinutes}
        onDayChange={(day) => set("day", day)}
        onEndChange={(minute) => set("endMinute", roundMinute(minute, step))}
        onStartChange={(minute) => set("startMinute", roundMinute(minute, step))}
      />
      {existing && !existing.endAt ? (
        <ToggleCard
          description={t("shift.stillOnShiftHint")}
          icon="timer"
          label={t("shift.stillOnShift")}
          value={values.isRunning}
          onValueChange={(value) => set("isRunning", value)}
        />
      ) : null}

      {/* 3. Break length in one tap. */}
      <BreakPicker isUnpaid={usesUnpaidBreaks} value={values.breakMinutes} onChange={(text) => set("breakMinutes", text)} />

      {/* 4. Optional extras — zero clutter until tapped. */}
      <ShiftExtrasSection
        color={values.color}
        customBonus={values.customBonus}
        customHourlyRate={values.customHourlyRate}
        isExisting={Boolean(existing)}
        job={job}
        label={values.label}
        note={values.note}
        showFixedShiftPromo={!existing && jobTemplates.length === 0}
        tips={values.tips}
        onColorChange={(color) => set("color", color)}
        onCreateFixedShift={() => router.push("/settings/templates/new")}
        onCustomBonusChange={(value) => set("customBonus", value)}
        onCustomHourlyRateChange={(value) => set("customHourlyRate", value)}
        onLabelChange={(text) => set("label", text)}
        onNoteChange={(text) => set("note", text)}
        onTipsChange={(text) => set("tips", text)}
      />

      {/* 5. Live pay preview right above Save. */}
      <ShiftEarningsCard
        currency={job.currencyCode}
        details={
          <>
            {estimate ? (
              <ShiftPayBreakdown
                agreement={agreement}
                currency={job.currencyCode}
                hasUnpaidBreak={usesUnpaidBreaks && parsedBreak > 0}
                isHourly={isHourly}
                pay={estimate}
              />
            ) : null}
            <Text className="px-1 text-xs leading-5 text-muted">{t("shift.automaticRatesHint")}</Text>
          </>
        }
        isRunning={values.isRunning}
        pay={estimate}
      />
      {existing?.isHoliday ? <Text className="px-1 text-xs leading-5 text-muted">{t("shift.legacyHolidayOverride")}</Text> : null}
      <HolidayPayNotice status={holidays.data?.status ?? (holidays.error ? "unavailable" : undefined)} />
      {!values.isRunning && holidayPay.enabled && !holidays.data && !holidays.error ? (
        <Text className="px-1 text-xs text-muted">{t("holidayPay.loading")}</Text>
      ) : null}
    </FormScreen>
  );
}

function valuesForNewShift(job: Job, date: LocalDateKey | undefined, template: ShiftTemplate | null): FormValues {
  return {
    day: date ? fromLocalDateKey(date) : startOfLocalDay(new Date()),
    startMinute: template?.startMinute ?? 8 * 60,
    endMinute: template?.endMinute ?? 16 * 60,
    isRunning: false,
    breakMinutes: String(template?.breakMinutes ?? 0),
    customHourlyRate: template?.hourlyRate != null ? minorToInput(template.hourlyRate) : null,
    customBonus: template && template.bonus > 0 ? minorToInput(template.bonus) : null,
    tips: "",
    color: template?.color ?? job.color,
    label: template?.name ?? "",
    note: "",
    templateId: template?.id ?? "",
  };
}

function valuesForExistingShift(shift: Shift, job: Job): FormValues {
  const start = fromIso(shift.startAt);
  const end = shift.endAt ? fromIso(shift.endAt) : new Date();
  return {
    day: startOfLocalDay(start),
    startMinute: minuteOfDay(start),
    endMinute: minuteOfDay(end),
    isRunning: shift.endAt === null,
    breakMinutes: String(shift.breakMinutes),
    // A value equal to today's global setting is shown as "Global".
    customHourlyRate: shift.hourlyRate === job.hourlyRate ? null : minorToInput(shift.hourlyRate),
    customBonus: shift.bonus === job.defaultShiftBonus ? null : minorToInput(shift.bonus),
    tips: shift.tips > 0 ? minorToInput(shift.tips) : "",
    color: shift.color ?? job.color,
    label: shift.label ?? "",
    note: shift.note ?? "",
    templateId: "",
  };
}

/** Route: /shifts/new?date=YYYY-MM-DD&templateId=… */
export function NewShiftScreen({ date, templateId }: { date?: string; templateId?: string }) {
  const job = useActiveJob();
  const settings = useSettings();
  const template = useShiftTemplate(templateId ?? "");

  if (job.status === "ready" && !job.data) {
    return <LoadingScreen message={i18n.t("common.setUpSalaryFirst")} title={i18n.t("shift.newTitle")} />;
  }
  if (!job.data || !settings.data || (templateId && template.status === "loading")) {
    return <LoadingScreen message={job.error?.message ?? settings.error?.message} title={i18n.t("shift.newTitle")} />;
  }
  return (
    <ShiftForm
      key={`${job.data.id}-${date ?? ""}-${templateId ?? ""}`}
      initial={valuesForNewShift(job.data, date, template.data ?? null)}
      job={job.data}
      settings={settings.data}
    />
  );
}

/** Route: /shifts/[id] */
export function EditShiftScreen({ id }: { id: string }) {
  const shift = useShift(id);
  const job = useJob(shift.data?.jobId ?? "");
  const settings = useSettings();

  return (
    <QueryGate query={shift} title={i18n.t("shift.editTitle")}>
      {(loaded) =>
        job.data && settings.data ? (
          <ShiftForm key={loaded.id} existing={loaded} initial={valuesForExistingShift(loaded, job.data)} job={job.data} settings={settings.data} />
        ) : (
          <LoadingScreen title={i18n.t("shift.editTitle")} />
        )
      }
    </QueryGate>
  );
}
