/**
 * @file The scrolling list of the block menu: the sections of blocks, each with its heading.
 */

"use client";

import type { RefObject } from "react";

import type { MenuRow, MenuSection } from "@/components/editor/block-menu/block-items";
import { MenuRowItem } from "@/components/editor/block-menu/menu-row";
import { LIST_ID } from "@/components/editor/block-menu/use-editor-aria";

/**
 * Renders the list of blocks.
 * @param props - The component props.
 * @param props.listRef - The list element, which the section chips scroll.
 * @param props.sections - The sections, with their rows.
 * @param props.selected - The place of the selected row.
 * @param props.onSelect - Called with the place of the row a pointer moves over.
 * @param props.onPick - Called with the block that was chosen.
 * @returns The list.
 */
export const MenuList = ({
  listRef,
  sections,
  selected,
  onSelect,
  onPick,
}: {
  listRef: RefObject<HTMLDivElement | null>;
  sections: readonly MenuSection[];
  selected: number;
  onSelect: (position: number) => void;
  onPick: (item: MenuRow["item"]) => void;
}) => (
  <div
    ref={listRef}
    id={LIST_ID}
    role="listbox"
    aria-label="Insert a block"
    className="relative min-h-0 flex-1 overflow-y-auto px-2 pb-2"
  >
    {sections.map((section) => (
      <div key={section.key} role="group" aria-label={section.label}>
        <div
          data-section={section.key}
          aria-hidden
          className="text-muted-foreground px-2.5 pt-3 pb-1 text-[11px] font-semibold tracking-[0.07em] uppercase"
        >
          {section.label}
        </div>
        {section.rows.map((row) => (
          <MenuRowItem
            key={row.key}
            row={row}
            selected={row.position === selected}
            onPick={() => onPick(row.item)}
            onHover={() => onSelect(row.position)}
          />
        ))}
      </div>
    ))}
  </div>
);
