/**
 * @file Finds the pages that are due to be deleted, without downloading the code that works it out while the Trash is
 * empty. Call it after every read of the database, because a live query stops following reads made after waiting for
 * code.
 */

import type { FileRecord } from "@/lib/store/db";

import type { PageSummary } from "./list-pages";

/**
 * Lists the pages due to be deleted.
 * @param files - The files of the pages.
 * @param pages - What a list reads from them.
 * @param now - The time, in milliseconds since 1970.
 * @returns The pages.
 */
export const dueList = async (
  files: readonly FileRecord[],
  pages: readonly PageSummary[],
  now: number = Date.now(),
): Promise<PageSummary[]> => {
  if (!pages.some((page) => page.trashed !== "")) return [];
  const { duePages } = await import("./expired");
  return duePages(files, now).pages;
};
