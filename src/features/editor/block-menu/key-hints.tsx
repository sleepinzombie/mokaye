/**
 * @file The keyboard hints along the bottom of the block menu on a wide screen.
 */

"use client";

import { ArrowDown, ArrowUp, CornerDownLeft } from "lucide-react";

/**
 * Renders the keyboard hints along the bottom of the popover on a wide screen.
 * @returns The hints.
 */
export const KeyHints = () => {
  const key = "bg-muted inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px]";
  return (
    <div
      aria-hidden
      className="border-border text-muted-foreground hidden gap-3.5 border-t px-3.5 py-2 text-[12px] lg:flex"
    >
      <span className="flex items-center gap-1">
        <kbd className={key}>
          <ArrowUp size={11} />
        </kbd>
        <kbd className={key}>
          <ArrowDown size={11} />
        </kbd>
        Move
      </span>
      <span className="flex items-center gap-1">
        <kbd className={key}>
          <CornerDownLeft size={11} />
        </kbd>
        Insert
      </span>
      <span className="flex items-center gap-1">
        <kbd className={key}>Esc</kbd>
        Close
      </span>
    </div>
  );
};
