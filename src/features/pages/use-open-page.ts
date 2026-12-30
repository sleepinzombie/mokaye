/**
 * @file The hook behind an open page. It joins the session, which saves, to what is on screen: the title, the editor or the
 * plain Markdown, and the line that says whether the page is saved.
 */

"use client";

import { useCallback, useRef, useState } from "react";

import type { EditorHandle } from "@/components/editor/handle";
import type { FoundPage } from "@/features/pages/use-found-page";
import { useKeepEdits } from "@/features/pages/use-keep-edits";
import type { Conflict, Keep } from "@/lib/merge/settle-conflict";
import { readFrontMatter } from "@/lib/pages/front-matter";
import {
  attachEditor,
  editPage,
  editTitle,
  noteEdit,
  openSession,
  sessionText,
  settleInPage,
} from "@/lib/pages/page-session";
import { getDatabase } from "@/lib/store/db";

/**
 * Reads what the header shows.
 * @param text - The whole page.
 * @returns The title, empty when the page has none, the icon, and whether they can be changed.
 */
const headOf = (text: string) => {
  const { readable, texts } = readFrontMatter(text);
  return { title: texts.title ?? "", icon: texts.icon?.trim() || null, readable };
};

/**
 * Asks the browser not to clear the app's storage when space runs low. It is asked once something is saved, when there is
 * something to lose, and a refusal changes nothing.
 */
const askToPersist = (): void => {
  void navigator.storage?.persist?.().catch(() => false);
};

/**
 * Opens a page.
 * @param page - The page, which must not change while the component is on screen.
 * @returns What the screen shows and what it calls.
 */
export const useOpenPage = (page: FoundPage) => {
  const editor = useRef<EditorHandle | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  // The text the editor or the Markdown box was opened with. The editor keeps its own copy after that.
  const [text, setText] = useState(page.content);
  // Raised to have the editor opened again, even on a text it was opened with before.
  const [revision, setRevision] = useState(0);
  const [head, setHead] = useState(() => headOf(page.content));
  const [source, setSource] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // The page as last saved or replaced, to know whether it holds a conflict.
  const [latest, setLatest] = useState(page.content);

  /**
   * Shows a page that was not typed here.
   * @param next - The whole page.
   * @param shown - Whether the editor already shows its text.
   */
  const onReplace = (next: string, shown: boolean): void => {
    setHead(headOf(next));
    setLatest(next);
    if (shown) return;
    setText(next);
    setRevision((now) => now + 1);
  };
  /**
   * Says whether the page is stored.
   * @param ok - Whether the last save worked.
   * @param next - The page on screen.
   */
  const onSaved = (ok: boolean, next: string): void => {
    setSaveFailed(!ok);
    if (ok) {
      askToPersist();
      setLatest(next);
    }
  };
  const [session] = useState(() => openSession(getDatabase(), page, { onReplace, onSaved }));
  useKeepEdits(session, page.path, frame);

  /**
   * Connects the editor to the session while it is on screen.
   */
  const onReady = useCallback(
    (handle: EditorHandle | null): void => {
      editor.current = handle;
      attachEditor(session, handle);
    },
    [session],
  );

  /**
   * Changes the title on screen and in the page.
   * @param title - The new title.
   */
  const rename = (title: string): void => {
    if (editTitle(session, title)) setHead((now) => ({ ...now, title, readable: true }));
  };

  /**
   * Switches between the editor and the plain Markdown, carrying the text across.
   */
  const toggleSource = (): void => {
    const now = sessionText(session);
    attachEditor(session, null);
    setText(now);
    setHead(headOf(now));
    setSource(!source);
  };

  /**
   * Takes an edit made in the Markdown box.
   * @param next - The whole page.
   */
  const editSource = (next: string): void => {
    setText(next);
    editPage(session, next);
  };

  /**
   * Saves an edit made in the editor.
   */
  const editText = (): void => noteEdit(session);

  /**
   * Keeps the chosen version of a conflict.
   * @param shown - The conflict as it was shown.
   * @param at - Its position.
   * @param keep - What to keep.
   */
  const settle = (shown: Conflict, at: number, keep: Keep): void => {
    settleInPage(session, shown, at, keep);
    setLatest(sessionText(session));
  };

  /**
   * Moves the cursor from the title to the text.
   */
  const focusText = (): void => {
    editor.current?.focus();
  };

  return {
    ...{ frame, session, text, revision, latest, ...head, source, saveFailed },
    ...{ rename, toggleSource, editSource, editText, onReady, focusText, settle },
  };
};
