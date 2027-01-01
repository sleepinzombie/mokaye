/**
 * @file Saves an edited page on the device. It compares what is stored with what the editor loaded, in the
 * same transaction that writes, so a change from another tab or a sync is merged and never overwritten.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { isBlankDay } from "./blank-day";
import { locateFile } from "./find-page";
import { readFrontMatter, setFrontMatter } from "./front-matter";
import { mergeEdit } from "./merge-edit";
import { pagePath } from "./page-path";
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
  /** Where the page is stored now, which the editor must use for its next save. */
  path: string;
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
 * Works out where a page is stored. Its file name follows the title until the page is first sent to GitHub,
 * because it is saved while the title is still being typed. After that the name never changes.
 * @param path - The path it has.
 * @param content - The page's text.
 * @param sent - Whether GitHub has the page or may have it.
 * @returns The path to store it at.
 */
const settledPath = (path: string, content: string, sent: boolean): string => {
  const { id, title } = readFrontMatter(content).texts;
  const named = id !== undefined && path.endsWith(`--${id}.md`);
  return sent || !named || title === undefined ? path : pagePath(title, id);
};

/**
 * Saves an edit. A page that was deleted while it was being edited is kept, because the edit exists nowhere else. A
 * journal day that is blank again and that GitHub never had is not kept, so there is nothing to publish.
 * @param db - The database.
 * @param edit - The page's path, the text the editor loaded and the text it holds now.
 * @param now - When the edit is saved.
 * @returns What was stored.
 * @example
 * const saved = await savePage(db, { path, loaded, edited });
 * // The next save passes `saved.path`, and `saved.content` as `loaded`.
 */
export const savePage = (
  db: MokayeDatabase,
  edit: PageEdit,
  now: Date = new Date(),
): Promise<SavedPage> =>
  db.transaction("rw", db.files, async () => {
    const { loaded, edited } = edit;
    const row = await locateFile(db, edit.path);
    const stored = row?.content ?? null;
    if (edited === loaded) {
      const content = stored ?? loaded;
      return { path: row?.path ?? edit.path, content, merged: content !== loaded, conflicts: 0 };
    }
    const { text, conflicts } = mergeEdit(loaded, edited, stored ?? loaded, pageTimestamp(now));
    const base = row?.base ?? null;
    const sent = row?.sent ?? [];
    const content = stamp(text, base, now);
    const from = row?.path ?? edit.path;
    const path = settledPath(from, content, base !== null || sent.length > 0);
    if (path !== from) await db.files.delete(from);
    // One that may be on its way to GitHub is kept, so that the blank text is sent after it.
    if (base === null && sent.length === 0 && isBlankDay(path, content))
      await db.files.delete(path);
    else {
      const dirty = content !== base;
      await db.files.put({ path, content, base, dirty, blobId: row?.blobId ?? null, sent });
    }
    return { path, content, merged: text !== edited, conflicts };
  });
