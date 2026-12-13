/**
 * @file Three-way merge for Mokaye's Markdown files: YAML front matter plus a Markdown body. This is
 * the entry point, and it only decides what to do with one path; the front matter, the body, the
 * word-level merge and the conflict markers each live in their own module.
 *
 * The merge has to be safe and symmetric. Safe means no text from either side is ever dropped:
 * where two edits cannot be combined, both versions are kept between conflict markers. Symmetric
 * means two devices that merge the same pair of versions independently produce byte-identical
 * files, so syncing never ping-pongs.
 */

import { mergeBody } from "@/lib/merge/body";
import { parseFile, serializeFile } from "@/lib/merge/file";
import { mergeFront } from "@/lib/merge/front";
import type { MergeResult, Meta } from "@/lib/merge/types";

/**
 * Builds a successful write result.
 * @param text - The merged file.
 * @returns A write result with no conflicts.
 */
const write = (text: string): MergeResult => ({ action: "write", text, conflicts: 0 });

const REMOVE: MergeResult = { action: "delete", text: "", conflicts: 0 };

/**
 * Merges a path that both devices created, with no common version: keeps both bodies.
 * @param local - This device's file.
 * @param remote - The other device's file.
 * @returns A write result holding both.
 */
const mergeCreated = (local: string, remote: string): MergeResult => {
  const l = parseFile(local);
  const r = parseFile(remote);
  const front = mergeFront({}, l.front, r.front);
  const [first = "", second = ""] = [l.body, r.body].sort();
  const body = first === second ? first : `${first.replace(/\n+$/, "")}\n\n${second}`;
  return write(serializeFile({ front, body }));
};

/**
 * Merges one file across base (the last synced version), local and remote. A missing version is null.
 * @param base - The last synced version, or null when the path is new to both sides.
 * @param local - This device's version, or null when it deleted the file.
 * @param remote - The other device's version, or null when it deleted the file.
 * @param localMeta - Who wrote the local version.
 * @param remoteMeta - Who wrote the remote version.
 * @returns Whether to write or delete the path, and the merged text.
 */
export const mergeEntry = (
  base: string | null,
  local: string | null,
  remote: string | null,
  localMeta: Meta,
  remoteMeta: Meta,
): MergeResult => {
  if (local === remote) return local === null ? REMOVE : write(local);
  if (base !== null && local === base) return remote === null ? REMOVE : write(remote ?? "");
  if (base !== null && remote === base) return local === null ? REMOVE : write(local ?? "");
  // One side deleted a file the other edited: the edit wins, the file stays.
  if (local === null) return write(remote ?? "");
  if (remote === null) return write(local);
  // Both devices created the same path (for example today's journal): keep both bodies.
  if (base === null) return mergeCreated(local, remote);

  const l = parseFile(local);
  const r = parseFile(remote);
  const b = parseFile(base);
  const front = mergeFront(b.front, l.front, r.front);
  const body = mergeBody(b.body, l.body, r.body, localMeta, remoteMeta);
  return {
    action: "write",
    text: serializeFile({ front, body: body.text }),
    conflicts: body.conflicts,
  };
};
