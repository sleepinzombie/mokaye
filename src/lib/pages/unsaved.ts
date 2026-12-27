/**
 * @file Keeps the last moment of typing when the app closes. Writing to the database takes a few steps, and a
 * browser may stop a closing page between them. Local storage is written at once, so the edit goes there as
 * well, is removed when the database has it, and is saved from there the next time the app opens.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { savePage, type PageEdit } from "./save-page";
import { UNSAVED_PREFIX } from "./storage-keys";

/** The parts of local storage this needs, so tests can supply their own. */
export type TextStorage = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

/**
 * Keeps an edit until it is in the database.
 * @param storage - The browser's local storage.
 * @param tab - A name for this tab, so two tabs do not replace each other's edit.
 * @param edit - The edit, or `null` to forget the one kept.
 */
export const keepUnsaved = (storage: TextStorage, tab: string, edit: PageEdit | null): void => {
  try {
    if (edit) storage.setItem(UNSAVED_PREFIX + tab, JSON.stringify(edit));
    else storage.removeItem(UNSAVED_PREFIX + tab);
  } catch {
    // Storage can be full or blocked. The save to the database is still under way.
  }
};

/**
 * Saves the edits a closed tab left behind. An edit another open tab is still saving may be saved twice, which
 * changes nothing, because saving merges with what is stored.
 * @param db - The database.
 * @param storage - The browser's local storage.
 */
export const recoverUnsaved = async (db: MokayeDatabase, storage: TextStorage): Promise<void> => {
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
  for (const key of keys) {
    if (!key?.startsWith(UNSAVED_PREFIX)) continue;
    const kept = storage.getItem(key);
    if (kept === null) continue;
    let edit: PageEdit;
    try {
      edit = JSON.parse(kept) as PageEdit;
    } catch {
      storage.removeItem(key);
      continue;
    }
    await savePage(db, edit);
    storage.removeItem(key);
  }
};
