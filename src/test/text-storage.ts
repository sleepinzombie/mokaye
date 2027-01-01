/**
 * @file A stand-in for the browser's local storage, for tests that run without a browser.
 */

import type { TextStorage } from "@/lib/pages/unsaved";

/**
 * Creates a storage with some values.
 * @param values - What it holds, by key.
 * @returns The storage, and the map behind it for a test to look at.
 */
export const textStorage = (values: Record<string, string> = {}) => {
  const map = new Map(Object.entries(values));
  /**
   * Names the value at a position.
   * @param index - The position.
   * @returns Its key, or `null` past the end.
   */
  const key = (index: number): string | null => [...map.keys()][index] ?? null;
  /**
   * Reads a value.
   * @param name - Its key.
   * @returns The value, or `null` when there is none.
   */
  const getItem = (name: string): string | null => map.get(name) ?? null;
  /**
   * Writes a value.
   * @param name - Its key.
   * @param value - The value.
   */
  const setItem = (name: string, value: string): void => void map.set(name, value);
  /**
   * Removes a value.
   * @param name - Its key.
   */
  const removeItem = (name: string): void => void map.delete(name);

  const storage = { map, key, getItem, setItem, removeItem };
  /**
   * Counts the values.
   * @returns The number of values.
   */
  const get = (): number => map.size;
  Object.defineProperty(storage, "length", { get });
  return storage as typeof storage & TextStorage;
};
