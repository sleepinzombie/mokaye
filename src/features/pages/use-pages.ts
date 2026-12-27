/**
 * @file The hook that reads the list of pages from this device and keeps it current, whichever tab changes a page.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import type { PageRow } from "@/features/pages/pages-view";
import { preparePages } from "@/features/pages/prepare";
import { editedLabel } from "@/lib/pages/edited";
import { listPages } from "@/lib/pages/list-pages";
import { PAGES_FOLDER } from "@/lib/pages/page-path";
import { getDatabase } from "@/lib/store/db";

/**
 * Reads the pages as the list shows them.
 * @returns The rows.
 */
const readRows = async (): Promise<PageRow[]> => {
  const files = await getDatabase().files.where("path").startsWith(PAGES_FOLDER).toArray();
  const now = new Date();
  return listPages(files).map(({ id, title, icon, updated }) => ({
    id,
    title,
    icon,
    edited: editedLabel(updated, now),
  }));
};

/**
 * Follows the list of pages.
 * @returns The rows, or `null` until they are read.
 */
export const usePages = (): PageRow[] | null => {
  const [rows, setRows] = useState<PageRow[] | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void preparePages().then(() => {
      if (!active) return;
      const subscription = liveQuery(readRows).subscribe({ next: setRows });
      stop = subscription.unsubscribe.bind(subscription);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return rows;
};
