/**
 * @file The hook behind the tree in the sidebar. It loads the code that reads the pages when the tree is first
 * drawn.
 */

"use client";

import { useEffect, useState } from "react";

import type { TreeItem } from "@/lib/pages/tree-item";

/**
 * Follows the tree for the sidebar.
 * @returns The pages, or `null` while there is nothing to show.
 */
export const useSidebarTree = (): TreeItem[] | null => {
  const [items, setItems] = useState<TreeItem[] | null>(null);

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
       * Takes a tree that was read.
       * @param library - What was read.
       * @param library.items - The pages.
       */
      const next = ({ items: read }: { items: TreeItem[] }): void => setItems(read);
      const subscription = liveQuery(read).subscribe({ next });
      stop = subscription.unsubscribe.bind(subscription);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return items;
};
