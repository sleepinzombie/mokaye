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
import { needsChoice } from "@/lib/merge/conflicts";
import { getDatabase } from "@/lib/store/db";

/** What the list screen shows. */
export type Pages = {
  rows: PageRow[];
  /** How many files have changes GitHub does not have, pages and others. */
  waiting: number;
};

/**
 * Reads the pages as the list shows them.
 * @returns The rows, and how much waits to be published.
 */
const readPages = async (): Promise<Pages> => {
  const db = getDatabase();
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  const waiting = await db.files.filter((file) => file.dirty).count();
  const changed = new Set(files.filter((file) => file.dirty).map((file) => file.path));
  const now = new Date();
  const conflicted = new Set(
    files.filter((file) => needsChoice(file.content ?? "")).map((file) => file.path),
  );
  const rows = listPages(files).map(({ id, path, title, icon, updated }) => ({
    id,
    title,
    icon,
    edited: editedLabel(updated, now),
    unpublished: changed.has(path),
    needsChoice: conflicted.has(path),
  }));
  return { rows, waiting };
};

/**
 * Follows the list of pages.
 * @returns The pages, or `null` until they are read.
 */
export const usePages = (): Pages | null => {
  const [pages, setPages] = useState<Pages | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void preparePages().then(() => {
      if (!active) return;
      const subscription = liveQuery(readPages).subscribe({ next: setPages });
      stop = subscription.unsubscribe.bind(subscription);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return pages;
};
