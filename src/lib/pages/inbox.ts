/**
 * @file The Inbox: notes captured without deciding where they belong, each in its own file. A note has no title; it is
 * read, edited and published like a page, and deleted outright.
 */

import { stringify } from "yaml";

import type { FileRecord, MokayeDatabase } from "@/lib/store/db";
import { addFile, deleteFile } from "@/lib/store/files";

import { editedLabel } from "./edited";
import { readFrontMatter, splitPage } from "./front-matter";
import { dayValue } from "./journal";
import { INBOX_FOLDER, isInboxPath } from "./inbox-path";
import { idFromPath, newPageId } from "./page-id";
import { pageTimestamp } from "./timestamp";

/** A note as the Inbox lists it. */
export type InboxRow = {
  id: string;
  path: string;
  /** What the note says, without its front matter. */
  text: string;
  /** When it was captured, in words, or an empty string when the note does not say. */
  captured: string;
};

/**
 * Gives a note's id: the one its file name ends with, or one worked out from the path of a file written by hand.
 * @param path - The note's path.
 * @returns The id.
 */
export const noteId = (path: string): string =>
  /--([a-z0-9]{10})\.md$/.exec(path)?.[1] ?? idFromPath(path);

/**
 * Builds the path of a new note. It starts with the time, so that the files sort in the order they were captured.
 * @param now - The time, by the device's own clock.
 * @param id - The note's id.
 * @returns The path.
 * @example
 * notePath(new Date(2027, 0, 1, 9, 15, 2), "p0s8w1b3zr"); // "inbox/20270101-091502--p0s8w1b3zr.md"
 */
export const notePath = (now: Date, id: string): string => {
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((part) => String(part).padStart(2, "0"))
    .join("");
  return `${INBOX_FOLDER}${dayValue(now).replaceAll("-", "")}-${time}--${id}.md`;
};

/**
 * Gives what a note says.
 * @param content - The note's file.
 * @returns Its body, without the line break tags the editor writes for empty paragraphs.
 */
export const noteText = (content: string): string =>
  splitPage(content)
    .body.replace(/<br\s*\/?>/g, "")
    .trim();

/**
 * Stores a new note.
 * @param db - The database.
 * @param text - What was typed.
 * @param now - The time.
 * @param id - The note's id; a random one unless a test gives one.
 * @returns The note's path and file.
 */
export const addNote = async (
  db: MokayeDatabase,
  text: string,
  now: Date = new Date(),
  id: string = newPageId(),
): Promise<{ path: string; content: string }> => {
  const time = pageTimestamp(now);
  const front = stringify({ id, created: time, updated: time }, { lineWidth: 0 });
  const path = notePath(now, id);
  const content = `---\n${front}---\n\n${text.trim().replace(/\r\n/g, "\n")}\n`;
  await addFile(db, path, content);
  return { path, content };
};

/**
 * Reads the notes on this device.
 * @param db - The database.
 * @returns Their files.
 */
const noteFiles = async (db: MokayeDatabase): Promise<(FileRecord & { content: string })[]> => {
  const files = await db.files.where("path").startsWith(INBOX_FOLDER).toArray();
  return files.filter(
    (file): file is FileRecord & { content: string } =>
      file.content !== null && isInboxPath(file.path),
  );
};

/**
 * Reads the Inbox.
 * @param db - The database.
 * @param now - The time, to say when each note was captured.
 * @returns The notes, the newest first.
 */
export const readInbox = async (db: MokayeDatabase, now: Date = new Date()): Promise<InboxRow[]> =>
  (await noteFiles(db))
    .map(({ path, content }) => ({
      path,
      content,
      created: Date.parse(readFrontMatter(content).texts.created ?? "") || 0,
    }))
    .sort((a, b) => b.created - a.created || b.path.localeCompare(a.path))
    .map(({ path, content, created }) => ({
      id: noteId(path),
      path,
      text: noteText(content),
      captured: editedLabel(created || null, now),
    }));

/**
 * Finds a note.
 * @param db - The database.
 * @param id - The note's id.
 * @param now - The time, to say when it was captured.
 * @returns The note's file and when it was captured, or `null` when the device has no such note.
 */
export const findNote = async (
  db: MokayeDatabase,
  id: string,
  now: Date = new Date(),
): Promise<{ path: string; content: string; captured: string } | null> => {
  const file = (await noteFiles(db)).find(({ path }) => noteId(path) === id);
  if (!file) return null;
  const { path, content } = file;
  const created = Date.parse(readFrontMatter(content).texts.created ?? "") || null;
  return { path, content, captured: editedLabel(created, now) };
};

/**
 * Deletes a note. One that GitHub has is deleted there by the next publish.
 * @param db - The database.
 * @param path - The note's path.
 * @returns The note as it was, to bring it back with, or `undefined` when there was none.
 */
export const removeNote = (db: MokayeDatabase, path: string): Promise<FileRecord | undefined> =>
  db.transaction("rw", db.files, async () => {
    const file = await db.files.get(path);
    if (!file || file.content === null) return undefined;
    await deleteFile(db, path);
    return file;
  });

/**
 * Brings back a deleted note. One whose delete was published in the meantime is added as a new file.
 * @param db - The database.
 * @param note - The note as it was.
 */
export const restoreNote = (db: MokayeDatabase, note: FileRecord): Promise<void> =>
  db.transaction("rw", db.files, async () => {
    const current = await db.files.get(note.path);
    if (current && current.content !== null) return;
    if (current) await db.files.put(note);
    else if (note.base === null) await db.files.put(note);
    else await addFile(db, note.path, note.content!);
  });
