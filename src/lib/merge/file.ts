/**
 * @file Reads a page file into its front matter and body, and writes the two back into a file. The
 * body is kept exactly as written, so a file that is read and written without changes is not rewritten.
 */

import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

import type { Doc } from "@/lib/merge/types";

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/**
 * Splits a file into front matter and body.
 * @param text - The whole file.
 * @returns The parsed front matter (empty when there is none) and the body.
 * @example
 * parseFile("---\ntitle: Plan\n---\nText\n"); // { front: { title: "Plan" }, body: "Text\n" }
 */
export const parseFile = (text: string): Doc => {
  const match = FENCE.exec(text);
  if (!match) return { front: {}, body: text };
  const front: unknown = parseYaml(match[1] ?? "");
  return {
    front: front && typeof front === "object" ? (front as Record<string, unknown>) : {},
    body: text.slice(match[0].length),
  };
};

/**
 * Joins front matter and body back into a file.
 * @param doc - The parts of the file.
 * @returns The file text, without a fence when the front matter is empty.
 * @example
 * serializeFile({ front: { title: "Plan" }, body: "Text\n" }); // "---\ntitle: Plan\n---\nText\n"
 */
export const serializeFile = (doc: Doc): string =>
  Object.keys(doc.front).length === 0
    ? doc.body
    : `---\n${stringifyYaml(doc.front, { lineWidth: 0 }).trimEnd()}\n---\n${doc.body}`;
