/**
 * @file Which toolbar buttons are toggles, and which of them should look pressed at the cursor.
 */

import type { EditorState } from "@milkdown/kit/prose/state";

import { hasMark, inHeading, inList } from "@/components/editor/commands/cursor";
import type { ToolbarAction } from "@/components/editor/commands/types";

/**
 * Tells whether a button is a toggle, so it can expose a pressed state.
 * @param action - The button.
 * @returns True for marks, lists and headings.
 */
export const isToggle = (action: ToolbarAction): boolean =>
  action.mark !== undefined ||
  action.behaviour.type === "list" ||
  action.behaviour.type === "heading";

/**
 * Tells whether a toggle button should look pressed at the cursor.
 * @param state - The editor state.
 * @param action - The button.
 * @returns True when the formatting the button controls applies here.
 */
export const isActive = (state: EditorState, action: ToolbarAction): boolean => {
  if (action.mark !== undefined) return hasMark(state, action.mark);
  const { behaviour } = action;
  if (behaviour.type === "list") return inList(state, behaviour.list);
  if (behaviour.type === "heading") return inHeading(state, behaviour.level);
  return false;
};
