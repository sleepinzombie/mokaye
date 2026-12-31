/**
 * @file The offer to undo a move to the Trash. It is loaded when there is one to make.
 */

"use client";

import { Toast } from "@/components/ui/toast/toast";
import { noteTrashed, type Trashed } from "@/features/pages/just-trashed";
import { restorePage } from "@/lib/pages/trash";
import { getDatabase } from "@/lib/store/db";

/**
 * Renders the message.
 * @param props - The component props.
 * @param props.trashed - The page that was just moved.
 * @returns The message.
 */
export const TrashToast = ({ trashed }: { trashed: Trashed }) => {
  /**
   * Brings the page back.
   */
  const undo = (): void => {
    noteTrashed(null);
    void restorePage(getDatabase(), trashed.id);
  };

  return (
    <Toast
      message={`Moved “${trashed.title || "Untitled"}” to Trash`}
      action="Undo"
      onAction={undo}
      onClose={() => noteTrashed(null)}
    />
  );
};
