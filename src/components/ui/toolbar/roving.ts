/**
 * @file Which control of a toolbar a key moves to. A toolbar is one stop in the tab order, and the
 * arrow keys, Home and End move between its controls.
 */

/**
 * Works out the control that a key moves focus to.
 * @param key - The key that was pressed.
 * @param current - The index of the focused control.
 * @param count - How many controls the toolbar has.
 * @returns The index to focus, or null when the key does not move focus. The arrows wrap around.
 * @example
 * nextIndex("ArrowRight", 4, 5); // 0
 * nextIndex("End", 0, 5); // 4
 */
export const nextIndex = (key: string, current: number, count: number): number | null => {
  if (count === 0) return null;
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count;
    case "ArrowLeft":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
};
