/**
 * @file Adds a note written from anywhere to the end of today's journal, under the time, and takes it out again.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { openDay } from "./journal";
import { flushOpen, refreshOpen } from "./open-sessions";
import { savePage } from "./save-page";

/** A note that was added, with what it takes to remove it. */
export type Captured = {
  path: string;
  /** The day before and after the note was added. */
  before: string;
  after: string;
  /** The note as it was written into the day. */
  block: string;
};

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
): Promise<Captured> => {
  await flushOpen();
  const { path, content } = await openDay(db, now, now);
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const block = captureBlock(note, now).replace(/\r?\n/g, eol);
  // An editor leaves a line break tag where a paragraph is empty.
  const head = content.replace(/(\s|<br\s*\/?>)*$/, "");
  const edited = `${head}${eol}${eol}${block}${eol}`;
  const saved = await savePage(db, { path, loaded: content, edited }, now);
  await refreshOpen();
  return { path, before: content, after: saved.content, block };
};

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
  const { path, before, after, block } = captured;
  await flushOpen();
  const current = (await db.files.get(path))?.content;
  if (typeof current !== "string") return;
  const at = current.lastIndexOf(block);
  if (at < 0) return;
  const rest = current.slice(at + block.length).replace(/^(\r?\n)+/, "");
  const edited = current === after ? before : current.slice(0, at) + rest;
  await savePage(db, { path, loaded: current, edited }, now);
  await refreshOpen();
};
