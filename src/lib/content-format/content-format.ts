/**
 * @file The version of the content repository's format. A repository carries its version in
 * `.mokaye/workspace.yml`, and the app uses it to decide whether it may open, migrate or refuse the
 * repository.
 */

import { parse } from "yaml";

/** The highest format version this build of the app understands. */
export const CURRENT_FORMAT = 1;

/** Where the marker file lives in the content repository. */
export const WORKSPACE_PATH = ".mokaye/workspace.yml";

/**
 * How a repository's marker compares with what the app supports. `malformed` is a marker that exists
 * but has no usable version, which is refused like a newer one because the app cannot tell what it
 * would be writing into.
 */
export type FormatState = "supported" | "newer" | "older" | "missing" | "malformed";

/**
 * Reads the format version out of the text of `workspace.yml`.
 * @param text - The file's content.
 * @returns The version, or `null` when the text is not YAML, is not a mapping, or has no positive
 * whole number under `format`.
 * @example
 * readFormat("format: 1\n"); // 1
 */
export const readFormat = (text: string): number | null => {
  let value: unknown;
  try {
    value = parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const format = (value as Record<string, unknown>).format;
  return typeof format === "number" && Number.isInteger(format) && format > 0 ? format : null;
};

/**
 * Decides what the app may do with a repository from its marker file.
 * @param text - The content of `workspace.yml`, or `null` when the file does not exist.
 * @param supported - The highest version the app understands; only tests need to change it.
 * @returns `supported` to open it, `older` to migrate it first, `newer` to refuse it and ask for an
 * app update, `missing` when there is no marker, or `malformed` when the marker has no usable version.
 * @example
 * classifyFormat("format: 2\n"); // "newer"
 */
export const classifyFormat = (
  text: string | null,
  supported: number = CURRENT_FORMAT,
): FormatState => {
  if (text === null) return "missing";
  const format = readFormat(text);
  if (format === null) return "malformed";
  if (format > supported) return "newer";
  return format < supported ? "older" : "supported";
};
