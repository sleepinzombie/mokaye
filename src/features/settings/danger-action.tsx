/**
 * @file One action in the danger zone: what it does, and a button that asks first. Pressing it once
 * changes the button to Confirm and offers Cancel, so a stray tap cannot do something permanent.
 */

import { Button } from "@/components/ui/button/button";
import type { Confirmable } from "@/features/settings/settings-state";

/**
 * Renders one action that asks for confirmation.
 * @param props - The component props.
 * @param props.title - What the action is.
 * @param props.description - What it does.
 * @param props.ask - The first button's text.
 * @param props.confirm - The confirming button's text.
 * @param props.state - Whether it is asking, and what the buttons do.
 * @param props.disabled - Whether it cannot be done now.
 * @returns The action, to sit inside a list.
 */
export const DangerAction = ({
  title,
  description,
  ask,
  confirm,
  state,
  disabled = false,
}: {
  title: string;
  description: string;
  ask: string;
  confirm: string;
  state: Confirmable;
  disabled?: boolean;
}) => (
  <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[15px]">{title}</span>
      <span className="text-muted-foreground text-[13px]">{description}</span>
    </div>
    <div className="flex shrink-0 gap-2">
      {state.confirming ? (
        <>
          <Button
            variant="destructive"
            size="sm"
            disabled={state.busy || disabled}
            onClick={state.onConfirm}
          >
            {confirm}
          </Button>
          <Button size="sm" disabled={state.busy} onClick={state.onCancel}>
            Cancel
          </Button>
        </>
      ) : (
        <Button size="sm" disabled={disabled} onClick={state.onAsk}>
          {ask}
        </Button>
      )}
    </div>
  </li>
);
