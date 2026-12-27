/**
 * @file The formatting toolbar, shown above the keyboard while the editor has focus.
 *
 * It is laid out as the last row of the editor's own column, so when the shell shrinks to the
 * visible area for a keyboard, the toolbar rides on top of it without any positioning code.
 */

"use client";

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import type { EditorState } from "@milkdown/kit/prose/state";

import { IconButton } from "@/components/ui/icon-button/icon-button";
import { Toolbar as UiToolbar } from "@/components/ui/toolbar/toolbar";
import { TOOLBAR_ACTIONS } from "@/components/editor/commands/actions";
import { isActive, isToggle } from "@/components/editor/commands/active";
import { inTable } from "@/components/editor/commands/cursor";
import { runAction } from "@/components/editor/commands/run";

/**
 * Renders the toolbar.
 * @param props - The component props.
 * @param props.crepe - The created editor, or null while it is loading.
 * @param props.state - The editor's latest state, so the buttons can show what is active.
 * @param props.visible - Whether the editor has focus.
 * @returns The toolbar, or nothing before the editor exists.
 */
export const Toolbar = ({
  crepe,
  state,
  visible,
}: {
  crepe: CrepeBuilder | null;
  state: EditorState | null;
  visible: boolean;
}) => {
  if (!crepe || !state) return null;
  const table = inTable(state);

  return (
    <UiToolbar
      label="Formatting"
      keepFocus
      hidden={!visible}
      className="border-border bg-background shrink-0 border-t px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
    >
      {TOOLBAR_ACTIONS.filter((action) => !action.tableOnly || table).map((action) => (
        <IconButton
          key={action.id}
          icon={action.icon}
          label={action.title}
          pressed={isToggle(action) ? isActive(state, action) : undefined}
          onClick={() => runAction(crepe, action)}
        />
      ))}
    </UiToolbar>
  );
};
