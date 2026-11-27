import { getCalendars, getLocales } from "expo-localization";
import type { SQLiteDatabase } from "expo-sqlite";

import { APP_LANGUAGES, type AppLanguage } from "@/domain/entities";

import { isDatabaseEmpty, seedDemoData } from "./demo-data";

/**
 * Expo Go only: fills a fresh database with demo data, in the device language.
 * Loaded from the `__DEV__ && isRunningInExpoGo()` branch in
 * `initialize-database.ts`, so it never reaches a production bundle.
 * Existing data is never touched. To see the demo again, clear Expo Go's app data.
 */
export async function seedExpoGoDemoData(database: SQLiteDatabase): Promise<void> {
  if (!(await isDatabaseEmpty(database))) return;
  const code = getLocales()[0]?.languageCode;
  const language: AppLanguage = APP_LANGUAGES.find((candidate) => candidate === code) ?? "en";
  const timeZone = getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
  await seedDemoData(database, { language, timeZone });
}
