/**
 * @file Merges the Markdown bodies of three versions of a page, line by line, with a word-level
 * second chance. A region that still cannot be combined keeps both versions between conflict
 * markers, so nothing is dropped and the result is symmetric.
 */

import { diff3Merge } from "node-diff3";

import { compare } from "@/lib/merge/compare";
import { clashVersions, conflictBlock, isRegion, toUnits } from "@/lib/merge/regions";
import type { BodyResult, Meta } from "@/lib/merge/types";
import { mergeWords } from "@/lib/merge/words";

/**
 * Says who wrote a version, as a conflict marker does.
 * @param meta - The writer.
 * @returns The marker's attributes.
 */
const byline = (meta: Meta): string =>
  `device=${JSON.stringify(meta.device)} at=${JSON.stringify(meta.at)}`;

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
  const chunks = diff3Merge(toUnits(local), toUnits(base), toUnits(remote), {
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
    // Words are never merged across a region, which has to stay whole.
    const whole = [a, o, b].some((side) => side.some(isRegion));
    const words =
      !whole && a.length > 0 && b.length > 0
        ? mergeWords(o.join("\n"), a.join("\n"), b.join("\n"))
        : null;
    if (words !== null) {
      out.push(...words.split("\n"));
      continue;
    }
    const block = conflictBlock(
      clashVersions(o, [
        { by: byline(localMeta), units: a },
        { by: byline(remoteMeta), units: b },
      ]),
    );
    if (block.some((line) => line.startsWith("<!-- mokaye:conflict "))) conflicts++;
    out.push(...block);
  }
  return { text: out.join("\n"), conflicts };
};
