/**
 * @file Brings back the page that is open. It is apart from the menu's actions, so that opening a page does not
 * download the code that places pages.
 */

import { noteTrashed } from "@/features/pages/just-trashed";
import type { TrashState } from "@/lib/pages/in-trash";
import { flushSession, setInPage, type PageSession } from "@/lib/pages/page-session";

/**
 * Brings the open page back. One that is only there with a page above it goes to the top level.
 * @param session - The open page.
 * @param state - Whether it was moved itself or sits under a page that was.
 */
export const restoreOpen = async (session: PageSession, state: TrashState): Promise<void> => {
  noteTrashed(null);
  setInPage(session, "trashed", "");
  if (state === "under") {
    setInPage(session, "parent", "");
    setInPage(session, "order", "");
  }
  await flushSession(session);
};
