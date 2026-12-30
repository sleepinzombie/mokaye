/**
 * @file The new page that is on screen but not stored yet. It is stored with its first character, so pressing New page by
 * mistake leaves nothing behind.
 */

import { createPage, type NewPage } from "@/lib/pages/create-page";
import { setFrontMatter } from "@/lib/pages/front-matter";

let draft: NewPage | null = null;

/**
 * Starts a new page.
 * @param parent - The id of the page it sits under, when it is a subpage.
 * @returns Its id, for its address.
 */
export const startDraft = (parent?: string): string => {
  const page = createPage("");
  const content = parent ? (setFrontMatter(page.content, "parent", parent) ?? page.content) : null;
  draft = content ? { ...page, content } : page;
  return draft.id;
};

/**
 * Finds the new page with an id.
 * @param id - The id.
 * @returns The page, or `null` when it is not the one that was started last in this tab.
 */
export const draftOf = (id: string): NewPage | null => (draft?.id === id ? draft : null);
