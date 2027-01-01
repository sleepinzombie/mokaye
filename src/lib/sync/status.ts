/**
 * @file What the app can say about where the owner's edits are, and how that reads in a word or two.
 */

import type { PublishFailure } from "./problem";

/** A page or file with changes GitHub does not have. */
export type Waiting = {
  /** Its path, which tells one from another. */
  path: string;
  name: string;
  /** Where it opens, when it is a page. */
  href: string | null;
};

/** Where the owner's edits are, as this device knows it. */
export type SyncStatus = {
  waiting: readonly Waiting[];
  /** Whether a publish is under way. */
  busy: boolean;
  online: boolean;
  /** Why the last publish or look for changes did not work, or `null` when it did. */
  problem: PublishFailure | null;
  /** The names of the files that could not be brought in. */
  left: readonly string[];
  /** When this device last published, in words, or an empty string. */
  publishedAt: string;
  /** When it last looked for changes, in words, or an empty string. */
  checkedAt: string;
  device: string;
};

export type PillKind = "publishing" | "signed-out" | "offline" | "attention" | "waiting" | "done";

/** The problems that stay until the owner does something about them. */
const NEEDS_OWNER: readonly PublishFailure[] = [
  "forbidden",
  "protected",
  "missing",
  "newer",
  "unmerged",
  "failed",
];

/**
 * Picks what the pill says, the most pressing first.
 * @param status - Where the edits are.
 * @returns The kind and the words.
 * @example
 * pillOf({ ...status, online: false }); // { kind: "offline", label: "Offline · 3" }
 */
export const pillOf = (status: SyncStatus): { kind: PillKind; label: string } => {
  const { busy, online, problem, left, waiting } = status;
  const count = waiting.length;
  if (busy) return { kind: "publishing", label: "Publishing" };
  if (problem === "signed-out") return { kind: "signed-out", label: "Sign in" };
  if (!online) return { kind: "offline", label: count ? `Offline · ${count}` : "Offline" };
  if ((problem && NEEDS_OWNER.includes(problem)) || left.length > 0) {
    return { kind: "attention", label: "Needs attention" };
  }
  if (count > 0) return { kind: "waiting", label: `${count} unpublished` };
  return { kind: "done", label: "Published" };
};
