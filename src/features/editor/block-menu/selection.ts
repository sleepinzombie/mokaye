/**
 * @file Which row of the block menu a key moves the selection to.
 */

/**
 * Works out the row a key selects.
 * @param key - The key that was pressed.
 * @param current - The row that is selected now.
 * @param count - How many rows there are.
 * @returns The row to select, or null when the key does not move the selection. The arrows wrap around.
 * @example
 * moveSelection("ArrowDown", 10, 11); // 0
 * moveSelection("End", 0, 11); // 10
 */
export const moveSelection = (key: string, current: number, count: number): number | null => {
  if (count === 0) return null;
  switch (key) {
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowUp":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
};
