/**
 * @file A row of controls that is one stop in the tab order: Tab enters it, the arrow keys, Home and
 * End move between its controls, and Tab leaves it. On a narrow screen it scrolls sideways.
 */

"use client";

import type { MouseEvent, PointerEvent, ReactNode } from "react";

import { useRovingFocus } from "@/components/ui/toolbar/use-roving-focus";

/**
 * Stops a press from moving focus, so the keyboard stays open while a control is used.
 * @param event - The press.
 */
const keepFocus = (event: MouseEvent | PointerEvent) => {
  event.preventDefault();
};

/**
 * Renders a toolbar around its controls.
 * @param props - The component props.
 * @param props.label - What the toolbar is for, in words. It is announced when focus enters it.
 * @param props.keepFocus - Whether pressing a control leaves focus where it was, so a keyboard that is
 * open for a text field stays open. Keyboard users still move focus into the toolbar with Tab.
 * @param props.hidden - Whether to take it off the screen while keeping it in the page.
 * @param props.className - Extra classes for the toolbar element, such as its spacing and edges.
 * @param props.children - The controls, usually `IconButton`s.
 * @returns The toolbar.
 * @example
 * <Toolbar label="Formatting" keepFocus>
 *   <IconButton icon={Bold} label="Bold" compact />
 * </Toolbar>
 */
export const Toolbar = ({
  label,
  keepFocus: holdFocus = false,
  hidden = false,
  className = "",
  children,
}: {
  label: string;
  keepFocus?: boolean;
  hidden?: boolean;
  className?: string;
  children: ReactNode;
}) => {
  const { ref, onFocus, onKeyDown } = useRovingFocus<HTMLDivElement>();

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onPointerDown={holdFocus ? keepFocus : undefined}
      onMouseDown={holdFocus ? keepFocus : undefined}
      className={`${hidden ? "hidden" : "flex"} items-center gap-1 overflow-x-auto [scrollbar-width:none] ${className}`}
    >
      {children}
    </div>
  );
};
