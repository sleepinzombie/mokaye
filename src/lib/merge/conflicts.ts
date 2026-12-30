/**
 * @file The conflict markers: how a region that could not be merged is written into a file, how a
 * person's choice removes the markers again, and how to tell a file still has one. Both versions
 * stay in the file between HTML comments, which GitHub and other editors show as nothing.
 */

import type { Choice, Meta } from "@/lib/merge/types";

/**
 * Writes one conflict marker line.
 * @param tag - The marker kind, such as `conflict` or `conflict-end`.
 * @param meta - Who wrote the side the marker opens, when it opens one.
 * @returns An HTML comment line, readable on GitHub too.
 * @example
 * marker("conflict-end"); // "<!-- mokaye:conflict-end -->"
 */
export const marker = (tag: string, meta?: Meta): string =>
  `<!-- mokaye:${tag}${
    meta ? ` device=${JSON.stringify(meta.device)} at=${JSON.stringify(meta.at)}` : ""
  } -->`;

/**
 * Resolves every conflict block in a file, the way the conflict card's buttons do.
 * @param text - A file that may contain conflict markers.
 * @param choice - Which to keep: the first version, the others, or all of them.
 * @returns The file without markers.
 */
export const resolveConflicts = (text: string, choice: Choice): string => {
  const out: string[] = [];
  let part: "none" | "first" | "second" = "none";
  for (const line of text.split("\n")) {
    if (line.startsWith("<!-- mokaye:conflict ")) part = "first";
    else if (line.startsWith("<!-- mokaye:conflict-other ")) part = "second";
    else if (line.trimEnd() === "<!-- mokaye:conflict-end -->") part = "none";
    else if (part === "none" || choice === "both" || choice === part) out.push(line);
  }
  return out.join("\n");
};

/**
 * Tells whether a file still contains an unresolved conflict.
 * @param text - The file.
 * @returns True when a conflict marker is present.
 */
export const hasConflicts = (text: string): boolean => text.includes("<!-- mokaye:conflict ");

/** A start marker and, somewhere after it, an end marker, each on its own line. */
const PAIRED = /^<!-- mokaye:conflict [\s\S]*?^<!-- mokaye:conflict-end -->[ \t\r]*$/m;

/**
 * Tells whether a page holds a conflict a person can settle, which a marker left without its partner is not.
 * It needs none of the merging, so the page list can ask it of every page.
 * @param text - The page.
 * @returns Whether it does.
 */
export const needsChoice = (text: string): boolean => PAIRED.test(text);
