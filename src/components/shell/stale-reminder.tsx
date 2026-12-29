/**
 * @file Reminds the owner, once each time the app is opened, of changes that have waited more than a day.
 */

"use client";

import { useEffect, useState } from "react";

import { LazyStaleNotice } from "@/components/shell/lazy-sync";
import { setPanelOpen } from "@/lib/sync/activity";

/**
 * Counts what to remind of, once. The code that reads is loaded when it runs.
 * @returns The number of changes that wait, 0 for no reminder.
 */
const countOverdue = async (): Promise<number> => {
  const [{ overdue }, { getDatabase }] = await Promise.all([
    import("@/lib/sync/follow-status"),
    import("@/lib/store/db"),
  ]);
  return overdue(getDatabase());
};

/**
 * Renders the reminder, or nothing.
 * @returns The notice, or `null`.
 */
export const StaleReminder = () => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // Without the count there is only no reminder; the pill still says what waits.
    void countOverdue().then(setCount, () => {});
  }, []);

  if (count === 0) return null;
  /**
   * Opens the details and puts the reminder away.
   */
  const show = (): void => {
    setPanelOpen(true);
    setCount(0);
  };
  return <LazyStaleNotice count={count} onShow={show} onClose={() => setCount(0)} />;
};
