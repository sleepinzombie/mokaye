/**
 * @file The Inbox: the note the address asks for, or the list of notes.
 */

"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { InboxList } from "@/features/pages/inbox-list";
import { OpenNote } from "@/features/pages/open-note";
import { preparePages } from "@/features/pages/prepare";
import { findNote } from "@/lib/pages/inbox";
import { getDatabase } from "@/lib/store/db";

/** What was found for an id. */
type Found = { id: string; note: Awaited<ReturnType<typeof findNote>> };

/**
 * Looks up the note asked for and shows it. A note that is not on this device shows the list.
 * @returns The screen, empty for the moment it takes to read the note.
 */
export const InboxScreen = () => {
  const id = useSearchParams().get("id");
  const [found, setFound] = useState<Found | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void preparePages()
      .then(() => findNote(getDatabase(), id))
      .then((note) => {
        if (active) setFound({ id, note });
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (!id) return <InboxList />;
  if (found?.id !== id) return null;
  return found.note ? <OpenNote key={found.note.path} note={found.note} /> : <InboxList />;
};
