/**
 * @file The actions on the editor's toolbar, and the helpers they share: whether a mark or list is
 * active at the cursor, toggling lists, moving a block and the table operations.
 *
 * Each button is described as data (a command, or a behaviour tag), and {@link runAction} and
 * {@link isActive} interpret it. The toolbar replaces Crepe's floating toolbar and block handles,
 * which are anchored to the page and end up in the wrong place when a phone keyboard scrolls the
 * visible area.
 */

import type { Crepe } from "@milkdown/crepe";
import { editorViewCtx } from "@milkdown/kit/core";
import { redoCommand, undoCommand } from "@milkdown/kit/plugin/history";
import {
  liftListItemCommand,
  sinkListItemCommand,
  toggleEmphasisCommand,
  toggleInlineCodeCommand,
  toggleStrongCommand,
  turnIntoTextCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
  wrapInOrderedListCommand,
} from "@milkdown/kit/preset/commonmark";
import {
  addColAfterCommand,
  addRowAfterCommand,
  deleteSelectedCellsCommand,
} from "@milkdown/kit/preset/gfm";
import { TextSelection, type EditorState } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";
import { callCommand } from "@milkdown/kit/utils";

/**
 * A Milkdown command plugin. Its `key` is only assigned once the editor has started, so it is read
 * when a button is pressed and never when this module loads.
 */
type CommandPlugin = { readonly key: Parameters<typeof callCommand>[0] };

/** The kinds of list the toolbar can toggle. */
type ListName = "bullet_list" | "ordered_list";

/** What pressing a button does. */
type Behaviour =
  /** Runs one editor command. */
  | { type: "command"; plugin: CommandPlugin }
  /** Toggles a list: out of it when active, into it (converting from the other kind) otherwise. */
  | { type: "list"; list: ListName; wrap: CommandPlugin }
  /** Toggles a heading of the given level. */
  | { type: "heading"; level: number }
  /** Moves the block holding the cursor past its neighbour. */
  | { type: "move"; direction: -1 | 1 };

/** One button on the toolbar. */
export type ToolbarAction = {
  /** Stable key, also used for tests. */
  id: string;
  /** Text on the button. */
  label: string;
  /** Spoken name and tooltip. */
  title: string;
  /** What pressing the button does. */
  behaviour: Behaviour;
  /** The mark this button toggles, so it can show as pressed while that mark applies. */
  mark?: string;
  /** Shown only while the cursor is inside a table. */
  tableOnly?: boolean;
};

/**
 * Reads the ProseMirror view out of a created editor.
 * @param crepe - The editor.
 * @returns Its view.
 */
export const viewOf = (crepe: Crepe): EditorView => crepe.editor.ctx.get(editorViewCtx);

/**
 * Runs an editor command.
 * @param crepe - The editor.
 * @param plugin - The command to run.
 * @param payload - The command's argument, for the commands that take one.
 */
const execute = (crepe: Crepe, plugin: CommandPlugin, payload?: unknown): void => {
  crepe.editor.action(callCommand(plugin.key, payload as never));
};

/**
 * Tells whether a mark applies at the cursor, or to the whole selection.
 * @param state - The editor state.
 * @param name - The mark's name in the schema.
 * @returns True when the mark is active.
 */
const hasMark = (state: EditorState, name: string): boolean => {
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
const inList = (state: EditorState, name: ListName): boolean => {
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
const inHeading = (state: EditorState, level: number): boolean => {
  const { parent } = state.selection.$from;
  return parent.type.name === "heading" && parent.attrs.level === level;
};

/**
 * Handles a list button. Pressing the active list's button takes the item out of its list, one
 * level per lift, until it is a plain paragraph. Pressing the other list's button converts: lift
 * out of the current list, then wrap in the new kind.
 * @param crepe - The editor.
 * @param listName - The list node this button is for.
 * @param wrap - The command that wraps the block in that kind of list.
 */
const toggleList = (crepe: Crepe, listName: ListName, wrap: CommandPlugin): void => {
  const other: ListName = listName === "bullet_list" ? "ordered_list" : "bullet_list";
  const wasSame = inList(viewOf(crepe).state, listName);
  for (let i = 0; i < 12; i++) {
    const { state } = viewOf(crepe);
    if (!inList(state, listName) && !inList(state, other)) break;
    execute(crepe, liftListItemCommand);
  }
  if (!wasSame) execute(crepe, wrap);
};

/**
 * Moves the block holding the cursor past its previous or next sibling. Inside a list the unit is
 * the list item; elsewhere it is the top-level block. The cursor stays in the moved block.
 * @param view - The editor view.
 * @param direction - -1 to move up, 1 to move down.
 */
const moveBlock = (view: EditorView, direction: -1 | 1): void => {
  const { state } = view;
  const { $from } = state.selection;
  let depth = 1;
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === "list_item") {
      depth = d;
      break;
    }
  }
  const parent = $from.node(depth - 1);
  const target = $from.index(depth - 1) + direction;
  if (target < 0 || target >= parent.childCount) return;

  const node = $from.node(depth);
  const sibling = parent.child(target);
  const start = $from.before(depth);
  const end = start + node.nodeSize;
  let { tr } = state;
  let position = state.selection.from;
  if (direction === -1) {
    tr = tr.delete(start, end).insert(start - sibling.nodeSize, node);
    position -= sibling.nodeSize;
  } else {
    tr = tr.insert(end + sibling.nodeSize, node).delete(start, end);
    position += sibling.nodeSize;
  }
  tr.setSelection(TextSelection.near(tr.doc.resolve(position)));
  view.dispatch(tr.scrollIntoView());
};

/**
 * Runs what a toolbar button does.
 * @param crepe - The editor.
 * @param action - The button that was pressed.
 */
export const runAction = (crepe: Crepe, action: ToolbarAction): void => {
  const { behaviour } = action;
  switch (behaviour.type) {
    case "command":
      execute(crepe, behaviour.plugin);
      return;
    case "list":
      toggleList(crepe, behaviour.list, behaviour.wrap);
      return;
    case "heading":
      if (inHeading(viewOf(crepe).state, behaviour.level)) execute(crepe, turnIntoTextCommand);
      else execute(crepe, wrapInHeadingCommand, behaviour.level);
      return;
    case "move":
      moveBlock(viewOf(crepe), behaviour.direction);
  }
};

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
  { id: "heading", label: "H2", title: "Heading 2", behaviour: { type: "heading", level: 2 } },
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
    title: "Numbered list",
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
