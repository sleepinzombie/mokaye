/**
 * @file The name of this device, which commit messages carry so that another device can say who wrote the other
 * side of a conflict.
 */

import type { MokayeDatabase } from "@/lib/store/db";
import { getMeta, setMeta } from "@/lib/store/meta";

/** The platforms a browser names, most specific first. */
const PLATFORMS = ["iPhone", "iPad", "Android", "Mac", "Windows", "Linux"];

/**
 * Guesses the name from what the browser says about itself.
 * @param userAgent - The browser's user agent.
 * @returns A platform, or `Device`.
 * @example
 * guessDeviceName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"); // "iPhone"
 */
export const guessDeviceName = (userAgent: string): string =>
  PLATFORMS.find((platform) => userAgent.includes(platform)) ?? "Device";

/**
 * Gives the name the owner chose, or the guess.
 * @param db - The database.
 * @returns The name.
 */
export const deviceName = async (db: MokayeDatabase): Promise<string> =>
  (await getMeta(db, "deviceName")) ?? guessDeviceName(navigator.userAgent);

/**
 * Keeps the name the owner typed. An empty one goes back to the guess.
 * @param db - The database.
 * @param name - What was typed.
 */
export const chooseDeviceName = async (db: MokayeDatabase, name: string): Promise<void> => {
  const chosen = name.replace(/\s+/g, " ").trim();
  if (chosen) await setMeta(db, "deviceName", chosen);
  else await db.meta.delete("deviceName");
};
