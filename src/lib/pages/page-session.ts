/**
 * @file One open page: the text on screen, what is stored of it, and the saves in between. The screen tells it
 * about each edit and it decides when to save. When a save finds that the page changed elsewhere, or a change
 * arrives while nothing is being typed, it puts the newer text on screen.
 */

import { conflictsIn, settleConflict, type Conflict, type Keep } from "@/lib/merge/settle-conflict";
import type { MokayeDatabase } from "@/lib/store/db";

import { locateFile } from "./find-page";
import { readFrontMatter, setFrontMatter, splitPage } from "./front-matter";
import { mergeEdit } from "./merge-edit";
import { savePage, type PageEdit } from "./save-page";
import { pageTimestamp } from "./timestamp";

/** How long to wait after the last edit before saving, in milliseconds. */
export const SAVE_DELAY = 300;

/**
 * The editor that shows the page's text. It reports an edit a moment after it is made, so the session reads the
 * text itself before it saves or replaces anything.
 */
export type TextEditor = {
  /** Gives the text it holds, or `null` when it can no longer be read. */
  read: () => string | null;
  show: (body: string) => boolean;
};

/** What a session tells the screen. */
export type SessionEvents = {
  /** The page on screen was replaced by a text that was not typed here. Unless `shown`, the screen must open it anew. */
  onReplace: (text: string, shown: boolean) => void;
  /** A save finished; `text` is the page on screen then. */
  onSaved: (ok: boolean, text: string) => void;
};

/** An open page. Only the functions in this file read or change it. */
export type PageSession = SessionEvents & {
  db: MokayeDatabase;
  path: string;
  /** The page as it was last read from or written to the database. */
  loaded: string;
  /** The page on screen. */
  current: string;
  editor: TextEditor | null;
  timer: ReturnType<typeof setTimeout> | undefined;
  saving: Promise<void> | null;
};

/**
 * Opens a page for editing.
 * @param db - The database.
 * @param page - Where the page is stored and its text.
 * @param page.path - Its path.
 * @param page.content - Its text.
 * @param events - What to call when something happens to it.
 * @returns The session.
 */
export const openSession = (
  db: MokayeDatabase,
  page: { path: string; content: string },
  events: SessionEvents,
): PageSession => ({
  ...events,
  ...{ db, path: page.path, loaded: page.content, current: page.content },
  ...{ editor: null, timer: undefined, saving: null },
});

/**
 * Takes over what the editor shows now, when there is one.
 * @param session - The open page.
 */
const pull = (session: PageSession): void => {
  const body = session.editor?.read() ?? null;
  if (body !== null) session.current = splitPage(session.current).front + body;
};

/**
 * Puts the session's text on screen, because it is not what was typed there.
 * @param session - The open page.
 */
const show = (session: PageSession): void => {
  const shown = session.editor?.show(splitPage(session.current).body) ?? false;
  // An editor that could not take the text is let go, so what it holds is never read or saved.
  if (!shown) session.editor = null;
  session.onReplace(session.current, shown);
};

/**
 * Tells the session which editor shows the page.
 * @param session - The open page.
 * @param editor - The editor, or `null` when it goes away; its last text is taken over first.
 */
export const attachEditor = (session: PageSession, editor: TextEditor | null): void => {
  if (editor === null) pull(session);
  session.editor = editor;
};

/**
 * Gives the page as it is on screen.
 * @param session - The open page.
 * @returns The whole page.
 */
export const sessionText = (session: PageSession): string => {
  pull(session);
  return session.current;
};

/**
 * Gives the edit that is not stored yet, so it can be kept somewhere quicker while the app closes.
 * @param session - The open page.
 * @returns The edit, or `null` when everything is stored.
 */
export const unsavedEdit = (session: PageSession): PageEdit | null => {
  const edited = sessionText(session);
  return edited === session.loaded ? null : { path: session.path, loaded: session.loaded, edited };
};

/**
 * Saves until nothing is left to save. What is typed during a save is carried over to the version stored by it.
 * @param session - The open page.
 */
const save = async (session: PageSession): Promise<void> => {
  while (session.current !== session.loaded) {
    const { db, path, loaded, current: edited } = session;
    const saved = await savePage(db, { path, loaded, edited });
    const typed = sessionText(session);
    session.path = saved.path;
    session.loaded = saved.content;
    session.current =
      typed === edited
        ? saved.content
        : mergeEdit(edited, typed, saved.content, pageTimestamp(new Date())).text;
    if (saved.merged) show(session);
  }
};

/**
 * Saves now instead of after the pause. A second call while saving waits for the same save.
 * @param session - The open page.
 * @returns Resolves when the page is stored, or the attempt failed.
 */
export const flushSession = (session: PageSession): Promise<void> => {
  clearTimeout(session.timer);
  if (unsavedEdit(session) === null) return session.saving ?? Promise.resolve();
  session.saving ??= save(session)
    .then(
      () => session.onSaved(true, session.current),
      () => session.onSaved(false, session.current),
    )
    .finally(() => {
      session.saving = null;
    });
  return session.saving;
};

/**
 * Saves shortly after the last edit.
 * @param session - The open page.
 */
const schedule = (session: PageSession): void => {
  clearTimeout(session.timer);
  session.timer = setTimeout(() => void flushSession(session), SAVE_DELAY);
};

/**
 * Takes the whole page as it is on screen now, from the plain Markdown box.
 * @param session - The open page.
 * @param text - The whole page.
 */
export const editPage = (session: PageSession, text: string): void => {
  if (text === session.current) return;
  session.current = text;
  schedule(session);
};

/**
 * Sets a front matter key that the screen has no field for, such as the page's place in the tree. An empty value is
 * only written where the key already is.
 * @param session - The open page.
 * @param key - The key.
 * @param value - The value.
 */
export const setInPage = (session: PageSession, key: string, value: string): void => {
  const text = sessionText(session);
  if (value === "" && readFrontMatter(text).texts[key] === undefined) return;
  const next = setFrontMatter(text, key, value);
  if (next === null || next === text) return;
  session.current = next;
  // The editor shows only the body, which is unchanged. The Markdown box shows the whole file.
  session.onReplace(next, session.editor !== null);
  schedule(session);
};

/**
 * Settles a conflict, and shows the result. Nothing happens when the conflict is no longer as it was shown,
 * because a save or a sync changed it in the meantime.
 * @param session - The open page.
 * @param shown - The conflict as the person saw it.
 * @param at - Its position in the page.
 * @param keep - What to keep.
 */
export const settleInPage = (
  session: PageSession,
  shown: Conflict,
  at: number,
  keep: Keep,
): void => {
  const text = sessionText(session);
  if (JSON.stringify(conflictsIn(text)[at]) !== JSON.stringify(shown)) return;
  session.current = settleConflict(text, at, keep);
  show(session);
  schedule(session);
};

/**
 * Handles the editor's report of an edit. The report can be older than what the editor shows, so its text is not used:
 * the editor is read again.
 * @param session - The open page.
 */
export const noteEdit = (session: PageSession): void => {
  if (unsavedEdit(session)) schedule(session);
};

/**
 * Changes the title.
 * @param session - The open page.
 * @param title - The new title.
 * @returns Whether it could be changed; it cannot while the page's front matter is broken.
 */
export const editTitle = (session: PageSession, title: string): boolean => {
  const next = setFrontMatter(sessionText(session), "title", title);
  if (next !== null) editPage(session, next);
  return next !== null;
};

/**
 * Shows the stored page when it changed elsewhere and nothing here is waiting to be saved. The screen calls it only
 * while the page is not being typed in.
 * @param session - The open page.
 */
export const refreshSession = async (session: PageSession): Promise<void> => {
  const { db, path, loaded } = session;
  if (unsavedEdit(session) || session.saving) return;
  const file = await locateFile(db, path);
  if (!file || file.content === null || file.content === loaded) return;
  // Something may have been typed or saved while the file was read, and then the next save merges.
  if (unsavedEdit(session) || session.saving || session.loaded !== loaded) return;
  session.path = file.path;
  session.loaded = file.content;
  session.current = file.content;
  show(session);
};
