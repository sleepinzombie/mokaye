/**
 * @file One row of the block menu: the block's icon in a tile, its name and a line about it, and on a
 * wide screen its Markdown shortcut, or a return-key hint while it is the selected row.
 */

"use client";

import { useEffect, useRef } from "react";

import type { MenuRow } from "@/components/editor/block-menu/block-items";
import { RowHint } from "@/components/editor/block-menu/row-hint";
import { optionId } from "@/components/editor/block-menu/use-editor-aria";

/**
 * Renders one block of the menu. A press on it does not take focus from the editor, so the on-screen
 * keyboard stays open.
 * @param props - The component props.
 * @param props.row - The block.
 * @param props.selected - Whether it is the selected row.
 * @param props.onPick - Called when it is chosen.
 * @param props.onHover - Called when a pointer moves over it.
 * @returns The row.
 */
export const MenuRowItem = ({
  row,
  selected,
  onPick,
  onHover,
}: {
  row: MenuRow;
  selected: boolean;
  onPick: () => void;
  onHover: () => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const Icon = row.icon;

  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <div
      ref={ref}
      id={optionId(row.key)}
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onPick();
      }}
      onPointerDown={(event) => event.preventDefault()}
      onPointerMove={onHover}
      onClick={onPick}
      className={`flex h-14 cursor-pointer items-center gap-3 rounded-[10px] px-2.5 lg:h-[52px] ${
        selected ? "bg-accent" : ""
      }`}
    >
      <span
        aria-hidden
        className={`flex size-9 shrink-0 items-center justify-center rounded-[9px] lg:size-[34px] ${
          selected ? "bg-primary-subtle text-primary" : "bg-muted text-muted-foreground"
        }`}
      >
        <Icon size={17} strokeWidth={1.75} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-foreground text-[14px] leading-tight font-medium">{row.label}</span>
        {row.description && (
          <span className="text-muted-foreground truncate text-[12px] leading-snug">
            {row.description}
          </span>
        )}
      </span>
      <RowHint selected={selected} shortcut={row.shortcut} />
    </div>
  );
};
