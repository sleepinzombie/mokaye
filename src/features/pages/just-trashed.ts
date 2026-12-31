/**
 * @file What was just moved to the Trash, kept while the app moves from the page to the list, so the list can offer to
 * undo it.
 */

"use client";

import { useSyncExternalStore } from "react";

/** A page just moved to the Trash. */
export type Trashed = { id: string; title: string };

let last: Trashed | null = null;
const listeners = new Set<() => void>();

/**
 * Remembers what was just moved, or forgets it.
 * @param trashed - The page, or `null`.
 */
export const noteTrashed = (trashed: Trashed | null): void => {
  last = trashed;
  listeners.forEach((listener) => listener());
};

/**
 * Calls a function when what was just moved changes.
 * @param listener - What to call.
 * @returns A function that stops the calls.
 */
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/**
 * Gives what was just moved.
 * @returns The page, or `null`.
 */
const read = (): Trashed | null => last;

/**
 * Gives nothing, because nothing was moved on the server.
 * @returns `null`.
 */
const none = (): null => null;

/**
 * Follows what was just moved to the Trash.
 * @returns The page, or `null`.
 */
export const useJustTrashed = (): Trashed | null => useSyncExternalStore(subscribe, read, none);
