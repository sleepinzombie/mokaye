/**
 * @file The pill in the top bar together with the panel it opens.
 */

"use client";

import { LazySyncSheet } from "@/components/shell/lazy-sync";
import { SyncPill } from "@/components/shell/sync-pill";
import { useSyncStatus } from "@/hooks/use-sync-status";

/**
 * Renders the pill, and the panel while it is open.
 * @returns The pill, or nothing until the state is known.
 */
export const SyncIndicator = () => {
  const controls = useSyncStatus();
  if (!controls) return null;
  return (
    <>
      <SyncPill status={controls.status} onOpen={() => controls.setOpen(true)} />
      {controls.open && <LazySyncSheet controls={controls} />}
    </>
  );
};
