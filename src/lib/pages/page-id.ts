/**
 * @file The id of a page. A new page gets a random one, and a file that carries none, because it was written
 * by hand, gets one worked out from its path, so every device gives it the same address without
 * writing anything into the file.
 */

const LETTERS = "0123456789abcdefghijklmnopqrstuvwxyz";
const LENGTH = 10;
// Bytes from here up are thrown away, so each of the 36 characters is equally likely.
const LIMIT = 256 - (256 % LETTERS.length);

/**
 * Makes a random id for a new page.
 * @returns Ten lowercase letters and digits.
 */
export const newPageId = (): string => {
  let id = "";
  while (id.length < LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH * 2))) {
      if (byte < LIMIT && id.length < LENGTH) id += LETTERS[byte % LETTERS.length];
    }
  }
  return id;
};

/**
 * Works out the id of a file that has none, with the 64-bit FNV-1a hash. It only has to differ from path
 * to path, not to be hard to guess.
 * @param path - The path in the repository.
 * @returns Ten lowercase letters and digits, always the same for the same path.
 */
export const idFromPath = (path: string): string => {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(path)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return hash.toString(36).padStart(LENGTH, "0").slice(-LENGTH);
};
