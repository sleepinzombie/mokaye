/**
 * @file The shapes the toolbar's commands are described with: a button, and what pressing it does.
 * Buttons are data, so one function can interpret all of them instead of each button carrying its
 * own handler.
 */

import type { LucideIcon } from "lucide-react";
import type { callCommand } from "@milkdown/kit/utils";

/**
 * A Milkdown command plugin. Its `key` is only assigned once the editor has started, so it is read
 * when a button is pressed and never when this module loads.
 */
export type CommandPlugin = { readonly key: Parameters<typeof callCommand>[0] };

/** The kinds of list the toolbar can toggle. */
export type ListName = "bullet_list" | "ordered_list";

/** What pressing a button does. */
export type Behaviour =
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
  /** The icon on the button. */
  icon: LucideIcon;
  /** Spoken name and tooltip. */
  title: string;
  /** What pressing the button does. */
  behaviour: Behaviour;
  /** The mark this button toggles, so it can show as pressed while that mark applies. */
  mark?: string;
  /** Shown only while the cursor is inside a table. */
  tableOnly?: boolean;
};
