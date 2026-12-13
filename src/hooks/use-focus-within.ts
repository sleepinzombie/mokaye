/**
 * @file Tells whether focus is somewhere inside an element, so a screen can show something, such as
 * a toolbar, only while the user is working in that element.
 */

"use client";

import { useRef, useState, type FocusEvent } from "react";

/**
 * Tracks whether focus is inside an element or any of its descendants. Moving focus from one
 * descendant to another does not count as leaving.
 * @returns The ref to put on the element, whether focus is inside it, and the two handlers to put
 * on the same element.
 * @example
 * const { ref, focused, onFocus, onBlur } = useFocusWithin<HTMLDivElement>();
 * // <div ref={ref} onFocus={onFocus} onBlur={onBlur}>{focused && <Toolbar />}</div>
 */
export const useFocusWithin = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [focused, setFocused] = useState(false);

  /**
   * Marks focus as inside when it lands on the element or a descendant.
   */
  const onFocus = () => {
    setFocused(true);
  };

  /**
   * Marks focus as outside when it moves to something that is not inside the element.
   * @param event - The blur event, whose `relatedTarget` is where focus went.
   */
  const onBlur = (event: FocusEvent) => {
    if (!ref.current?.contains(event.relatedTarget)) setFocused(false);
  };

  return { ref, focused, onFocus, onBlur };
};
