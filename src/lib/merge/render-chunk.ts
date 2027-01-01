/**
 * @file Writes a key whose merged value neither side has, such as two lists put together. The key, its
 * comments and the style of its list stay as they were.
 */

import { isCollection, parseDocument, stringify } from "yaml";

import { inlineComment, keyLineAt } from "@/lib/merge/key-line";

/**
 * Rewrites the value in a key's piece of YAML.
 * @param chunk - The piece to start from.
 * @param value - The merged value.
 * @returns The new piece.
 */
export const renderChunk = (chunk: string, value: unknown): string => {
  const eol = chunk.includes("\r\n") ? "\r\n" : "\n";
  const lines = chunk.split(/(?<=\n)/);
  const at = keyLineAt(lines);
  const [, indent = "", key = ""] = /^([ \t]*)([^\r\n]*?):(?=\s|$)/.exec(lines[at] ?? "") ?? [];
  const node = parseDocument(chunk, { logLevel: "silent" });
  const [pair] = (node.contents as unknown as { items: { value: unknown }[] }).items;
  const flow = isCollection(pair?.value) && pair.value.flow === true;
  const options = {
    lineWidth: 0,
    collectionStyle: flow ? "flow" : "block",
    // Spaces inside the brackets only where the file had them.
    flowCollectionPadding: /[[{] /.test(lines[at] ?? ""),
  } as const;
  const written = stringify(value, options).trimEnd();
  const inline = flow || typeof value !== "object" || value === null;
  const body = inline ? `${key}: ${written}` : `${key}:\n${written.replace(/^/gm, "  ")}`;
  const next = body.replace(/^/gm, indent).split("\n");
  next[0] += inlineComment(chunk);
  return lines.slice(0, at).join("") + next.join(eol) + eol;
};
