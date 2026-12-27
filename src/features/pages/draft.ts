/**
 * @file The new page that is on screen but not stored yet. It is stored with its first character, so pressing New page by
 * mistake leaves nothing behind.
 */

import { createPage, type NewPage } from "@/lib/pages/create-page";

let draft: NewPage | null = null;

/**
 * Starts a new page.
 * @returns Its id, for its address.
 */
export const startDraft = (): string => {
  draft = createPage("");
  return draft.id;
};

/**
 * Finds the new page with an id.
 * @param id - The id.
 * @returns The page, or `null` when it is not the one that was started last in this tab.
 */
export const draftOf = (id: string): NewPage | null => (draft?.id === id ? draft : null);
