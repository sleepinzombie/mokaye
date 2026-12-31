/**
 * @file The hook behind the tree in the sidebar. It loads the code that reads the pages when the tree is first
 * drawn.
 */

"use client";

import { useEffect, useState } from "react";

import type { Library } from "@/lib/pages/read-library";

/**
 * Follows the tree for the sidebar.
 * @returns The pages and favourites, or `null` while there is nothing to show.
 */
export const useSidebarTree = (): Library | null => {
  const [library, setLibrary] = useState<Library | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void Promise.all([
      import("dexie"),
      import("@/lib/pages/read-library"),
      import("@/lib/store/db"),
    ]).then(([{ liveQuery }, { readLibrary }, { getDatabase }]) => {
      if (!active) return;
      /**
       * Reads the pages.
       * @returns The tree.
       */
      const read = () => readLibrary(getDatabase());
      /**
       * Takes what was read.
       * @param read - The pages.
       */
      const next = (read: Library): void => setLibrary(read);
      const subscription = liveQuery(read).subscribe({ next });
      stop = subscription.unsubscribe.bind(subscription);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return library;
};
