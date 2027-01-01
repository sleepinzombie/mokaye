/**
 * @file Merges a YAML file, which cannot hold conflict markers. A settings file is merged key by key; anything
 * that would need a person to choose is reported instead, and the file is not sent.
 */

import { mergeBody } from "@/lib/merge/body";
import { sameJson } from "@/lib/merge/compare";
import { toChunks } from "@/lib/merge/front-chunks";
import { mergeYamlText } from "@/lib/merge/front-text";
import type { Meta } from "@/lib/merge/types";

const SETTINGS = /^\.mokaye\/.*\.ya?ml$/i;

/**
 * Tells whether both sides changed one setting to different things that cannot be put together.
 * @param base - The last synced file.
 * @param local - This device's file.
 * @param remote - The other device's file.
 * @returns Whether a person would have to choose.
 */
const choiceNeeded = (base: string, local: string, remote: string): boolean => {
  const [b, l, r] = [base, local, remote].map((text) => toChunks(text)?.values);
  if (!b || !l || !r) return true;
  return Object.keys({ ...l, ...r }).some((key) => {
    const [was, mine, theirs] = [b[key], l[key], r[key]];
    const lists = Array.isArray(mine) && Array.isArray(theirs);
    return !lists && !sameJson(mine, theirs) && !sameJson(mine, was) && !sameJson(theirs, was);
  });
};

/**
 * Gives a file a final line break, so keys taken from it cannot run into the next.
 * @param text - The file.
 * @returns The file, ending with a line break.
 */
const ended = (text: string): string => (text === "" || text.endsWith("\n") ? text : `${text}\n`);

/**
 * Merges three versions of a YAML file.
 * @param path - The file's path.
 * @param base - The last synced file.
 * @param local - This device's file.
 * @param remote - The other device's file.
 * @param metas - Who wrote the local and the remote file.
 * @returns The merged text, or `null` when it cannot be merged without a person.
 */
export const mergeYaml = (
  path: string,
  base: string,
  local: string,
  remote: string,
  metas: readonly [Meta, Meta],
): string | null => {
  if (SETTINGS.test(path)) {
    const [b, l, r] = [base, local, remote].map(ended) as [string, string, string];
    return choiceNeeded(b, l, r) ? null : mergeYamlText(b, l, r);
  }
  // Other YAML, such as a database's, is merged by lines, and only when the result still reads.
  const merged = mergeBody(base, local, remote, ...metas);
  return merged.conflicts === 0 && toChunks(ended(merged.text)) ? merged.text : null;
};
