/**
 * @file Every button on the editor's toolbar, in order, described as data. Table buttons only show
 * while the cursor is in a table. The toolbar replaces Crepe's floating toolbar and block handles,
 * which are anchored to the page and end up in the wrong place when a phone keyboard scrolls the
 * visible area.
 */

import { redoCommand, undoCommand } from "@milkdown/kit/plugin/history";
import {
  liftListItemCommand,
  sinkListItemCommand,
  toggleEmphasisCommand,
  toggleInlineCodeCommand,
  toggleStrongCommand,
  turnIntoTextCommand,
  wrapInBulletListCommand,
  wrapInOrderedListCommand,
} from "@milkdown/kit/preset/commonmark";
import {
  addColAfterCommand,
  addRowAfterCommand,
  deleteSelectedCellsCommand,
} from "@milkdown/kit/preset/gfm";

import type { CommandPlugin, ToolbarAction } from "@/features/editor/commands/types";

/**
 * Builds a button that runs one command.
 * @param id - Stable key.
 * @param label - Text on the button.
 * @param title - Spoken name.
 * @param plugin - The command to run.
 * @param extra - Optional mark or table-only flag.
 * @returns The button description.
 */
const commandButton = (
  id: string,
  label: string,
  title: string,
  plugin: CommandPlugin,
  extra: Pick<ToolbarAction, "mark" | "tableOnly"> = {},
): ToolbarAction => ({ id, label, title, behaviour: { type: "command", plugin }, ...extra });

/** Every toolbar button in order. Table buttons only show while the cursor is in a table. */
export const TOOLBAR_ACTIONS: readonly ToolbarAction[] = [
  commandButton("undo", "↶", "Undo", undoCommand),
  commandButton("redo", "↷", "Redo", redoCommand),
  commandButton("bold", "B", "Bold", toggleStrongCommand, { mark: "strong" }),
  commandButton("italic", "I", "Italic", toggleEmphasisCommand, { mark: "emphasis" }),
  commandButton("code", "</>", "Code", toggleInlineCodeCommand, { mark: "inlineCode" }),
  { id: "heading", label: "H2", title: "H2, heading 2", behaviour: { type: "heading", level: 2 } },
  commandButton("paragraph", "¶", "Paragraph", turnIntoTextCommand),
  {
    id: "bullets",
    label: "•",
    title: "Bullet list",
    behaviour: { type: "list", list: "bullet_list", wrap: wrapInBulletListCommand },
  },
  {
    id: "numbers",
    label: "1.",
    title: "1. Numbered list",
    behaviour: { type: "list", list: "ordered_list", wrap: wrapInOrderedListCommand },
  },
  commandButton("indent", "⇥", "Indent", sinkListItemCommand),
  commandButton("outdent", "⇤", "Outdent", liftListItemCommand),
  { id: "move-up", label: "↑", title: "Move block up", behaviour: { type: "move", direction: -1 } },
  {
    id: "move-down",
    label: "↓",
    title: "Move block down",
    behaviour: { type: "move", direction: 1 },
  },
  commandButton("row", "+Row", "Add row below", addRowAfterCommand, { tableOnly: true }),
  commandButton("column", "+Col", "Add column after", addColAfterCommand, { tableOnly: true }),
  commandButton("clear", "Clear", "Clear selected cells", deleteSelectedCellsCommand, {
    tableOnly: true,
  }),
];
