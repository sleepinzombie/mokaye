/**
 * @file The list of the Inbox, connected to the notes on this device.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import { Toast } from "@/components/ui/toast/toast";
import { deleteNote, noteDeleted, useJustDeleted } from "@/features/pages/delete-note";
import { InboxView } from "@/features/pages/inbox-view";
import { preparePages } from "@/features/pages/prepare";
import { readInbox, restoreNote, type InboxRow } from "@/lib/pages/inbox";
import { getDatabase, type FileRecord } from "@/lib/store/db";

/**
 * Brings a deleted note back.
 * @param note - The note as it was.
 */
const undo = (note: FileRecord): void => {
  noteDeleted(null);
  void restoreNote(getDatabase(), note);
};

/**
 * Renders the Inbox with the notes on this device.
 * @returns The screen, once they are read.
 */
export const InboxList = () => {
  const [notes, setNotes] = useState<InboxRow[] | null>(null);
  const deleted = useJustDeleted();

  useEffect(() => {
    let stop: (() => void) | undefined;
    let active = true;
    void preparePages().then(() => {
      if (!active) return;
      const subscription = liveQuery(() => readInbox(getDatabase())).subscribe({ next: setNotes });
      stop = subscription.unsubscribe.bind(subscription);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  if (notes === null) return null;
  return (
    <InboxView
      notes={notes}
      onDelete={(path) => void deleteNote(path)}
      toast={
        deleted && (
          <Toast
            message="Note deleted"
            action="Undo"
            onAction={() => undo(deleted)}
            onClose={() => noteDeleted(null)}
          />
        )
      }
    />
  );
};
