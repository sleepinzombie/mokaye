/**
 * @file A short message about something just done, with a way to take it back. It sits at the foot of its screen, in
 * the flow, so it is above the bottom bar and the keyboard without being positioned over anything.
 */

import { X } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { IconButton } from "@/components/ui/icon-button/icon-button";

/**
 * Renders the message.
 * @param props - The component props.
 * @param props.message - What happened.
 * @param props.action - The word on the button that acts on it.
 * @param props.onAction - Called when it is pressed.
 * @param props.onClose - Called to put the message away.
 * @returns The bar.
 * @example
 * <Toast message="Moved to Trash" action="Undo" onAction={restore} onClose={dismiss} />
 */
export const Toast = ({
  message,
  action,
  onAction,
  onClose,
}: {
  message: string;
  action: string;
  onAction: () => void;
  onClose: () => void;
}) => (
  <div className="border-border bg-popover mx-auto my-2 flex w-[calc(100%-1.5rem)] max-w-md shrink-0 items-center gap-1 rounded-md border py-1 pr-1 pl-3 shadow-(--shadow-panel)">
    <p role="status" className="min-w-0 flex-1 truncate text-[15px]">
      {message}
    </p>
    <Button variant="ghost" size="sm" onClick={onAction}>
      {action}
    </Button>
    <IconButton icon={X} label="Dismiss" compact onClick={onClose} />
  </div>
);
