/**
 * @file Reads the favourite pages: the list of page ids under `favourites` in the repository's settings file. Writing
 * it is apart, so that the list screen does not download the code that does.
 */

import { parse } from "yaml";

import { WORKSPACE_PATH } from "@/lib/content-format/content-format";
import type { MokayeDatabase } from "@/lib/store/db";

/**
 * Reads the favourites.
 * @param text - The settings file.
 * @returns The ids, in the order they were added; none when the file cannot be read or has no list.
 * @example
 * readFavourites("format: 1\nfavourites:\n  - k3f9x2a7qd\n"); // ["k3f9x2a7qd"]
 */
export const readFavourites = (text: string): string[] => {
  try {
    const list: unknown = (parse(text) as { favourites?: unknown } | null)?.favourites;
    return Array.isArray(list) ? [...new Set(list.map(String))] : [];
  } catch {
    return [];
  }
};

/**
 * Reads the favourites kept on this device.
 * @param db - The database.
 * @returns The ids.
 */
export const storedFavourites = async (db: MokayeDatabase): Promise<string[]> =>
  readFavourites((await db.files.get(WORKSPACE_PATH))?.content ?? "");
