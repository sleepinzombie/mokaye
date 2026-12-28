/**
 * @file Three-way merge for Mokaye's Markdown files: YAML front matter plus a Markdown body. This is
 * the entry point, and it only decides what to do with one path; pages, the front matter,
 * the body, the word-level merge and the conflict markers each live in their own module.
 *
 * The merge has to be safe and symmetric. Safe means no text from either side is ever dropped:
 * where two edits cannot be combined, both versions are kept between conflict markers. Symmetric
 * means two devices that merge the same pair of versions independently produce byte-identical
 * files, so syncing never ping-pongs.
 */

import { mergeCreated, mergePage } from "@/lib/merge/page";
import type { MergeResult, Meta } from "@/lib/merge/types";

/**
 * Builds a successful write result.
 * @param text - The merged file.
 * @returns A write result with no conflicts.
 */
const write = (text: string): MergeResult => ({ action: "write", text, conflicts: 0 });

const REMOVE: MergeResult = { action: "delete", text: "", conflicts: 0 };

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
  if (base === null) return write(mergeCreated(local, remote));

  const merged = mergePage(base, local, remote, localMeta, remoteMeta);
  return { action: "write", ...merged };
};
