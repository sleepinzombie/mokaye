/**
 * @file Says when a page was edited in the few words a list has room for.
 */

const DAY = 24 * 60 * 60 * 1000;

/**
 * Counts the days from one date to another by the calendar, not by hours.
 * @param from - The earlier time.
 * @param to - The later time.
 * @returns The number of midnights between them.
 */
const daysBetween = (from: Date, to: Date): number =>
  Math.round((new Date(to).setHours(0, 0, 0, 0) - new Date(from).setHours(0, 0, 0, 0)) / DAY);

/**
 * Formats the time of an edit: the time today, then the day, then the date.
 * @param updated - When the page was edited, in milliseconds since 1970, or `null` when it does not say.
 * @param now - The current time.
 * @param locale - The language; the device's own unless a test gives one.
 * @returns The words, empty when there is no time.
 * @example
 * editedLabel(Date.now()); // "14:05"
 */
export const editedLabel = (updated: number | null, now: Date, locale?: string): string => {
  if (updated === null) return "";
  const date = new Date(updated);
  const days = daysBetween(date, now);
  if (days === 0) return date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return date.toLocaleDateString(locale, { weekday: "long" });
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
};
