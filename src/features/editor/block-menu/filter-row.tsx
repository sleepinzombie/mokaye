/**
 * @file The filter row at the top of the block menu.
 */

"use client";

import { Search } from "lucide-react";

/**
 * Renders the filter row. It shows what has been typed after the slash, which lives in the page, and is
 * hidden from assistive technology because the page text is already read there.
 * @param props - The component props.
 * @param props.filter - What was typed after the slash.
 * @returns The row.
 */
export const FilterRow = ({ filter }: { filter: string }) => (
  <div
    aria-hidden
    className="border-border text-muted-foreground flex h-11 items-center gap-2 border-b px-3.5"
  >
    <Search size={16} strokeWidth={1.75} />
    <span className="bg-primary-subtle text-primary rounded-md px-1.5 py-0.5 font-mono text-[12px]">
      /
    </span>
    <span className={filter ? "text-foreground text-[14px]" : "text-[14px]"}>
      {filter || "Filter blocks"}
    </span>
  </div>
);
