/**
 * @file Every button on the editor's toolbar, in order, described as data. Table buttons only show
 * while the cursor is in a table. The toolbar replaces Crepe's floating toolbar and block handles,
 * which are anchored to the page and end up in the wrong place when a phone keyboard scrolls the
 * visible area.
 */

import {
  ArrowDown,
  ArrowUp,
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Bold,
  Code,
  Eraser,
  Heading2,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Redo2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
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

import type { CommandPlugin, ToolbarAction } from "@/components/editor/commands/types";

/**
 * Builds a button that runs one command.
 * @param id - Stable key.
 * @param icon - The icon on the button.
 * @param title - Spoken name.
 * @param plugin - The command to run.
 * @param extra - Optional mark or table-only flag.
 * @returns The button description.
 */
const commandButton = (
  id: string,
  icon: LucideIcon,
  title: string,
  plugin: CommandPlugin,
  extra: Pick<ToolbarAction, "mark" | "tableOnly"> = {},
): ToolbarAction => ({ id, icon, title, behaviour: { type: "command", plugin }, ...extra });

/** Every toolbar button in order. Table buttons only show while the cursor is in a table. */
export const TOOLBAR_ACTIONS: readonly ToolbarAction[] = [
  commandButton("undo", Undo2, "Undo", undoCommand),
  commandButton("redo", Redo2, "Redo", redoCommand),
  commandButton("bold", Bold, "Bold", toggleStrongCommand, { mark: "strong" }),
  commandButton("italic", Italic, "Italic", toggleEmphasisCommand, { mark: "emphasis" }),
  commandButton("code", Code, "Code", toggleInlineCodeCommand, { mark: "inlineCode" }),
  {
    id: "heading",
    icon: Heading2,
    title: "H2, heading 2",
    behaviour: { type: "heading", level: 2 },
  },
  commandButton("paragraph", Pilcrow, "Paragraph", turnIntoTextCommand),
  {
    id: "bullets",
    icon: List,
    title: "Bullet list",
    behaviour: { type: "list", list: "bullet_list", wrap: wrapInBulletListCommand },
  },
  {
    id: "numbers",
    icon: ListOrdered,
    title: "1. Numbered list",
    behaviour: { type: "list", list: "ordered_list", wrap: wrapInOrderedListCommand },
  },
  commandButton("indent", IndentIncrease, "Indent", sinkListItemCommand),
  commandButton("outdent", IndentDecrease, "Outdent", liftListItemCommand),
  {
    id: "move-up",
    icon: ArrowUp,
    title: "Move block up",
    behaviour: { type: "move", direction: -1 },
  },
  {
    id: "move-down",
    icon: ArrowDown,
    title: "Move block down",
    behaviour: { type: "move", direction: 1 },
  },
  commandButton("row", BetweenHorizontalEnd, "Add row below", addRowAfterCommand, {
    tableOnly: true,
  }),
  commandButton("column", BetweenVerticalEnd, "Add column after", addColAfterCommand, {
    tableOnly: true,
  }),
  commandButton("clear", Eraser, "Clear selected cells", deleteSelectedCellsCommand, {
    tableOnly: true,
  }),
];
