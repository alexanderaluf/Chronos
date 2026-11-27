import type { SQLiteDatabase } from "expo-sqlite";

import type { AppLanguage, PaidDayKind } from "@/domain/entities";
import { toLocalDateKey, toPeriodKey } from "@/domain/time/time";

import { createAdjustment } from "../repositories/adjustments-repository";
import { completeOnboarding } from "../repositories/onboarding-repository";
import { createPaidDay } from "../repositories/paid-days-repository";
import { savePlannedShift } from "../repositories/planned-shifts-repository";
import { createProfile, selectProfile } from "../repositories/profiles-repository";
import { getSettings, updateSettings } from "../repositories/settings-repository";
import { createShiftTemplate } from "../repositories/shift-templates-repository";
import { createShift } from "../repositories/shifts-repository";

/**
 * Demo data for Expo Go only. This module is loaded solely from the
 * `__DEV__ && isRunningInExpoGo()` branch in `initialize-database.ts`, so
 * Metro strips it (and these strings) from every production bundle.
 * Never import it from anywhere else.
 */

/** Demo names in each app language. Stored as user data, like names the user types. */
const TEXT = {
  en: {
    mainJob: "Café Aroma",
    secondJob: "Evening bar",
    travel: "Travel",
    pension: "Pension fund",
    morning: "Morning",
    longDay: "Long day",
    barNight: "Bar night",
    friday: "Friday brunch",
    inventory: "Monthly inventory count",
    bonus: "Holiday gift",
    uniform: "Uniform",
    vacation: "Family trip",
    sick: "Flu",
    planned: "Café shift",
  },
  he: {
    mainJob: "קפה ארומה",
    secondJob: "בר ערב",
    travel: "נסיעות",
    pension: "קרן פנסיה",
    morning: "בוקר",
    longDay: "יום ארוך",
    barNight: "ערב בבר",
    friday: "בראנץ' שישי",
    inventory: "ספירת מלאי חודשית",
    bonus: "מתנה לחג",
    uniform: "מדים",
    vacation: "טיול משפחתי",
    sick: "שפעת",
    planned: "משמרת בקפה",
  },
  ru: {
    mainJob: "Кафе Арома",
    secondJob: "Вечерний бар",
    travel: "Проезд",
    pension: "Пенсионный фонд",
    morning: "Утро",
    longDay: "Длинный день",
    barNight: "Вечер в баре",
    friday: "Пятничный бранч",
    inventory: "Ежемесячная инвентаризация",
    bonus: "Подарок к празднику",
    uniform: "Униформа",
    vacation: "Семейная поездка",
    sick: "Грипп",
    planned: "Смена в кафе",
  },
} satisfies Record<AppLanguage, Record<string, string>>;

const COLORS = { main: "#86D3C7", second: "#A79BE0", long: "#93A9DE", friday: "#9FD38A" } as const;

export type DemoOptions = {
  language: AppLanguage;
  timeZone: string;
  /** "Today": demo history ends yesterday and the plan starts tomorrow. */
  now?: Date;
};

/** True for a fresh install: onboarding not done and no shift saved yet. */
export async function isDatabaseEmpty(database: SQLiteDatabase): Promise<boolean> {
  const settings = await getSettings(database);
  if (settings.onboardingCompletedAt) return false;
  const row = await database.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM shifts");
  return (row?.count ?? 0) === 0;
}

function at(day: Date, hour: number, minute = 0): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
}

function addDays(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

/** The first date on or after `from` that falls on `weekday` (0 = Sunday). */
function nextWeekday(from: Date, weekday: number): Date {
  return addDays(from, (weekday - from.getDay() + 7) % 7);
}

/**
 * Fills an empty database with two job profiles and about two months of
 * history: shifts (overtime, night and weekend work, tips, notes), paid days,
 * one-off items, fixed shifts and next week's plan. All writes go through the
 * repositories, so the demo obeys the same rules as real data.
 */
export async function seedDemoData(database: SQLiteDatabase, options: DemoOptions): Promise<void> {
  const text = TEXT[options.language];
  const { timeZone } = options;
  const now = options.now ?? new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);

  // Main job (hourly, with travel) through the same path as the first-run onboarding.
  await completeOnboarding(
    database,
    {
      language: options.language,
      jobName: text.mainJob,
      payType: "hourly",
      hourlyRate: 4_500,
      monthlySalary: 0,
      monthlyHoursDivisor: 182,
      travelPerDay: 1_100,
      travelName: text.travel,
      gender: "female",
      employmentType: "employee",
      workCity: "telAviv",
    },
    now,
  );
  // Keep following the device language, like a user who never changed it.
  await updateSettings(database, { appLanguage: null });
  const mainJobId = (await getSettings(database)).defaultJobId;
  if (!mainJobId) throw new Error("Demo data: the main job is missing.");

  // createProfile makes the new profile active; switched back below.
  const secondJob = await createProfile(database, {
    name: text.secondJob,
    color: COLORS.second,
    payType: "hourly",
    hourlyRate: 6_000,
    monthlySalary: 0,
    monthlyHoursDivisor: 182,
    currencyCode: "ILS",
    travelPerDay: 0,
    travelName: text.travel,
    pensionName: text.pension,
    employmentType: "employee",
    workCity: "telAviv",
    isMainJob: false,
  });

  // Paid days replace the café shift on that date.
  const paidDays: { date: Date; kind: PaidDayKind; note: string }[] = [
    { date: nextWeekday(new Date(firstDay.getFullYear(), firstDay.getMonth(), 10), 0), kind: "vacation", note: text.vacation },
    { date: nextWeekday(new Date(firstDay.getFullYear(), firstDay.getMonth(), 20), 2), kind: "sick", note: text.sick },
  ];
  const paidDayKeys = new Set(paidDays.map((paid) => toLocalDateKey(paid.date)));

  for (let day = firstDay; day < today; day = addDays(day, 1)) {
    const weekday = day.getDay();
    const dayOfMonth = day.getDate();

    // Café: Sunday to Thursday mornings, a long Wednesday, brunch every other Friday.
    if (weekday <= 4 && dayOfMonth % 9 !== 0 && !paidDayKeys.has(toLocalDateKey(day))) {
      const isLongDay = weekday === 3;
      const isInventory = isLongDay && dayOfMonth <= 7;
      await createShift(database, {
        jobId: mainJobId,
        startAt: at(day, 8),
        endAt: isLongDay ? at(day, 18, 30) : at(day, 16),
        timeZone,
        breakMinutes: 30,
        color: isLongDay ? COLORS.long : COLORS.main,
        label: isLongDay ? text.longDay : text.morning,
        note: isInventory ? text.inventory : null,
        bonus: isInventory ? 5_000 : undefined,
      });
    } else if (weekday === 5 && Math.floor(dayOfMonth / 7) % 2 === 0) {
      await createShift(database, {
        jobId: mainJobId,
        startAt: at(day, 7, 30),
        endAt: at(day, 13),
        timeZone,
        color: COLORS.friday,
        label: text.friday,
        tips: 6_000,
      });
    }

    // Bar: Monday and Thursday evenings, and Saturday nights past midnight.
    if (weekday === 1 || weekday === 4) {
      await createShift(database, {
        jobId: secondJob.id,
        startAt: at(day, 19),
        endAt: at(day, 23, 30),
        timeZone,
        color: COLORS.second,
        label: text.barNight,
        tips: 8_000 + (dayOfMonth % 5) * 1_500,
      });
    } else if (weekday === 6) {
      const endAt = at(addDays(day, 1), 2);
      if (endAt <= now) {
        await createShift(database, {
          jobId: secondJob.id,
          startAt: at(day, 20),
          endAt,
          timeZone,
          color: COLORS.second,
          label: text.barNight,
          tips: 15_000,
        });
      }
    }
  }

  for (const paid of paidDays) {
    if (paid.date >= today) continue;
    await createPaidDay(database, {
      jobId: mainJobId,
      date: toLocalDateKey(paid.date),
      kind: paid.kind,
      minutes: 450,
      rateBp: 10_000,
      note: paid.note,
    });
  }

  const thisPeriod = toPeriodKey(today.getFullYear(), today.getMonth() + 1);
  const lastPeriod = toPeriodKey(firstDay.getFullYear(), firstDay.getMonth() + 1);
  await createAdjustment(database, { jobId: mainJobId, periodKey: thisPeriod, kind: "bonus", label: text.bonus, amount: 30_000, isTaxable: true });
  await createAdjustment(database, { jobId: mainJobId, periodKey: lastPeriod, kind: "deduction", label: text.uniform, amount: 5_000, isTaxable: false });

  await createShiftTemplate(database, {
    jobId: mainJobId, name: text.morning, color: COLORS.main, startMinute: 8 * 60, endMinute: 16 * 60, breakMinutes: 30, hourlyRate: null, bonus: 0,
  });
  await createShiftTemplate(database, {
    jobId: mainJobId, name: text.longDay, color: COLORS.long, startMinute: 8 * 60, endMinute: 18 * 60 + 30, breakMinutes: 30, hourlyRate: null, bonus: 0,
  });
  await createShiftTemplate(database, {
    jobId: secondJob.id, name: text.barNight, color: COLORS.second, startMinute: 19 * 60, endMinute: 23 * 60 + 30, breakMinutes: 0, hourlyRate: null, bonus: 0,
  });

  // Next week's plan: café mornings, Sunday to Thursday.
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = addDays(today, offset);
    if (day.getDay() > 4) continue;
    await savePlannedShift(database, { date: toLocalDateKey(day), startMinute: 8 * 60, endMinute: 16 * 60, note: text.planned });
  }

  await selectProfile(database, mainJobId);
}
