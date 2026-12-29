/**
 * @file The panel the pill opens, in its sheet. It is loaded when it is first opened.
 */

"use client";

import { SyncPanel } from "@/components/shell/sync-panel";
import { Sheet } from "@/components/ui/sheet/sheet";
import type { SyncControls } from "@/hooks/use-sync-status";

/**
 * Renders the open panel.
 * @param props - The component props.
 * @param props.controls - What the pill knows and can do.
 * @returns The sheet.
 */
export const SyncSheet = ({ controls }: { controls: SyncControls }) => {
  const { status, setOpen, publishAll, check } = controls;
  /**
   * Closes the panel.
   */
  const close = (): void => setOpen(false);
  return (
    <Sheet title="Sync" onClose={close}>
      <SyncPanel status={status} onPublishAll={publishAll} onCheck={check} onLeave={close} />
    </Sheet>
  );
};
