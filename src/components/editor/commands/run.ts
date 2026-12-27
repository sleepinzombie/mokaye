/**
 * @file Runs what a toolbar button does: one editor command, a list toggle, a heading toggle or a
 * block move. This is the one function that interprets a button's description.
 */

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import {
  liftListItemCommand,
  turnIntoTextCommand,
  wrapInHeadingCommand,
} from "@milkdown/kit/preset/commonmark";
import { callCommand } from "@milkdown/kit/utils";

import { inHeading, inList, viewOf } from "@/components/editor/commands/cursor";
import { moveBlock } from "@/components/editor/commands/move-block";
import type { CommandPlugin, ListName, ToolbarAction } from "@/components/editor/commands/types";

/**
 * Runs an editor command.
 * @param crepe - The editor.
 * @param plugin - The command to run.
 * @param payload - The command's argument, for the commands that take one.
 */
const execute = (crepe: CrepeBuilder, plugin: CommandPlugin, payload?: unknown): void => {
  crepe.editor.action(callCommand(plugin.key, payload as never));
};

/**
 * Handles a list button. Pressing the active list's button takes the item out of its list, one
 * level per lift, until it is a plain paragraph. Pressing the other list's button converts: lift
 * out of the current list, then wrap in the new kind.
 * @param crepe - The editor.
 * @param listName - The list node this button is for.
 * @param wrap - The command that wraps the block in that kind of list.
 */
const toggleList = (crepe: CrepeBuilder, listName: ListName, wrap: CommandPlugin): void => {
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
 * Runs what a toolbar button does.
 * @param crepe - The editor.
 * @param action - The button that was pressed.
 */
export const runAction = (crepe: CrepeBuilder, action: ToolbarAction): void => {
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
