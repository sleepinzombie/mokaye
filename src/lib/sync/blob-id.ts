/**
 * @file Works out the id Git gives a file, so the device knows what GitHub holds after a publish without
 * downloading it again.
 */

/**
 * Hashes a file's text as Git does.
 * @param text - The file's text.
 * @returns The blob id.
 * @example
 * await gitBlobId("hello\n"); // "ce013625030ba8dba906f756967f9e9ca394464a"
 */
export const gitBlobId = async (text: string): Promise<string> => {
  const content = new TextEncoder().encode(text);
  const header = new TextEncoder().encode(`blob ${content.length}\0`);
  const bytes = new Uint8Array(header.length + content.length);
  bytes.set(header);
  bytes.set(content, header.length);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};
