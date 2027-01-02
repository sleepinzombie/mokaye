/**
 * @file The hook that counts the notes in the Inbox, for the marks beside its links. Every screen has one, so it needs
 * only the database, and loads it when a link is first drawn.
 */

"use client";

import { useEffect, useState } from "react";

import { INBOX_FOLDER } from "@/lib/pages/inbox-path";

/**
 * Follows how many notes wait in the Inbox.
 * @returns The count, 0 until it is read.
 */
export const useInboxCount = (): number => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void Promise.all([import("dexie"), import("@/lib/store/db")]).then(
      ([{ liveQuery }, { getDatabase }]) => {
        if (!active) return;
        /**
         * Counts the notes.
         * @returns How many there are.
         */
        const read = () =>
          getDatabase()
            .files.where("path")
            .startsWith(INBOX_FOLDER)
            .filter((file) => file.content !== null)
            .count();
        /**
         * Takes what was counted.
         * @param found - The count.
         */
        const next = (found: number): void => setCount(found);
        const subscription = liveQuery(read).subscribe({ next });
        stop = subscription.unsubscribe.bind(subscription);
      },
    );
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return count;
};
