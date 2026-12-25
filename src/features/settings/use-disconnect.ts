/**
 * @file Disconnects this device from its repository. On success the page reloads, so the start-up
 * logic runs again and shows the repository list, and nothing from the old copy stays in memory.
 */

"use client";

import { useState } from "react";

import { disconnectRepo } from "@/lib/content-repo/disconnect";
import { getDatabase } from "@/lib/store/db";

/** What the repository section needs to draw the disconnect button. */
export type DisconnectState = {
  busy: boolean;
  error: string | null;
  disconnect: () => Promise<void>;
};

/**
 * Provides the disconnect action and its progress.
 * @returns Whether it is working, the message if it failed, and `disconnect`.
 */
export const useDisconnect = (): DisconnectState => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Removes the local copy and reloads, or says why it could not.
   */
  const disconnect = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const result = await disconnectRepo(getDatabase());
      if (result.disconnected) {
        window.location.assign(window.location.origin);
        return;
      }
      setError("Some files have changes that were not sent to GitHub, so this device is kept.");
    } catch {
      setError("Could not disconnect this device. Try again.");
    }
    setBusy(false);
  };

  return { busy, error, disconnect };
};
