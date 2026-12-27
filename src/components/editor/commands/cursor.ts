/**
 * @file Questions about where the cursor is: whether a mark applies, whether it sits in a list, a
 * table or a heading, and how to read the ProseMirror view out of a created editor. The toolbar
 * uses the answers to show which buttons are pressed and which are relevant.
 */

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import { editorViewCtx } from "@milkdown/kit/core";
import type { EditorState } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";

import type { ListName } from "@/components/editor/commands/types";

/**
 * Reads the ProseMirror view out of a created editor.
 * @param crepe - The editor.
 * @returns Its view.
 */
export const viewOf = (crepe: CrepeBuilder): EditorView => crepe.editor.ctx.get(editorViewCtx);

/**
 * Tells whether a mark applies at the cursor, or to the whole selection.
 * @param state - The editor state.
 * @param name - The mark's name in the schema.
 * @returns True when the mark is active.
 */
export const hasMark = (state: EditorState, name: string): boolean => {
  const { from, to, empty, $from } = state.selection;
  const type = state.schema.marks[name];
  if (!type) return false;
  return empty
    ? Boolean(type.isInSet(state.storedMarks ?? $from.marks()))
    : state.doc.rangeHasMark(from, to, type);
};

/**
 * Tells whether the cursor sits inside a list of the given kind.
 * @param state - The editor state.
 * @param name - The list node's name in the schema.
 * @returns True when an ancestor is that list.
 */
export const inList = (state: EditorState, name: ListName): boolean => {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    if ($from.node(depth).type.name === name) return true;
  }
  return false;
};

/**
 * Tells whether the cursor sits inside a table.
 * @param state - The editor state.
 * @returns True when an ancestor is part of a table.
 */
export const inTable = (state: EditorState): boolean => {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    if ($from.node(depth).type.name.startsWith("table")) return true;
  }
  return false;
};

/**
 * Tells whether the cursor sits in a heading of the given level.
 * @param state - The editor state.
 * @param level - The heading level.
 * @returns True when the cursor's block is that heading.
 */
export const inHeading = (state: EditorState, level: number): boolean => {
  const { parent } = state.selection.$from;
  return parent.type.name === "heading" && parent.attrs.level === level;
};
