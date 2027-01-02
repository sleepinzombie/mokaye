/**
 * @file Deleting a note, and what was just deleted, which is kept while the app moves from the note to the Inbox, so the
 * Inbox can offer to undo it.
 */

"use client";

import { useSyncExternalStore } from "react";

import { removeNote } from "@/lib/pages/inbox";
import { flushOpen } from "@/lib/pages/open-sessions";
import { getDatabase, type FileRecord } from "@/lib/store/db";

let last: FileRecord | null = null;
const listeners = new Set<() => void>();

/**
 * Remembers what was just deleted, or forgets it.
 * @param note - The note as it was, or `null`.
 */
export const noteDeleted = (note: FileRecord | null): void => {
  last = note;
  listeners.forEach((listener) => listener());
};

/**
 * Deletes a note, after storing what is typed in it, so that Undo brings all of it back.
 * @param path - The note's path.
 */
export const deleteNote = async (path: string): Promise<void> => {
  await flushOpen();
  noteDeleted((await removeNote(getDatabase(), path)) ?? null);
};

/**
 * Calls a function when what was just deleted changes.
 * @param listener - What to call.
 * @returns A function that stops the calls.
 */
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/**
 * Gives what was just deleted.
 * @returns The note, or `null`.
 */
const read = (): FileRecord | null => last;

/**
 * Gives nothing, because nothing was deleted on the server.
 * @returns `null`.
 */
const none = (): null => null;

/**
 * Follows what was just deleted from the Inbox.
 * @returns The note, or `null`.
 */
export const useJustDeleted = (): FileRecord | null => useSyncExternalStore(subscribe, read, none);
