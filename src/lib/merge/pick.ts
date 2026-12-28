/**
 * @file The three-way choice for something that is taken whole.
 */

import { compare } from "@/lib/merge/compare";

/**
 * Takes the side that changed. When both did, one is chosen the same way on every device.
 * @param base - The last synced version.
 * @param local - This device's version.
 * @param remote - The other device's version.
 * @returns The one to keep.
 * @example
 * pick("a", "a", "b"); // "b"
 */
export const pick = (base: string, local: string, remote: string): string => {
  if (local === remote || remote === base) return local;
  if (local === base) return remote;
  return compare(local, remote) <= 0 ? local : remote;
};
