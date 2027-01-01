/**
 * @file What sits at the end of a block menu row on a wide screen: a return-key hint on the selected row,
 * and the block's Markdown shortcut on the others. A phone shows neither.
 */

"use client";

import { CornerDownLeft } from "lucide-react";

/**
 * Renders the end of a row.
 * @param props - The component props.
 * @param props.selected - Whether the row is the selected one.
 * @param props.shortcut - The block's Markdown shortcut, or an empty text when it has none.
 * @returns The hint, or nothing.
 */
export const RowHint = ({ selected, shortcut }: { selected: boolean; shortcut: string }) =>
  selected ? (
    <CornerDownLeft aria-hidden size={14} className="text-primary hidden lg:block" />
  ) : (
    shortcut && (
      <kbd
        aria-hidden
        className="bg-muted text-muted-foreground hidden rounded-md px-1.5 py-0.5 font-mono text-[11px] lg:inline-block"
      >
        {shortcut}
      </kbd>
    )
  );
