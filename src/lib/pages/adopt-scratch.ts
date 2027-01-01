/**
 * @file Turns the text of the old scratch page into an ordinary page, once. The scratch page was a place to try
 * the editor before pages existed, and its text was only in this browser's local storage.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { createPage } from "./create-page";
import { idFromPath } from "./page-id";
import { STARTER_MARKDOWN } from "./starter";
import { SCRATCH_KEY } from "./storage-keys";
import type { TextStorage } from "./unsaved";

// A heading with formatting stays in the text, because a title cannot show it.
const PLAIN_HEADING = /^\s*#[ \t]+([^\n*_`[\]<>\\]+?)[ \t]*(?:\r?\n|$)(?:[ \t]*\r?\n)*/;

/**
 * Stores the scratch text as a page if it was ever edited, then forgets it. A heading it starts with becomes the title.
 * The page's id is always the same, so two tabs that do this together make one page.
 * @param db - The database.
 * @param storage - The browser's local storage.
 * @param now - When it happens.
 */
export const adoptScratch = async (
  db: MokayeDatabase,
  storage: TextStorage,
  now: Date = new Date(),
): Promise<void> => {
  const text = storage.getItem(SCRATCH_KEY);
  if (text === null) return;
  if (text !== STARTER_MARKDOWN && text.trim() !== "") {
    const heading = PLAIN_HEADING.exec(text);
    const page = createPage(heading?.[1] ?? "Scratch page", now, idFromPath(SCRATCH_KEY));
    const body = heading ? text.slice(heading[0].length) : text;
    await db.transaction("rw", db.files, async () => {
      const taken = await db.files.filter((file) => file.path.endsWith(`--${page.id}.md`)).count();
      if (taken > 0) return;
      const content = page.content + body;
      await db.files.add({
        path: page.path,
        content,
        base: null,
        dirty: true,
        blobId: null,
        sent: [],
      });
    });
  }
  storage.removeItem(SCRATCH_KEY);
};
