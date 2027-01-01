/**
 * @file The Settings screen with its state: the saved appearance, what is on this device, and the
 * actions that sign out or disconnect.
 */

"use client";

import { useState } from "react";

import { accountProps, confirmable } from "@/features/settings/settings-state";
import { SettingsView } from "@/features/settings/settings-view";
import { useDeviceName } from "@/features/settings/use-device-name";
import { useDisconnect } from "@/features/settings/use-disconnect";
import { useRepoSummary } from "@/features/settings/use-repo-summary";
import { useSignOut } from "@/features/settings/use-sign-out";
import { useAppearance } from "@/hooks/use-appearance";
import { useAuth } from "@/hooks/use-auth";

/**
 * Renders the Settings screen.
 * @returns The screen.
 */
export const SettingsPage = () => {
  const appearance = useAppearance();
  const auth = useAuth();
  const { summary, loaded } = useRepoSummary();
  const disconnect = useDisconnect();
  const signOut = useSignOut();
  const device = useDeviceName();
  const [askDisconnect, setAskDisconnect] = useState(false);
  const [askWipe, setAskWipe] = useState(false);
  const [wiping, setWiping] = useState(false);

  return (
    <SettingsView
      appearance={appearance}
      loaded={loaded}
      summary={summary}
      device={loaded && !summary ? undefined : device}
      account={accountProps(
        auth.status === "signed-in" ? auth.login : null,
        signOut.busy,
        wiping ? null : signOut.error,
        () => {
          setWiping(false);
          void signOut.signOut(false);
        },
      )}
      disconnect={confirmable(
        askDisconnect,
        disconnect.busy,
        disconnect.error,
        () => setAskDisconnect(true),
        () => setAskDisconnect(false),
        () => void disconnect.disconnect(),
      )}
      wipe={confirmable(
        askWipe,
        signOut.busy,
        wiping ? signOut.error : null,
        () => setAskWipe(true),
        () => setAskWipe(false),
        () => {
          setWiping(true);
          void signOut.signOut(true);
        },
      )}
    />
  );
};
