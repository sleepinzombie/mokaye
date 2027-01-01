/**
 * @file The few words at the end of the top bar that say where the owner's edits are. Pressing them opens the
 * details.
 */

import { Check, CloudOff, CloudUpload, LoaderCircle, LogIn, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { pillOf, type PillKind, type SyncStatus } from "@/lib/sync/status";

const ICONS = {
  publishing: LoaderCircle,
  "signed-out": LogIn,
  offline: CloudOff,
  attention: TriangleAlert,
  waiting: CloudUpload,
  done: Check,
} satisfies Record<PillKind, unknown>;

/**
 * Renders the pill.
 * @param props - The component props.
 * @param props.status - Where the edits are.
 * @param props.onOpen - Called to show the details.
 * @returns The pill.
 */
export const SyncPill = ({ status, onOpen }: { status: SyncStatus; onOpen: () => void }) => {
  const { kind, label } = pillOf(status);
  const waits = kind === "done" || kind === "publishing" ? 0 : status.waiting.length;
  return (
    <Button
      variant="ghost"
      size="sm"
      shape="round"
      icon={ICONS[kind]}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      {/* A phone's top bar has no room for the words, so it shows the icon and the count. */}
      {waits > 0 && (
        <span aria-hidden className="lg:hidden">
          {waits}
        </span>
      )}
      <span aria-live="polite" className="max-lg:sr-only">
        {label}
      </span>
    </Button>
  );
};
