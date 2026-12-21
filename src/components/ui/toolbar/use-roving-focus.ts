/**
 * @file Makes a row of controls one stop in the tab order, with the arrow keys moving between them.
 */

"use client";

import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";

import { nextIndex } from "@/components/ui/toolbar/roving";

/** The controls a toolbar moves between. */
const CONTROLS = "button:not(:disabled), a[href]";

/**
 * Lists the controls inside a toolbar, in reading order.
 * @param root - The toolbar element.
 * @returns Its enabled buttons and links.
 */
const controlsOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(CONTROLS));

/**
 * Gives the toolbar a single tab stop that follows focus, and handles the arrow keys, Home and End.
 * The controls are read from the page each time, because some toolbars add and remove buttons.
 * @returns The ref and the two handlers to put on the toolbar element.
 * @example
 * const { ref, onKeyDown, onFocus } = useRovingFocus<HTMLDivElement>();
 */
export const useRovingFocus = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const active = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const controls = controlsOf(root);
    const stop = active.current && controls.includes(active.current) ? active.current : controls[0];
    for (const control of controls) control.tabIndex = control === stop ? 0 : -1;
  });

  /**
   * Remembers which control has focus, so it is the one that Tab comes back to.
   * @param event - The focus event.
   */
  const onFocus = (event: FocusEvent) => {
    const root = ref.current;
    const target = event.target;
    if (!root || !(target instanceof HTMLElement) || !controlsOf(root).includes(target)) return;
    active.current = target;
    for (const control of controlsOf(root)) control.tabIndex = control === target ? 0 : -1;
  };

  /**
   * Moves focus between the controls for the arrow keys, Home and End.
   * @param event - The key event.
   */
  const onKeyDown = (event: KeyboardEvent) => {
    const root = ref.current;
    if (!root) return;
    const controls = controlsOf(root);
    const current = controls.findIndex((control) => control === document.activeElement);
    const target = current < 0 ? null : nextIndex(event.key, current, controls.length);
    if (target === null) return;
    event.preventDefault();
    controls[target]?.focus();
  };

  return { ref, onFocus, onKeyDown };
};
