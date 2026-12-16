/**
 * @file Signs out of this device, optionally wiping what Mokaye keeps on it first. The wipe runs
 * before the server call so the data is gone even if the network is not, and the server call
 * revokes the grant at GitHub and clears the session cookie. The page then reloads so nothing from
 * the old session stays in memory.
 */

"use client";

import { useState } from "react";

import { browserTokenStore } from "@/lib/auth/browser-token";
import { wipeDevice } from "@/lib/auth/wipe-device";

/** What the account section needs to draw itself. */
export type SignOutState = {
  busy: boolean;
  error: string | null;
  signOut: (wipe: boolean) => Promise<void>;
};

/**
 * Provides the sign-out action and its progress.
 * @returns Whether it is working, the message if it failed, and `signOut`.
 */
export const useSignOut = (): SignOutState => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Signs out, wiping the device first when asked.
   * @param wipe - Whether to remove the data kept on this device.
   */
  const signOut = async (wipe: boolean): Promise<void> => {
    setBusy(true);
    setError(null);
    const wiped = wipe ? await wipeDevice() : true;
    try {
      const response = await fetch("/auth/logout", { method: "POST", redirect: "manual" });
      if (!response.ok && response.type !== "opaqueredirect") {
        throw new Error("Sign-out was refused.");
      }
    } catch {
      setBusy(false);
      setError(
        `${wipe ? "The data on this device is gone, but " : ""}you are still signed in because the server could not be reached. Try again when you are online.`,
      );
      return;
    }
    browserTokenStore().clear();
    if (!wiped) {
      setBusy(false);
      setError("You are signed out, but some data on this device could not be removed.");
      return;
    }
    window.location.assign(window.location.origin);
  };

  return { busy, error, signOut };
};
