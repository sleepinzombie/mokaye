/**
 * @file The formatting toolbar, shown above the keyboard while the editor has focus.
 *
 * It is laid out as the last row of the editor's own column, so when the shell shrinks to the
 * visible area for a keyboard, the toolbar rides on top of it without any positioning code.
 */

"use client";

import type { Crepe } from "@milkdown/crepe";
import type { EditorState } from "@milkdown/kit/prose/state";

import { TOOLBAR_ACTIONS } from "@/features/editor/commands/actions";
import { isActive, isToggle } from "@/features/editor/commands/active";
import { inTable } from "@/features/editor/commands/cursor";
import { runAction } from "@/features/editor/commands/run";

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
  crepe: Crepe | null;
  state: EditorState | null;
  visible: boolean;
}) => {
  if (!crepe || !state) return null;
  const table = inTable(state);

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={`border-border bg-background shrink-0 gap-1 overflow-x-auto border-t px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] ${
        visible ? "flex" : "hidden"
      }`}
    >
      {TOOLBAR_ACTIONS.filter((action) => !action.tableOnly || table).map((action) => {
        const pressed = isActive(state, action);
        return (
          <button
            key={action.id}
            type="button"
            title={action.title}
            aria-label={action.title}
            aria-pressed={isToggle(action) ? pressed : undefined}
            // A tap must not take focus from the editor, or the keyboard would close.
            onPointerDown={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runAction(crepe, action)}
            className={`h-11 min-w-11 shrink-0 rounded-md px-2.5 text-[15px] ${
              pressed ? "bg-primary text-primary-foreground" : "hover:bg-accent"
            }`}
          >
            {action.label}
          </button>
        );
      })}
    </div>
  );
};
