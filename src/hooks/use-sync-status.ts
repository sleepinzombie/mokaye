/**
 * @file The hook behind the pill: where the owner's edits are, and what can be done about it from there. The
 * code that reads and sends is loaded when it is first needed.
 */

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { activity, onActivity, setPanelOpen } from "@/lib/sync/activity";
import type { StoredStatus } from "@/lib/sync/follow-status";
import type { SyncStatus } from "@/lib/sync/status";

/** What the pill and its panel need. */
export type SyncControls = {
  status: SyncStatus;
  /** Whether the panel is open. */
  open: boolean;
  setOpen: (open: boolean) => void;
  publishAll: () => void;
  check: () => void;
};

/**
 * Publishes everything that waits. Why it failed is recorded, and shows in the panel.
 */
const publishAll = async (): Promise<void> => {
  const [{ publish }, { browserGitHubClient }, { getDatabase }] = await Promise.all([
    import("@/lib/sync/publish"),
    import("@/lib/github/browser-client"),
    import("@/lib/store/db"),
  ]);
  await publish(browserGitHubClient(), getDatabase());
};

/**
 * Looks for changes now. A failure is recorded, and shows in the panel.
 */
const check = async (): Promise<void> => {
  const [{ pullChanges }, { browserGitHubClient }, { getDatabase }] = await Promise.all([
    import("@/lib/sync/pull"),
    import("@/lib/github/browser-client"),
    import("@/lib/store/db"),
  ]);
  await pullChanges(browserGitHubClient(), getDatabase()).catch(() => null);
};

/**
 * Starts publishing from a button.
 */
const startPublish = (): void => void publishAll();

/**
 * Starts a look from a button.
 */
const startCheck = (): void => void check();

/**
 * Follows whether the browser has a connection.
 * @param listener - Called when it changes.
 * @returns Stops following.
 */
const onConnection = (listener: () => void): (() => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

/**
 * Asks the browser whether it has a connection.
 * @returns Whether it has.
 */
const isOnline = (): boolean => navigator.onLine;

/**
 * Stands for the answer where there is no browser to ask.
 * @returns `true`.
 */
const assumeOnline = (): boolean => true;

/**
 * Follows where the edits are.
 * @returns The state, or `null` while it is not known.
 */
export const useSyncStatus = (): SyncControls | null => {
  const [stored, setStored] = useState<StoredStatus | null>(null);
  const now = useSyncExternalStore(onActivity, activity, activity);
  const online = useSyncExternalStore(onConnection, isOnline, assumeOnline);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void Promise.all([import("@/lib/sync/follow-status"), import("@/lib/store/db")]).then(
      ([{ followStatus }, { getDatabase }]) => {
        if (active) stop = followStatus(getDatabase(), setStored);
      },
    );
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  if (!stored) return null;
  return {
    status: { ...stored, busy: now.publishing > 0, online },
    open: now.open,
    setOpen: setPanelOpen,
    publishAll: startPublish,
    check: startCheck,
  };
};
