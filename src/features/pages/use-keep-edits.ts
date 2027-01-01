/**
 * @file The hook that makes sure an open page is stored whenever it might go away, and that shows changes made
 * elsewhere while the page is not being typed in.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, type RefObject } from "react";

import { typingIn } from "@/features/pages/typing";
import { locateFile } from "@/lib/pages/find-page";
import { trackSession } from "@/lib/pages/open-sessions";
import {
  flushSession,
  refreshSession,
  unsavedEdit,
  type PageSession,
} from "@/lib/pages/page-session";
import { keepUnsaved } from "@/lib/pages/unsaved";
import { getDatabase } from "@/lib/store/db";
import { holdWhile } from "@/lib/sync/held";

/**
 * Follows a session until the page is left.
 * @param session - The open page.
 * @param path - The path the page was opened by.
 * @param frame - The element that holds the page. While someone types in it, changes from elsewhere wait.
 */
export const useKeepEdits = (
  session: PageSession,
  path: string,
  frame: RefObject<HTMLElement | null>,
): void => {
  useEffect(() => {
    const tab = crypto.randomUUID();
    /**
     * Stores the page at once, with a copy in local storage until it is in the database.
     */
    const keep = (): void => {
      const edit = unsavedEdit(session);
      if (!edit) return;
      keepUnsaved(window.localStorage, tab, edit);
      void flushSession(session).then(() => {
        if (unsavedEdit(session) === null) keepUnsaved(window.localStorage, tab, null);
      });
    };
    const element = frame.current;
    /**
     * Shows a change made elsewhere, unless someone is typing here.
     */
    const follow = (): void => {
      if (!typingIn(element)) void refreshSession(session);
    };
    /**
     * Names this page to a sync while it is being typed in.
     * @returns Its path, or `null`.
     */
    const holding = (): string | null => (typingIn(element) ? session.path : null);
    const release = holdWhile(holding);
    const forget = trackSession(session);
    const changes = liveQuery(() => locateFile(getDatabase(), path)).subscribe({ next: follow });
    document.addEventListener("visibilitychange", keep);
    window.addEventListener("pagehide", keep);
    window.addEventListener("blur", follow);
    /**
     * Follows once focus has moved on, which it has not when the event arrives.
     */
    const left = (): void => void setTimeout(follow);
    element?.addEventListener("focusout", left);
    return () => {
      release();
      forget();
      changes.unsubscribe();
      document.removeEventListener("visibilitychange", keep);
      window.removeEventListener("pagehide", keep);
      window.removeEventListener("blur", follow);
      element?.removeEventListener("focusout", left);
      keep();
    };
  }, [session, path, frame]);
};
