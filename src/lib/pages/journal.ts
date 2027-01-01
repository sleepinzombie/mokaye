/**
 * @file The journal: one file per day, named by its date. A day has no id, so that two devices can both start it
 * offline and the merge keeps what each wrote.
 */

import { stringify } from "yaml";

import type { MokayeDatabase } from "@/lib/store/db";

import { pageTimestamp } from "./timestamp";

const DAY_PATH = /^journal\/\d{4}\/(\d{4})-(\d{2})-(\d{2})\.md$/;

/**
 * Writes a day as a date field holds it, by the device's own calendar.
 * @param date - The day.
 * @returns Such as "2027-01-31".
 */
export const dayValue = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${month}-${day}`;
};

/**
 * Reads a day written as a date field holds it.
 * @param value - The text.
 * @returns The day, or `null` when the text is not a date that exists.
 */
export const dayFromValue = (value: string): Date | null => {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) ?? [];
  if (!year) return null;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  // The 31st of February would become a day in March.
  return dayValue(date) === value ? date : null;
};

/**
 * Finds a day some days away.
 * @param date - The day.
 * @param days - How many days later; negative for earlier.
 * @returns That day.
 */
export const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/**
 * Builds the path of a day's file, by the device's own calendar.
 * @param date - The day.
 * @returns The path.
 * @example
 * journalPath(new Date(2027, 0, 1)); // "journal/2027/2027-01-01.md"
 */
export const journalPath = (date: Date): string => {
  const value = dayValue(date);
  return `journal/${value.slice(0, 4)}/${value}.md`;
};

/**
 * Reads the day a path is for.
 * @param path - A file's path.
 * @returns The day, or `null` when the file is not a day of the journal.
 */
export const dayOfPath = (path: string): Date | null => {
  const [, year, month, day] = DAY_PATH.exec(path) ?? [];
  return year ? new Date(Number(year), Number(month) - 1, Number(day)) : null;
};

/**
 * Writes a day out in words.
 * @param date - The day.
 * @param locale - The language; the device's own unless a test gives one.
 * @returns The words, such as "Friday, 1 January 2027" in British English.
 */
export const dayInWords = (date: Date, locale?: string): string =>
  date.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/**
 * Opens a day: the stored file, or the text it starts with when there is none. That text is not stored here, so a day
 * that is only looked at leaves no file.
 * @param db - The database.
 * @param date - The day.
 * @param now - The time, written into a day that starts now.
 * @returns The path and the text.
 */
export const openDay = async (
  db: MokayeDatabase,
  date: Date,
  now: Date = new Date(),
): Promise<{ path: string; content: string }> => {
  const path = journalPath(date);
  const stored = (await db.files.get(path))?.content;
  const time = pageTimestamp(now);
  const front = stringify({ created: time, updated: time }, { lineWidth: 0 });
  return { path, content: stored ?? `---\n${front}---\n\n` };
};
