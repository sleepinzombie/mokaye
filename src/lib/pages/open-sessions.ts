/**
 * @file Keeps track of the pages open on screen, so that something that writes a page from outside them can have what
 * was typed stored first, and have the screen show what it wrote.
 */

import { flushSession, refreshSession, type PageSession } from "./page-session";

const open = new Set<PageSession>();

/**
 * Notes that a page is open.
 * @param session - The open page.
 * @returns A function that forgets it.
 */
export const trackSession = (session: PageSession): (() => void) => {
  open.add(session);
  return () => void open.delete(session);
};

/**
 * Stores what is typed in every open page.
 */
export const flushOpen = async (): Promise<void> => {
  await Promise.all([...open].map(flushSession));
};

/**
 * Shows in every open page what is stored now. Call it only while none is being typed in.
 */
export const refreshOpen = async (): Promise<void> => {
  await Promise.all([...open].map(refreshSession));
};
