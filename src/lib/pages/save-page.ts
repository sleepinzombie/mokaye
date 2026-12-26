/**
 * @file Saves an edited page on the device. It compares what is stored with what the editor loaded, in the
 * same transaction that writes, so a change from another tab or a sync is merged and never overwritten.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { readFrontMatter, setFrontMatter } from "./front-matter";
import { mergeEdit } from "./merge-edit";
import { pageTimestamp } from "./timestamp";

/** An edit to save. */
export type PageEdit = {
  path: string;
  /** The page as the editor opened it, or as the last save returned it. */
  loaded: string;
  /** The page now, front matter included. */
  edited: string;
};

/** What was stored. */
export type SavedPage = {
  /** The page as stored, which the editor must use as `loaded` for its next save. */
  content: string;
  /** Whether a change the editor had not seen was merged in, so the editor has to show `content`. */
  merged: boolean;
  /** How many regions in `content` a person still has to choose between. */
  conflicts: number;
};

/**
 * Writes the time of an edit into a page. A page that does not keep an `updated` time, or whose front matter
 * cannot be read, is left alone. An edit that was undone gets the time GitHub's version has, so it is that
 * version again and there is nothing to send.
 * @param text - The page after the edit.
 * @param base - The page as last seen on GitHub, or `null` when it was never there.
 * @param now - When the edit is saved.
 * @returns The page to store.
 */
const stamp = (text: string, base: string | null, now: Date): string => {
  if (text === base) return text;
  if (readFrontMatter(text).texts.updated === undefined) return text;
  const before = base === null ? undefined : readFrontMatter(base).texts.updated;
  if (before !== undefined && setFrontMatter(text, "updated", before) === base) return base ?? text;
  return setFrontMatter(text, "updated", pageTimestamp(now)) ?? text;
};

/**
 * Saves an edit. A page that was deleted while it was being edited is kept, because the edit exists nowhere else.
 * @param db - The database.
 * @param edit - The page's path, the text the editor loaded and the text it holds now.
 * @param now - When the edit is saved.
 * @returns What was stored.
 * @example
 * const { content } = await savePage(db, { path, loaded, edited });
 * // The next save passes `content` as `loaded`.
 */
export const savePage = (
  db: MokayeDatabase,
  edit: PageEdit,
  now: Date = new Date(),
): Promise<SavedPage> =>
  db.transaction("rw", db.files, async () => {
    const { path, loaded, edited } = edit;
    const row = await db.files.get(path);
    const stored = row?.content ?? null;
    if (edited === loaded) {
      return {
        content: stored ?? loaded,
        merged: stored !== null && stored !== loaded,
        conflicts: 0,
      };
    }
    const { text, conflicts } = mergeEdit(loaded, edited, stored ?? loaded, pageTimestamp(now));
    const base = row?.base ?? null;
    const content = stamp(text, base, now);
    await db.files.put({
      path,
      content,
      base,
      dirty: content !== base,
      blobId: row?.blobId ?? null,
      sent: row?.sent ?? [],
    });
    return { content, merged: text !== edited, conflicts };
  });
