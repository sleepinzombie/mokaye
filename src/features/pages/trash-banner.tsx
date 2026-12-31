/**
 * @file Says on an open page that it is in the Trash, with a way to bring it back.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import { restoreOpen } from "@/features/pages/restore-open";
import { TrashNotice } from "@/features/pages/trash-notice";
import type { PageSession } from "@/lib/pages/page-session";
import type { TrashState } from "@/lib/pages/in-trash";
import { trashStateOf } from "@/lib/pages/trash";
import { getDatabase } from "@/lib/store/db";

/**
 * Renders the notice.
 * @param props - The component props.
 * @param props.session - The open page.
 * @returns The notice, or nothing when the page is not in the Trash.
 */
export const TrashBanner = ({ session }: { session: PageSession }) => {
  const [state, setState] = useState<TrashState>(null);

  useEffect(() => {
    const stored = liveQuery(() => trashStateOf(getDatabase(), session.path)).subscribe({
      next: setState,
    });
    return () => stored.unsubscribe();
  }, [session]);

  if (state === null) return null;
  return (
    <TrashNotice under={state === "under"} onRestore={() => void restoreOpen(session, state)} />
  );
};
