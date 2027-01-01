/**
 * @file Adds a page to the favourites or takes it out. Only the lines of the `favourites` key are written, so the rest
 * of the settings file stays as it was.
 */

import { stringify } from "yaml";

import { WORKSPACE_PATH } from "@/lib/content-format/content-format";
import { toChunks, type Chunks } from "@/lib/merge/front-chunks";
import { keyLineAt } from "@/lib/merge/key-line";
import { renderChunk } from "@/lib/merge/render-chunk";
import type { MokayeDatabase } from "@/lib/store/db";

import { readFavourites } from "./read-favourites";

const KEY = "favourites";

/**
 * Cuts the settings into their keys and takes the favourites out.
 * @param text - The settings file.
 * @returns The pieces and the list, or `null` when the file cannot be read or `favourites` is not a list.
 */
const read = (text: string): (Chunks & { list: unknown[] }) | null => {
  const found = toChunks(text === "" || text.endsWith("\n") ? text : `${text}\n`);
  if (!found) return null;
  const list = found.values[KEY] ?? [];
  return Array.isArray(list) ? { ...found, list } : null;
};

/**
 * Adds a page to the favourites, or takes it out.
 * @param text - The settings file.
 * @param id - The page's id.
 * @param on - Whether it is to be a favourite.
 * @returns The new file, or `null` when the favourites cannot be written without harming it.
 */
export const setFavourite = (text: string, id: string, on: boolean): string | null => {
  const found = read(text);
  if (!found) return null;
  const { list, chunks, rest } = found;
  if (list.some((entry) => String(entry) === id) === on) return text;
  const next = on ? [...list, id] : list.filter((entry) => String(entry) !== id);
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const old = chunks.get(KEY) ?? "";
  // An empty list is kept, not removed, so that a merge sees the pages as taken out.
  if (old && list.length > 0 && next.length > 0) chunks.set(KEY, renderChunk(old, next));
  else {
    const lines = old.split(/(?<=\n)/);
    const above = old ? lines.slice(0, keyLineAt(lines)).join("") : "";
    const fresh = stringify({ [KEY]: next }).replaceAll("\n", eol);
    chunks.set(KEY, above + fresh);
  }
  return rest + [...chunks.values()].join("");
};

/**
 * Says whether a page is a favourite, for the menu.
 * @param db - The database.
 * @param id - The page's id.
 * @returns Whether it is, or `null` when the favourites cannot be changed.
 */
export const favouriteState = async (db: MokayeDatabase, id: string): Promise<boolean | null> => {
  const text = (await db.files.get(WORKSPACE_PATH))?.content;
  if (typeof text !== "string") return null;
  const on = readFavourites(text).includes(id);
  return setFavourite(text, id, !on) === null ? null : on;
};

/**
 * Adds a page to the favourites on this device, or takes it out, as a change to publish.
 * @param db - The database.
 * @param id - The page's id.
 * @param on - Whether it is to be a favourite.
 */
export const saveFavourite = (db: MokayeDatabase, id: string, on: boolean): Promise<void> =>
  db.transaction("rw", db.files, async () => {
    const row = await db.files.get(WORKSPACE_PATH);
    if (!row || row.content === null) return;
    const content = setFavourite(row.content, id, on);
    if (content === null || content === row.content) return;
    await db.files.put({ ...row, content, dirty: content !== row.base });
  });
