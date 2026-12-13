/**
 * @file Merges the Markdown bodies of three versions of a page, line by line, with a word-level
 * second chance. A region that still cannot be combined keeps both versions between conflict
 * markers, in an order both devices agree on, so nothing is dropped and the result is symmetric.
 */

import { diff3Merge } from "node-diff3";

import { compare } from "@/lib/merge/compare";
import { marker } from "@/lib/merge/conflicts";
import type { BodyResult, Meta } from "@/lib/merge/types";
import { mergeWords } from "@/lib/merge/words";

/**
 * Writes one conflicting region as two sides between conflict markers, ordered by who wrote them
 * and then by their text, so both devices write the same bytes.
 * @param localMeta - Who wrote the local lines.
 * @param remoteMeta - Who wrote the remote lines.
 * @param local - This device's lines.
 * @param remote - The other device's lines.
 * @returns The lines of the conflict block.
 */
const conflictBlock = (
  localMeta: Meta,
  remoteMeta: Meta,
  local: string[],
  remote: string[],
): string[] => {
  const sides = [
    { meta: localMeta, lines: local },
    { meta: remoteMeta, lines: remote },
  ].sort((x, y) =>
    compare(
      `${x.meta.device}\u0000${x.meta.at}\u0000${x.lines.join("\n")}`,
      `${y.meta.device}\u0000${y.meta.at}\u0000${y.lines.join("\n")}`,
    ),
  );
  const [first, second] = sides;
  if (!first || !second) return [];
  return [
    marker("conflict", first.meta),
    ...first.lines,
    marker("conflict-other", second.meta),
    ...second.lines,
    marker("conflict-end"),
  ];
};

/**
 * Merges the bodies of three versions of a file.
 * @param base - The body in the last synced version.
 * @param local - This device's body.
 * @param remote - The other device's body.
 * @param localMeta - Who wrote the local body.
 * @param remoteMeta - Who wrote the remote body.
 * @returns The merged body and the number of conflict regions left in it.
 */
export const mergeBody = (
  base: string,
  local: string,
  remote: string,
  localMeta: Meta,
  remoteMeta: Meta,
): BodyResult => {
  const chunks = diff3Merge(local.split("\n"), base.split("\n"), remote.split("\n"), {
    excludeFalseConflicts: true,
  });
  const out: string[] = [];
  let conflicts = 0;
  for (const chunk of chunks) {
    if (chunk.ok) {
      out.push(...chunk.ok);
      continue;
    }
    const { a, o, b } = chunk.conflict ?? { a: [], o: [], b: [] };
    if (o.length === 0) {
      // Both sides inserted at the same spot and neither removed anything: keep both, in a fixed order.
      const pair = [a, b].sort((x, y) => compare(x.join("\n"), y.join("\n")));
      out.push(...(pair[0] ?? []), ...(pair[1] ?? []));
      continue;
    }
    const words =
      a.length > 0 && b.length > 0 ? mergeWords(o.join("\n"), a.join("\n"), b.join("\n")) : null;
    if (words !== null) {
      out.push(...words.split("\n"));
      continue;
    }
    conflicts++;
    out.push(...conflictBlock(localMeta, remoteMeta, a, b));
  }
  return { text: out.join("\n"), conflicts };
};
