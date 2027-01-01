/**
 * @file Asks before a page is deleted for good, saying what goes and what cannot be got back.
 */

"use client";

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { Sheet } from "@/components/ui/sheet/sheet";
import type { Unsent } from "@/lib/pages/deletion";

const LOSS: Record<Unsent, string> = {
  none: "You cannot undo this in the app. Git history on GitHub still keeps what was published.",
  changes:
    "Changes you have not published will be gone for good. Git history on GitHub keeps only what was published.",
  never: "It was never published, so it will be gone for good.",
};

/**
 * Renders the question.
 * @param props - The component props.
 * @param props.title - The page's title.
 * @param props.subpages - How many pages are under it.
 * @param props.unsent - What of them GitHub does not have.
 * @param props.busy - Whether the delete is under way.
 * @param props.problem - Why the last try did not work.
 * @param props.onDelete - Called to delete.
 * @param props.onClose - Called to keep the page.
 * @returns The sheet.
 */
export const DeleteConfirm = ({
  title,
  subpages,
  unsent,
  busy = false,
  problem,
  onDelete,
  onClose,
}: {
  title: string;
  subpages: number;
  unsent: Unsent;
  busy?: boolean;
  problem?: string;
  onDelete: () => void;
  onClose: () => void;
}) => (
  <Sheet title="Delete permanently?" onClose={onClose}>
    <p className="text-[15px]">
      “{title || "Untitled"}”
      {subpages > 0 && ` and its ${subpages} ${subpages === 1 ? "subpage" : "subpages"}`} will be
      deleted now, on GitHub too.
    </p>
    <p className="text-muted-foreground text-[14px]">{LOSS[unsent]}</p>
    {problem && <Notice tone="danger">{problem}</Notice>}
    <div className="flex flex-col gap-2">
      <Button variant="destructive" busy={busy} onClick={onDelete}>
        Delete permanently
      </Button>
      <Button onClick={onClose}>Cancel</Button>
    </div>
  </Sheet>
);
