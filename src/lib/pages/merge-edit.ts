/**
 * @file Combines an edit made in the editor with a page that changed underneath it, because another tab
 * saved it or a sync brought in a newer version. Both edits are kept.
 */

import { mergeBody } from "@/lib/merge/body";

import { readFrontMatter, setFrontMatter, splitPage } from "./front-matter";

/** The combined page, and how many regions a person still has to choose between. */
export type MergedEdit = { text: string; conflicts: number };

/**
 * Applies the front matter keys an edit changed to the front matter now stored.
 * @param loaded - The front matter the editor opened.
 * @param edited - The front matter after the edit.
 * @param stored - The front matter on the device now.
 * @returns The combined front matter, or `null` when the keys cannot be changed one by one.
 */
const mergeFronts = (loaded: string, edited: string, stored: string): string | null => {
  if (edited === loaded) return stored;
  if (stored === loaded || stored === edited) return edited;
  const [before, after, now] = [loaded, edited, stored].map(readFrontMatter);
  if (!before?.readable || !after?.readable || !now?.readable) return null;
  let result = stored;
  for (const key of new Set([...Object.keys(before.values), ...Object.keys(after.values)])) {
    if (JSON.stringify(before.values[key]) === JSON.stringify(after.values[key])) continue;
    const value = after.values[key];
    const next = typeof value === "string" ? setFrontMatter(result, key, value) : null;
    if (next === null) return null;
    result = next;
  }
  return result;
};

/**
 * Combines an edit with the stored page. The body is merged line by line and then word by word. In the front
 * matter, the edit wins for the keys it changed. Front matter that cannot be combined key by key is
 * merged as text with the rest of the page, so nothing is dropped.
 * @param loaded - The page the editor opened or last saved.
 * @param edited - The page after the edit.
 * @param stored - The page on the device now.
 * @param at - When the edit is saved, for the conflict markers.
 * @returns The combined page.
 */
export const mergeEdit = (
  loaded: string,
  edited: string,
  stored: string,
  at: string,
): MergedEdit => {
  if (stored === loaded || stored === edited) return { text: edited, conflicts: 0 };
  const mine = { device: "This tab", at };
  const other = { device: "Saved version", at };
  const [l, e, s] = [splitPage(loaded), splitPage(edited), splitPage(stored)];
  const front = mergeFronts(l.front, e.front, s.front);
  if (front === null) return mergeBody(loaded, edited, stored, mine, other);
  const body = mergeBody(l.body, e.body, s.body, mine, other);
  return { text: front + body.text, conflicts: body.conflicts };
};
