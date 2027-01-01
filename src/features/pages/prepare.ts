/**
 * @file What has to happen once, before the first page is read: edits a closed tab left behind are saved, and the old
 * scratch text becomes a page.
 */

import { SCRATCH_KEY, UNSAVED_PREFIX } from "@/lib/pages/storage-keys";
import { getDatabase } from "@/lib/store/db";

let prepared: Promise<void> | undefined;

/**
 * Does the work. A failure is not passed on, because the pages can still be read; what was left behind stays where it is
 * and is tried again the next time the app opens.
 */
const run = async (): Promise<void> => {
  try {
    // Almost every visit finds nothing, so the code is fetched only when there is something to do.
    const keys = Object.keys(window.localStorage);
    if (!keys.some((key) => key === SCRATCH_KEY || key.startsWith(UNSAVED_PREFIX))) return;
    const [{ recoverUnsaved }, { adoptScratch }] = await Promise.all([
      import("@/lib/pages/unsaved"),
      import("@/lib/pages/adopt-scratch"),
    ]);
    await recoverUnsaved(getDatabase(), window.localStorage);
    await adoptScratch(getDatabase(), window.localStorage);
  } catch {
    // Local storage can be blocked, and the database can be full.
  }
};

/**
 * Prepares the pages on the first call. Later calls wait for the same work.
 * @returns Resolves when the pages can be read.
 */
export const preparePages = (): Promise<void> => (prepared ??= run());
