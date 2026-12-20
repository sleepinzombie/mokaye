/**
 * @file Encodes text as base64 for the GitHub API, which takes file contents in that form. It goes
 * through UTF-8 bytes first, because `btoa` alone fails on any character above Latin-1.
 */

/**
 * Encodes text as base64.
 * @param text - The text to encode.
 * @returns The base64 form of its UTF-8 bytes.
 * @example
 * toBase64("format: 1\n"); // "Zm9ybWF0OiAxCg=="
 */
export const toBase64 = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(""));
