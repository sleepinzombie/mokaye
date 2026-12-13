/**
 * @file The second chance for a body region that conflicts line by line: merging it word by word, so
 * two edits to different words of one paragraph combine and only edits to the same words conflict.
 */

import { diff3Merge } from "node-diff3";

import { compare } from "@/lib/merge/compare";

/**
 * Tells whether `prefix` is the start of `list`.
 * @param list - The tokens to look in.
 * @param prefix - The tokens to look for.
 * @returns True when `list` starts with `prefix`.
 */
const startsWith = (list: string[], prefix: string[]): boolean =>
  prefix.length <= list.length && prefix.every((token, i) => list[i] === token);

/**
 * Tells whether `suffix` is the end of `list`.
 * @param list - The tokens to look in.
 * @param suffix - The tokens to look for.
 * @returns True when `list` ends with `suffix`.
 */
const endsWith = (list: string[], suffix: string[]): boolean =>
  suffix.length <= list.length &&
  suffix.every((token, i) => list[list.length - suffix.length + i] === token);

/**
 * Combines a changed side with a side that only added text around the original.
 * @param original - The tokens in the last synced version.
 * @param changed - The side that changed the words.
 * @param added - The side that kept them and added text.
 * @returns The combined tokens, or null when `added` is not the original plus an addition.
 */
const combine = (original: string[], changed: string[], added: string[]): string[] | null => {
  if (startsWith(added, original)) return [...changed, ...added.slice(original.length)];
  if (endsWith(added, original)) {
    return [...added.slice(0, added.length - original.length), ...changed];
  }
  return null;
};

/**
 * Merges a region where one side changed the words and the other only added text at its start or
 * end, for example a typo fix next to a new sentence. Both edits fit: take the change and the addition.
 * @param original - The tokens in the last synced version.
 * @param a - One side's tokens.
 * @param b - The other side's tokens.
 * @returns The merged tokens, or null when the edits overlap.
 */
const edgeMerge = (original: string[], a: string[], b: string[]): string[] | null =>
  combine(original, a, b) ?? combine(original, b, a);

/**
 * Splits text into words and the whitespace between them, so joining the tokens restores it.
 * @param text - The text to split.
 * @returns The tokens in order.
 */
const tokens = (text: string): string[] => text.split(/(\s+)/).filter((token) => token !== "");

/**
 * Merges a conflicting region word by word. Two edits to different words of the same paragraph
 * combine cleanly; edits to the same words still conflict. Insertions at the same spot are both
 * kept, in a fixed order.
 * @param base - The region in the last synced version.
 * @param local - This device's region.
 * @param remote - The other device's region.
 * @returns The merged text, or null when the words themselves conflict.
 * @example
 * mergeWords("a b c", "A b c", "a b C"); // "A b C"
 */
export const mergeWords = (base: string, local: string, remote: string): string | null => {
  const chunks = diff3Merge(tokens(local), tokens(base), tokens(remote), {
    excludeFalseConflicts: true,
  });
  const out: string[] = [];
  for (const chunk of chunks) {
    if (chunk.ok) {
      out.push(...chunk.ok);
      continue;
    }
    const { a, o, b } = chunk.conflict ?? { a: [], o: [], b: [] };
    if (o.length > 0) {
      const edge = edgeMerge(o, a, b);
      if (edge === null) return null;
      out.push(...edge);
      continue;
    }
    out.push(...[a.join(""), b.join("")].sort(compare));
  }
  return out.join("");
};
