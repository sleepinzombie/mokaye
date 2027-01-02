/**
 * @file Keeps a note written from anywhere, in the Inbox or at the end of today's journal under the time, and takes it
 * out again.
 */

import type { MokayeDatabase } from "@/lib/store/db";
import { deleteFile } from "@/lib/store/files";

import { addNote } from "./inbox";
import { openDay } from "./journal";
import { flushOpen, refreshOpen } from "./open-sessions";
import { savePage } from "./save-page";

/** Where a captured note can go. */
export type Destination = "inbox" | "today";

/** A note added to a day. */
export type DayCapture = {
  to: "today";
  path: string;
  /** The day before and after the note was added. */
  before: string;
  after: string;
  /** The note as it was written into the day. */
  block: string;
};

/** A note added to the Inbox. */
export type InboxCapture = {
  to: "inbox";
  path: string;
  /** The note's file as it was made. */
  content: string;
};

/** A note that was added, with what it takes to remove it. */
export type Captured = DayCapture | InboxCapture;

/**
 * Writes a note as it goes into a day. One of several lines starts under its time, so that it stays as typed.
 * @param note - What was typed.
 * @param now - The time.
 * @returns The Markdown.
 * @example
 * captureBlock("Buy oat milk", new Date(2027, 0, 1, 14, 5)); // "**14:05** Buy oat milk"
 */
export const captureBlock = (note: string, now: Date): string => {
  const time = [now.getHours(), now.getMinutes()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
  const text = note.trim();
  return `**${time}**${text.includes("\n") ? "\n\n" : " "}${text}`;
};

/**
 * Adds a note to the end of today's journal.
 * @param db - The database.
 * @param note - What was typed.
 * @param now - The time.
 * @returns What was added.
 */
export const capture = async (
  db: MokayeDatabase,
  note: string,
  now: Date = new Date(),
): Promise<DayCapture> => {
  await flushOpen();
  const { path, content } = await openDay(db, now, now);
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const block = captureBlock(note, now).replace(/\r?\n/g, eol);
  // An editor leaves a line break tag where a paragraph is empty.
  const head = content.replace(/(\s|<br\s*\/?>)*$/, "");
  const edited = `${head}${eol}${eol}${block}${eol}`;
  const saved = await savePage(db, { path, loaded: content, edited }, now);
  await refreshOpen();
  return { to: "today", path, before: content, after: saved.content, block };
};

/**
 * Adds a note to the Inbox.
 * @param db - The database.
 * @param note - What was typed.
 * @param now - The time.
 * @returns What was added.
 */
export const captureToInbox = async (
  db: MokayeDatabase,
  note: string,
  now: Date = new Date(),
): Promise<InboxCapture> => ({ to: "inbox", ...(await addNote(db, note, now)) });

/**
 * Takes a note out again. What was written in the day since is kept; a note that was changed since is left.
 * @param db - The database.
 * @param captured - What was added.
 * @param now - The time.
 */
export const undoCapture = async (
  db: MokayeDatabase,
  captured: Captured,
  now: Date = new Date(),
): Promise<void> => {
  const { path } = captured;
  await flushOpen();
  const current = (await db.files.get(path))?.content;
  if (typeof current !== "string") return;
  if (captured.to === "inbox") {
    if (current === captured.content) await deleteFile(db, path);
    return;
  }
  const { before, after, block } = captured;
  const at = current.lastIndexOf(block);
  if (at < 0) return;
  const rest = current.slice(at + block.length).replace(/^(\r?\n)+/, "");
  const edited = current === after ? before : current.slice(0, at) + rest;
  await savePage(db, { path, loaded: current, edited }, now);
  await refreshOpen();
};
