/**
 * @file The keyboard for the block menu. Focus stays in the editor, so the menu listens for the keys on
 * the window while it is open: the arrows, Home and End move the selection, Return inserts the selected
 * block and Escape closes the menu.
 */

"use client";

import { useEffect, useState } from "react";

import type { MenuRow } from "@/components/editor/block-menu/block-items";
import { moveSelection } from "@/components/editor/block-menu/selection";

/**
 * Keeps the selected row and handles the keys while the menu is open.
 * @param props - The hook's inputs.
 * @param props.open - Whether the menu is showing.
 * @param props.filter - What was typed after the slash. The selection goes back to the first row when it
 * changes, because the rows are different.
 * @param props.rows - The rows, from the top.
 * @param props.run - Inserts a block.
 * @param props.hide - Closes the menu.
 * @returns The selected row's place, and a function that selects a row, for a pointer that moves over one.
 * @example
 * const { selected, select } = useMenuKeys({ open, filter, rows, run, hide });
 */
export const useMenuKeys = ({
  open,
  filter,
  rows,
  run,
  hide,
}: {
  open: boolean;
  filter: string;
  rows: readonly MenuRow[];
  run: (item: MenuRow["item"]) => void;
  hide: () => void;
}) => {
  const [selected, select] = useState(0);
  const [seenFilter, setSeenFilter] = useState(filter);
  if (seenFilter !== filter) {
    setSeenFilter(filter);
    select(0);
  }
  const current = Math.min(selected, Math.max(0, rows.length - 1));

  useEffect(() => {
    if (!open) return;
    /**
     * Handles one key press before the editor sees it.
     * @param event - The key press.
     */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const target =
        event.key === "Escape" || event.key === "Enter"
          ? null
          : moveSelection(event.key, current, rows.length);
      if (target !== null) select(target);
      else if (event.key === "Escape") hide();
      else if (event.key === "Enter" && rows[current]) run(rows[current].item);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [open, current, rows, run, hide]);

  return { selected: current, select };
};
