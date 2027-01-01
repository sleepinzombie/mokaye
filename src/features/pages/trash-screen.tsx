/**
 * @file The hook behind the Trash screen: the pages in the Trash, kept current, and bringing one back.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import { noteTrashed } from "@/features/pages/just-trashed";
import { TrashView } from "@/features/pages/trash-view";
import { readTrash, restorePage, type TrashedRow } from "@/lib/pages/trash";
import { getDatabase } from "@/lib/store/db";

/**
 * Renders the Trash with the pages on this device.
 * @returns The screen, or nothing until they are read.
 */
export const TrashScreen = () => {
  const [pages, setPages] = useState<TrashedRow[] | null>(null);

  useEffect(() => {
    const stored = liveQuery(() => readTrash(getDatabase())).subscribe({ next: setPages });
    return () => stored.unsubscribe();
  }, []);

  /**
   * Brings a page back.
   * @param id - The page.
   */
  const restore = (id: string): void => {
    noteTrashed(null);
    void restorePage(getDatabase(), id);
  };

  return pages === null ? null : <TrashView pages={pages} onRestore={restore} />;
};
