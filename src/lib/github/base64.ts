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

/**
 * Decodes base64 into text. GitHub wraps its base64 in line breaks, which are ignored.
 * @param encoded - The base64 form of UTF-8 text.
 * @returns The text.
 * @throws {TypeError} When the bytes are not valid UTF-8, which is how a binary file shows itself.
 */
export const fromBase64 = (encoded: string): string =>
  // A byte order mark is part of the file, so it is kept; dropping it would change the text on the next publish.
  new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
    Uint8Array.from(atob(encoded.replace(/\s/g, "")), (char) => char.charCodeAt(0)),
  );
