/**
 * @file The hook that makes sure an open page is stored whenever it might go away, and that shows changes made
 * elsewhere while the page is not being typed in.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, type RefObject } from "react";

import { locateFile } from "@/lib/pages/find-page";
import {
  flushSession,
  refreshSession,
  unsavedEdit,
  type PageSession,
} from "@/lib/pages/page-session";
import { keepUnsaved } from "@/lib/pages/unsaved";
import { getDatabase } from "@/lib/store/db";

/**
 * Follows a session until the page is left.
 * @param session - The open page.
 * @param path - The path the page was opened by.
 * @param frame - The element that holds the page. While focus is inside it, changes from elsewhere wait.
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
    /**
     * Shows a change made elsewhere, unless someone is typing here.
     */
    const follow = (): void => {
      const typing = document.hasFocus() && frame.current?.contains(document.activeElement);
      if (!typing) void refreshSession(session);
    };
    const element = frame.current;
    const changes = liveQuery(() => locateFile(getDatabase(), path)).subscribe({ next: follow });
    document.addEventListener("visibilitychange", keep);
    window.addEventListener("pagehide", keep);
    window.addEventListener("blur", follow);
    element?.addEventListener("focusout", follow);
    return () => {
      changes.unsubscribe();
      document.removeEventListener("visibilitychange", keep);
      window.removeEventListener("pagehide", keep);
      window.removeEventListener("blur", follow);
      element?.removeEventListener("focusout", follow);
      keep();
    };
  }, [session, path, frame]);
};
