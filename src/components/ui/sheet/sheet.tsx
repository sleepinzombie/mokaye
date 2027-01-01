/**
 * @file A panel over the screen: from the bottom on a phone, at the top right on a wide screen. It is the
 * browser's own dialog, so focus stays inside it, Escape closes it and the screen behind cannot be reached.
 */

"use client";

import { X } from "lucide-react";
import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button/icon-button";

/**
 * Renders a sheet, open for as long as it is on screen.
 * @param props - The component props.
 * @param props.title - The heading.
 * @param props.onClose - Called when it is closed.
 * @param props.children - The content.
 * @returns The sheet.
 * @example
 * {open && <Sheet title="Sync" onClose={close}>...</Sheet>}
 */
export const Sheet = ({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  // A new `onClose` on a later render must not reopen the dialog, which would move focus back to the panel.
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    // The panel itself takes focus, not its first button, so nothing looks chosen before a key is pressed. A sheet
    // that is there to be typed in marks its field.
    (dialog.querySelector<HTMLElement>("[data-autofocus]") ?? dialog).focus();
    /**
     * Closes on a press outside the panel, which lands on the dialog itself and not on what it holds. It is
     * only a shortcut for a pointer: Escape and the close button do the same.
     * @param event - The press.
     */
    const outside = (event: MouseEvent): void => {
      if (event.target === dialog) close();
    };
    dialog.addEventListener("click", outside);
    return () => {
      dialog.removeEventListener("click", outside);
      dialog.close();
      // The dialog is already off the page here, so the browser cannot give focus back by itself.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      tabIndex={-1}
      onCancel={onClose}
      className="bg-popover focus-visible:outline-none! text-foreground border-border backdrop:bg-canvas/70 mx-0 mt-auto mb-(--keyboard-inset,0px) max-h-[min(80dvh,var(--app-height,80dvh))] w-full max-w-none overflow-y-auto rounded-t-(--radius-panel) border shadow-(--shadow-panel) lg:mt-14 lg:mr-4 lg:mb-auto lg:ml-auto lg:w-96 lg:rounded-(--radius-panel)"
    >
      <div className="flex flex-col gap-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 id={heading} className="text-[17px] font-semibold tracking-tight">
            {title}
          </h2>
          <IconButton icon={X} label="Close" compact onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
};
