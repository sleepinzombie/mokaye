/**
 * @file The line a key is written on, inside its piece of YAML, and the comment at its end.
 */

/**
 * Finds the line the key is on, after any comment lines above it.
 * @param lines - A key's piece, cut into lines with their endings.
 * @returns The line's position.
 */
export const keyLineAt = (lines: readonly string[]): number =>
  lines.findIndex((line) => !/^\s*(#|$)/.test(line));

/**
 * Reads the comment at the end of a key's line, with the spaces before it. A `#` inside quotes or brackets
 * is not one.
 * @param chunk - A key's piece.
 * @returns The comment, or an empty string.
 */
export const inlineComment = (chunk: string): string => {
  const lines = chunk.split(/(?<=\n)/);
  const line = lines[keyLineAt(lines)] ?? "";
  return /[ \t]+#[^"'\]}]*?(?=\r?\n|$)/.exec(line)?.[0] ?? "";
};

/**
 * Puts a comment at the end of a key's line, when the line has none.
 * @param chunk - A key's piece.
 * @param comment - The comment with the spaces before it.
 * @returns The piece.
 */
export const withComment = (chunk: string, comment: string): string => {
  if (comment === "" || inlineComment(chunk) !== "") return chunk;
  const lines = chunk.split(/(?<=\n)/);
  const at = keyLineAt(lines);
  lines[at] = (lines[at] ?? "").replace(/(?=\r?\n|$)/, () => comment);
  return lines.join("");
};
