/**
 * @file The block menu that opens when `/` is typed on an empty line: a filter row, one list of blocks in
 * sections, and keyboard hints on a wide screen or section chips on a phone. Crepe finds the blocks that
 * match what was typed and runs the one that is chosen; this draws them and handles the keyboard.
 */

"use client";

import type { SlashMenuState } from "@milkdown/crepe/feature/block-edit";
import type { Ctx } from "@milkdown/kit/ctx";
import { useRef, useState } from "react";

import { arrangeBlocks, type SectionKey } from "@/components/editor/block-menu/block-items";
import { FilterRow } from "@/components/editor/block-menu/filter-row";
import { KeyHints } from "@/components/editor/block-menu/key-hints";
import { MenuList } from "@/components/editor/block-menu/menu-list";
import { SectionChips } from "@/components/editor/block-menu/section-chips";
import { useEditorAria } from "@/components/editor/block-menu/use-editor-aria";
import { useMenuKeys } from "@/components/editor/block-menu/use-menu-keys";

/**
 * Renders the block menu, or nothing while it is closed.
 * @param props - The component props.
 * @param props.state - What Crepe gives: whether the menu is showing, what was typed and the blocks.
 * @param props.ctx - The editor's context.
 * @param props.run - Inserts a block.
 * @param props.hide - Closes the menu.
 * @returns The menu.
 */
export const SlashMenu = ({
  state,
  ctx,
  run,
  hide,
}: {
  state: SlashMenuState;
  ctx: Ctx;
  run: (item: SlashMenuState["groups"][number]["items"][number]) => void;
  hide: () => void;
}) => {
  const sections = arrangeBlocks(state.groups);
  const rows = sections.flatMap((section) => section.rows);
  const { selected, select } = useMenuKeys({
    open: state.show,
    filter: state.filter,
    rows,
    run,
    hide,
  });
  useEditorAria(ctx, state.show, rows[selected]?.key);
  const listRef = useRef<HTMLDivElement>(null);
  const [jumped, setJumped] = useState<SectionKey | "all">("all");

  if (!state.show) return null;

  /**
   * Scrolls the list to the start of a section, or to the top.
   * @param key - The section's key, or "all".
   */
  const jump = (key: SectionKey | "all") => {
    setJumped(key);
    const list = listRef.current;
    const heading = list?.querySelector<HTMLElement>(`[data-section="${key}"]`);
    list?.scrollTo({ top: key === "all" ? 0 : (heading?.offsetTop ?? 0) - list.offsetTop });
  };

  return (
    <div className="flex max-h-[min(28rem,60dvh)] flex-col">
      <FilterRow filter={state.filter} />
      <SectionChips active={jumped} available={sections.map((s) => s.key)} onJump={jump} />
      <MenuList
        listRef={listRef}
        sections={sections}
        selected={selected}
        onSelect={select}
        onPick={run}
      />
      <KeyHints />
      <p role="status" className="sr-only">
        {rows.length} {rows.length === 1 ? "block" : "blocks"} to insert
      </p>
    </div>
  );
};
