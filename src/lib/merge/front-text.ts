/**
 * @file Merges YAML as text, key by key: a key that did not change keeps its bytes, and only the lines of the
 * keys that changed are taken from the side that changed them.
 */

import { compare, sameJson } from "@/lib/merge/compare";
import { mergeFront } from "@/lib/merge/front";
import { inlineComment, withComment } from "@/lib/merge/key-line";
import { commentsOf, toChunks, type Chunks } from "@/lib/merge/front-chunks";
import { pick } from "@/lib/merge/pick";
import { renderChunk } from "@/lib/merge/render-chunk";

/**
 * Chooses the text of one key, with the comment either side put on its line.
 * @param key - The key.
 * @param value - Its merged value.
 * @param sides - The base, local and remote pieces.
 * @returns The piece.
 */
const chunkOf = (key: string, value: unknown, sides: readonly [Chunks, Chunks, Chunks]) => {
  const [b, l, r] = sides.map((side) => side.chunks.get(key));
  if (l !== undefined && l === r) return l;
  const written = [l, r].filter((chunk) => chunk !== undefined).sort(compare);
  const fits = [l, r].filter((chunk, at) => {
    const side = sides[at + 1]!;
    return chunk !== undefined && sameJson(side.values[key], value);
  }) as string[];
  const changed = fits.filter((chunk) => chunk !== b);
  const [first] = (changed.length > 0 ? changed : fits).sort(compare);
  const chosen = first ?? renderChunk(written[0]!, value);
  // A comment one side added to the line stays on it, unless the other side had taken it off.
  const was = inlineComment(b ?? "");
  const added = written.map(inlineComment).find((comment) => comment !== "" && comment !== was);
  return withComment(chosen, added ?? "");
};

/**
 * Finds the comments the merged block has to keep and does not have, because the lines they sat in were not
 * taken: those either side wrote, and those both sides still have.
 * @param base - The last synced block.
 * @param local - This device's block.
 * @param remote - The other device's block.
 * @param merged - The merged block so far.
 * @returns The comments.
 */
const lostComments = (base: string, local: string, remote: string, merged: string): string[] => {
  const [was, mine, theirs, kept] = [base, local, remote, merged].map(
    (yaml) => new Set(commentsOf(yaml)),
  );
  return [...new Set([...mine!, ...theirs!])].filter(
    (comment) =>
      !kept!.has(comment) && (!was!.has(comment) || (mine!.has(comment) && theirs!.has(comment))),
  );
};

/**
 * Merges three blocks of YAML.
 * @param base - The last synced block.
 * @param local - This device's block.
 * @param remote - The other device's block.
 * @returns The merged block, or `null` when the YAML cannot be merged by key.
 */
export const mergeYamlText = (base: string, local: string, remote: string): string | null => {
  // Only one side touched the block, so it is taken as written.
  if (local === remote || remote === base) return local;
  if (local === base) return remote;
  const [b, l, r] = [base, local, remote].map(toChunks);
  if (!b || !l || !r) return null;
  const values = mergeFront(b.values, l.values, r.values);
  const keys = Object.keys(values);
  let text =
    pick(b.rest, l.rest, r.rest) + keys.map((key) => chunkOf(key, values[key], [b, l, r])).join("");
  const lost = lostComments(base, local, remote, text);
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  text += lost
    .sort(compare)
    .map((comment) => comment + eol)
    .join("");
  const merged = toChunks(text);
  const whole =
    merged !== null &&
    Object.keys(merged.values).length === keys.length &&
    keys.every((key) => sameJson(merged.values[key], values[key]));
  return whole ? text : null;
};
