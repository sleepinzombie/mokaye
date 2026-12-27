/**
 * @file Hands Crepe's block menu over to ours. Crepe still decides when the menu opens, where it sits, which
 * blocks match what was typed and what choosing one does; it asks this renderer to draw them.
 */

import type {
  SlashMenuRenderContext,
  SlashMenuRenderer,
  SlashMenuState,
} from "@milkdown/crepe/feature/block-edit";
import { createRoot } from "react-dom/client";

import { SlashMenu } from "@/components/editor/block-menu/slash-menu";

/**
 * Draws the block menu into the container Crepe provides.
 * @param context - What Crepe gives: the container, the editor's context, and how to insert a block or
 * close the menu.
 * @returns The renderer Crepe calls when the menu changes, and when the editor is destroyed.
 */
export const renderBlockMenu = (context: SlashMenuRenderContext): SlashMenuRenderer => {
  const root = createRoot(context.container);

  /**
   * Draws the menu for what Crepe says it should show now.
   * @param state - Whether the menu is showing, what was typed and the matching blocks.
   */
  const update = (state: SlashMenuState): void => {
    root.render(
      <SlashMenu state={state} ctx={context.ctx} run={context.run} hide={context.hide} />,
    );
  };

  /**
   * Removes the menu. It waits a moment, because the editor can be destroyed while React is drawing.
   */
  const destroy = (): void => {
    setTimeout(() => root.unmount(), 0);
  };

  return { update, destroy };
};
