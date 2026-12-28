/**
 * @file Brings one file that changed on GitHub into the local copy, in the transaction that reads it, so an edit
 * saved a moment earlier is merged and never overwritten.
 */

import { mergeFile } from "@/lib/merge/merge";
import type { Meta } from "@/lib/merge/types";
import type { MokayeDatabase } from "@/lib/store/db";

import type { Incoming } from "./incoming";

/** What happened to a file: taken in, left because it is being typed in, or left because it cannot be merged. */
export type Applied = "applied" | "held" | "skipped";

/** What a merge needs besides the two files. */
export type Context = {
  /** The version both sides came from. */
  ancestor: string | null;
  local: Meta;
  remote: Meta;
  /** Tells whether a file is being typed in. */
  held: (path: string) => boolean;
};

/**
 * Takes in one file.
 * @param db - The database.
 * @param incoming - What GitHub holds now.
 * @param context - The version both sides came from, who wrote them and what is being typed in.
 * @returns What happened.
 */
export const applyIncoming = (
  db: MokayeDatabase,
  incoming: Incoming,
  context: Context,
): Promise<Applied> =>
  db.transaction("rw", db.files, async (): Promise<Applied> => {
    const { path, blobId, text } = incoming;
    const row = await db.files.get(path);
    // A file that is not text was never stored, and stays on GitHub only.
    if (text === undefined) return row ? "skipped" : "applied";
    let content = text;
    if (row) {
      const { ancestor, local, remote } = context;
      const merged = mergeFile(path, ancestor, row.content, text, local, remote);
      if (merged.action === "clash") return "skipped";
      content = merged.action === "delete" ? null : merged.text;
      if (content !== row.content && context.held(path)) return "held";
    }
    if (content === null && text === null) await db.files.delete(path);
    else {
      const dirty = content !== text;
      // Whatever was sent before this commit can no longer land.
      await db.files.put({ path, content, base: text, dirty, blobId, sent: [] });
    }
    return "applied";
  });
