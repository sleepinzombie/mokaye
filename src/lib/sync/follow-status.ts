/**
 * @file Reads from this device what the app says about sync, and keeps it current as pages are edited,
 * published and brought in, in this tab or another.
 */

import { liveQuery } from "dexie";

import { WORKSPACE_PATH } from "@/lib/content-format/content-format";
import { dayAddress, noteAddress, pageAddress } from "@/lib/pages/address";
import { editedLabel } from "@/lib/pages/edited";
import { noteId, noteText } from "@/lib/pages/inbox";
import { isInboxPath } from "@/lib/pages/inbox-path";
import { dayInWords, dayOfPath, dayValue } from "@/lib/pages/journal";
import { dueList } from "@/lib/pages/due-list";
import { listPages } from "@/lib/pages/list-pages";
import { nameFromPath, PAGES_FOLDER } from "@/lib/pages/page-path";
import type { FileRecord, MetaValues, MokayeDatabase } from "@/lib/store/db";

import { deviceName } from "./device-name";
import type { SyncStatus, Waiting } from "./status";

/** What is stored of the status. The tab adds whether it is publishing and online. */
export type StoredStatus = Omit<SyncStatus, "busy" | "online">;

/** How long a change may wait before the owner is reminded of it, in milliseconds. */
export const REMIND_AFTER = 24 * 60 * 60 * 1000;

/**
 * Lists the files that wait to be published, as `readChanges` would send them.
 * @param db - The database.
 * @returns The rows.
 */
const waitingRows = (db: MokayeDatabase): Promise<FileRecord[]> =>
  db.files.filter((row) => row.dirty && (row.content !== null || row.base !== null)).toArray();

/**
 * Names a note of the Inbox by the start of its first line.
 * @param path - The note's path.
 * @param content - Its text, or `null` when it was deleted.
 * @returns The name, with the note's address while there is one to open.
 */
const noteName = (path: string, content: string | null): Waiting => {
  if (content === null) return { path, name: "Deleted note", href: null };
  const line = [...(noteText(content).split("\n")[0] ?? "")];
  const start = line.length > 40 ? `${line.slice(0, 40).join("").trimEnd()}…` : line.join("");
  return { path, name: `Inbox: ${start || "Empty note"}`, href: noteAddress(noteId(path)) };
};

/**
 * Names what waits: a page by its title, with its address, a journal day by its date, a note by how it starts, the settings file by what the
 * owner changes in it, and any other file by its path.
 * @param rows - The files.
 * @returns The names.
 */
const namesOf = (rows: readonly FileRecord[]): Waiting[] => {
  const pages = new Map(listPages(rows).map((page) => [page.path, page]));
  return rows.map(({ path, content }) => {
    const page = pages.get(path);
    if (page) return { path, name: page.title || "Untitled", href: pageAddress(page.id) };
    const day = dayOfPath(path);
    if (day) {
      return { path, name: `Journal: ${dayInWords(day)}`, href: dayAddress(dayValue(day)) };
    }
    if (isInboxPath(path)) return noteName(path, content);
    if (path === WORKSPACE_PATH) return { path, name: "Favourites", href: null };
    return { path, name: content === null ? `Deleted: ${nameFromPath(path)}` : path, href: null };
  });
};

/**
 * Names the pages that Publish all will delete.
 * @param files - The files of the pages.
 * @returns The names.
 */
const dueNames = async (files: readonly FileRecord[]): Promise<Waiting[]> =>
  (await dueList(files, listPages(files))).map(({ path, title }) => ({
    path,
    name: `Delete: ${title || "Untitled"}`,
    href: null,
  }));

/**
 * Reads the status.
 * @param db - The database.
 * @returns The status, or `null` while no repository has been downloaded.
 */
export const readStatus = async (db: MokayeDatabase): Promise<StoredStatus | null> => {
  const meta = new Map((await db.meta.toArray()).map(({ key, value }) => [key, value]));
  /**
   * Reads one setting of those just loaded.
   * @param key - The setting's name.
   * @returns The value.
   */
  const read = <K extends keyof MetaValues>(key: K) => meta.get(key) as MetaValues[K] | undefined;
  if (!read("headOid")) return null;
  const now = new Date();
  const left = read("left") ?? [];
  const rows = await db.files.bulkGet(left);
  const names = new Map(listPages(rows.flatMap((row) => row ?? [])).map((p) => [p.path, p.title]));
  const status = {
    waiting: namesOf(await waitingRows(db)),
    problem: read("publishProblem") ?? read("checkProblem") ?? null,
    left: left.map((path) => names.get(path) || path),
    publishedAt: editedLabel(read("publishedAt") ?? null, now),
    checkedAt: editedLabel(read("checkedAt") ?? null, now),
    device: await deviceName(db),
  };
  // Last, because it may wait for code to load.
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  return { ...status, waiting: [...status.waiting, ...(await dueNames(files))] };
};

/**
 * Follows the status.
 * @param db - The database.
 * @param onStatus - Called with each new status.
 * @returns Stops following.
 */
export const followStatus = (
  db: MokayeDatabase,
  onStatus: (status: StoredStatus | null) => void,
): (() => void) => {
  const subscription = liveQuery(() => readStatus(db)).subscribe({ next: onStatus });
  return () => subscription.unsubscribe();
};

/**
 * Counts what to remind the owner of.
 * @param db - The database.
 * @param now - The time.
 * @returns How many files wait, or 0 while none has waited more than a day.
 */
export const overdue = async (db: MokayeDatabase, now: number = Date.now()): Promise<number> => {
  const rows = await waitingRows(db);
  return rows.some((row) => now - (row.since ?? now) > REMIND_AFTER) ? rows.length : 0;
};
