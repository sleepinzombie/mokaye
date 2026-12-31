/**
 * @file The words and the button an open page shows while it is in the Trash.
 */

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";

/**
 * Renders the notice.
 * @param props - The component props.
 * @param props.under - Whether it is there because a page above it is.
 * @param props.onRestore - Called to bring it back.
 * @returns The notice.
 */
export const TrashNotice = ({ under, onRestore }: { under: boolean; onRestore: () => void }) => (
  <Notice
    tone="warning"
    action={
      <Button size="sm" onClick={onRestore}>
        Restore
      </Button>
    }
  >
    {under ? "This page is under a page in the Trash." : "This page is in the Trash."}
  </Notice>
);
