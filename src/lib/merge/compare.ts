/**
 * @file Orderings that do not depend on the device. Two devices merging the same pair of versions
 * must break every tie the same way, so every choice between two values goes through one of these.
 */

/**
 * Orders two strings.
 * @param x - One string.
 * @param y - The other string.
 * @returns A negative, zero or positive number.
 * @example
 * compare("a", "b"); // -1
 */
export const compare = (x: string, y: string): number => (x < y ? -1 : x > y ? 1 : 0);

/**
 * Orders two values by their JSON form, so ties break the same way on every device.
 * @param a - One value.
 * @param b - The other value.
 * @returns A negative, zero or positive number.
 * @example
 * ["b", "a"].sort(byJson); // ["a", "b"]
 */
export const byJson = (a: unknown, b: unknown): number =>
  compare(JSON.stringify(a), JSON.stringify(b));

/**
 * Tells whether two values have the same JSON form.
 * @param a - One value.
 * @param b - The other value.
 * @returns Whether they serialise the same.
 */
export const sameJson = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
