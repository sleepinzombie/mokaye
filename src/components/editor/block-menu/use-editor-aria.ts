/**
 * @file Tells assistive technology that the editor has a list of blocks open next to it and which one is
 * selected. Focus stays in the editor, so the selected block is named with `aria-activedescendant`.
 */

"use client";

import { editorViewCtx } from "@milkdown/kit/core";
import type { Ctx } from "@milkdown/kit/ctx";
import { useEffect } from "react";

/** The id of the list of blocks. */
export const LIST_ID = "mokaye-block-menu";

/**
 * Gives a block row an id that the editor can point at.
 * @param key - The block's key.
 * @returns The id.
 */
export const optionId = (key: string): string => `mokaye-block-${key}`;

/**
 * Marks the editor as owning an open list of blocks while the menu is showing, and points at the selected
 * one. The marks are taken off again when the menu closes.
 * @param ctx - The editor's context, from which its element is found.
 * @param open - Whether the menu is showing.
 * @param selectedKey - The key of the selected block, or undefined when there is none.
 */
export const useEditorAria = (ctx: Ctx, open: boolean, selectedKey: string | undefined): void => {
  useEffect(() => {
    if (!open) return;
    const editor = ctx.get(editorViewCtx).dom;
    editor.setAttribute("aria-haspopup", "listbox");
    editor.setAttribute("aria-controls", LIST_ID);
    return () => {
      for (const name of ["aria-haspopup", "aria-controls", "aria-activedescendant"]) {
        editor.removeAttribute(name);
      }
    };
  }, [ctx, open]);

  useEffect(() => {
    if (!open) return;
    const editor = ctx.get(editorViewCtx).dom;
    if (selectedKey) editor.setAttribute("aria-activedescendant", optionId(selectedKey));
    else editor.removeAttribute("aria-activedescendant");
  }, [ctx, open, selectedKey]);
};
