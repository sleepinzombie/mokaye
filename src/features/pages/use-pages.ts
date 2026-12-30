/**
 * @file The hook that reads the list of pages from this device and keeps it current, whichever tab changes a page.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import { preparePages } from "@/features/pages/prepare";
import { readLibrary, type Library } from "@/lib/pages/read-library";
import { getDatabase } from "@/lib/store/db";

/**
 * Follows the list of pages.
 * @returns The pages, or `null` until they are read.
 */
export const usePages = (): Library | null => {
  const [pages, setPages] = useState<Library | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void preparePages().then(() => {
      if (!active) return;
      const subscription = liveQuery(() => readLibrary(getDatabase())).subscribe({
        next: setPages,
      });
      stop = subscription.unsubscribe.bind(subscription);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return pages;
};
