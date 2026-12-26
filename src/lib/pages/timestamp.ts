/**
 * @file Writes a time the way pages store it: local time with its offset from UTC, so the file shows the
 * time the person saw and still sorts and compares correctly across time zones.
 */

/**
 * Pads a number to two digits.
 * @param value - The number.
 * @returns Its digits, with a leading zero when there is only one.
 */
const two = (value: number): string => String(value).padStart(2, "0");

/**
 * Formats a time for front matter.
 * @param date - The time.
 * @param offset - Minutes ahead of UTC; the device's own unless a test gives one.
 * @returns The time to the second, such as `2026-12-12T09:14:02+04:00`.
 * @example
 * pageTimestamp(new Date("2026-12-12T05:14:02Z"), 240); // "2026-12-12T09:14:02+04:00"
 */
export const pageTimestamp = (date: Date, offset: number = -date.getTimezoneOffset()): string => {
  const local = new Date(date.getTime() + offset * 60_000).toISOString().slice(0, 19);
  const ahead = Math.abs(offset);
  return `${local}${offset < 0 ? "-" : "+"}${two(Math.floor(ahead / 60))}:${two(ahead % 60)}`;
};
