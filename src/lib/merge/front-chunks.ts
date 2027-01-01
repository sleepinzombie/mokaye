/**
 * @file Cuts YAML into one piece of text per top-level key, so a merge can take each key's lines as they were
 * written instead of writing the YAML out again.
 */

import { isMap, isScalar, Lexer, parseDocument } from "yaml";

export type Chunks = {
  /** Every top-level key with its value. */
  values: Record<string, unknown>;
  /** The lines of each key, with the comments above it, in the order of the file. */
  chunks: Map<string, string>;
  /** What belongs to no key: all of it when there is no key. */
  rest: string;
};

/**
 * Lists the comments in YAML.
 * @param yaml - The text.
 * @returns Each comment, from its `#`.
 */
export const commentsOf = (yaml: string): string[] =>
  [...new Lexer().lex(yaml)].filter((token) => token.startsWith("#")).map((token) => token.trim());

/**
 * Finds where a key's piece starts: its own line, or the first of the comment lines above it.
 * @param yaml - The text.
 * @param line - Where the key's line starts.
 * @param indent - How far the key is indented.
 * @returns The offset.
 */
const startOfChunk = (yaml: string, line: number, indent: number): number => {
  let start = line;
  while (start > 0) {
    const previous = yaml.lastIndexOf("\n", start - 2) + 1;
    const above = /^([ \t]*)(#.*)?\r?\n$/.exec(yaml.slice(previous, start));
    // A deeper line belongs to the value above, such as a block of text.
    if (!above || (above[1]?.length ?? 0) > indent) break;
    start = previous;
  }
  return start;
};

/**
 * Cuts YAML into its keys.
 * @param yaml - A block of YAML that ends with a line break, or is empty.
 * @returns The pieces, or `null` when the YAML is not a set of keys with one per line, or cannot be read.
 */
export const toChunks = (yaml: string): Chunks | null => {
  try {
    const doc = parseDocument(yaml, { logLevel: "silent" });
    if (doc.errors.length > 0) return null;
    if (doc.contents === null) return { values: {}, chunks: new Map(), rest: yaml };
    if (!isMap(doc.contents)) return null;
    const starts: [string, number][] = [];
    for (const { key } of doc.contents.items) {
      if (!isScalar(key) || !key.range) return null;
      const line = yaml.lastIndexOf("\n", key.range[0]) + 1;
      const indent = yaml.slice(line, key.range[0]);
      if (indent.trim() !== "") return null;
      starts.push([String(key.value), startOfChunk(yaml, line, indent.length)]);
    }
    const chunks = new Map(
      starts.map(([key, start], at) => [key, yaml.slice(start, starts[at + 1]?.[1])]),
    );
    const values = doc.toJS() as Record<string, unknown>;
    return { values, chunks, rest: yaml.slice(0, starts[0]?.[1] ?? yaml.length) };
  } catch {
    return null;
  }
};
