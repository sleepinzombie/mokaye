/**
 * @file The Repository section of Settings: it reads which repository this device follows and wires
 * the Disconnect button, then hands both to the panel that draws them.
 */

"use client";

import { useState } from "react";

import { RepositoryPanel } from "@/features/settings/repository-panel";
import { useDisconnect } from "@/features/settings/use-disconnect";
import { useRepoSummary } from "@/features/settings/use-repo-summary";

/**
 * Renders the repository section once the summary has been read.
 * @returns The section, or nothing while the summary is being read.
 */
export const RepositorySection = () => {
  const { summary, loaded } = useRepoSummary();
  const { busy, error, disconnect } = useDisconnect();
  const [confirming, setConfirming] = useState(false);

  if (!loaded) return null;
  return (
    <RepositoryPanel
      summary={summary}
      confirming={confirming}
      busy={busy}
      error={error}
      onAskConfirm={() => setConfirming(true)}
      onCancel={() => setConfirming(false)}
      onDisconnect={() => void disconnect()}
    />
  );
};
