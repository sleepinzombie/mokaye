/**
 * @file Says on a page that two devices changed the same words, and opens the cards that settle it. It is only
 * downloaded for a page that has such a place.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { Sheet } from "@/components/ui/sheet/sheet";
import { ConflictCards } from "@/features/pages/conflict-cards";
import { conflictsIn, type Conflict, type Keep } from "@/lib/merge/settle-conflict";
import { getDatabase } from "@/lib/store/db";
import { deviceName } from "@/lib/sync/device-name";

/**
 * Renders the banner, and the cards while they are open.
 * @param props - The component props.
 * @param props.text - The page as it is now.
 * @param props.onKeep - Called with the conflict as it was shown, its position and what to keep of it.
 * @returns The banner, or nothing when the page has no conflict.
 */
export const ConflictBanner = ({
  text,
  onKeep,
}: {
  text: string;
  onKeep: (conflict: Conflict, at: number, keep: Keep) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState("");
  const conflicts = conflictsIn(text);
  /**
   * Closes the cards.
   */
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    // Without the name, no version is marked as this device's.
    void deviceName(getDatabase()).then(setDevice, () => {});
  }, []);

  if (conflicts.length === 0) return null;
  return (
    <div className="py-3">
      <Notice
        tone="warning"
        action={
          <Button size="sm" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            Choose
          </Button>
        }
      >
        Two devices changed the same words
        {conflicts.length > 1 && `, in ${conflicts.length} spots`}.
      </Notice>
      {open && (
        <Sheet title="Choose what to keep" onClose={close}>
          <ConflictCards
            conflicts={conflicts}
            device={device}
            onKeep={(at, keep) => onKeep(conflicts[at]!, at, keep)}
          />
        </Sheet>
      )}
    </div>
  );
};
