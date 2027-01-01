/**
 * @file The hook that finds the page an address asks for: a stored page, or the new one that was just started.
 */

"use client";

import { useEffect, useState } from "react";

import { draftOf } from "@/features/pages/draft";
import { preparePages } from "@/features/pages/prepare";
import { findPage } from "@/lib/pages/find-page";
import { getDatabase } from "@/lib/store/db";

/** A page that can be opened. */
export type FoundPage = {
  path: string;
  content: string;
  /** Whether it was just started and is not stored yet. */
  isNew: boolean;
};

/**
 * Finds a page.
 * @param id - The page's id.
 * @returns The page, or null when there is none.
 */
const lookUp = async (id: string): Promise<FoundPage | null> => {
  await preparePages();
  const stored = await findPage(getDatabase(), id);
  if (stored) return { ...stored, isNew: false };
  const draft = draftOf(id);
  return draft ? { path: draft.path, content: draft.content, isNew: true } : null;
};

/**
 * Looks a page up once. A component that shows another page must be given another `key`.
 * @param id - The page's id.
 * @returns The page, `null` when the device does not have it, or `undefined` until that is known.
 */
export const useFoundPage = (id: string): FoundPage | null | undefined => {
  const [page, setPage] = useState<FoundPage | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    lookUp(id).then(
      (found) => active && setPage(found),
      () => active && setPage(null),
    );
    return () => {
      active = false;
    };
  }, [id]);

  return page;
};
