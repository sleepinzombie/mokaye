/**
 * @file Three-way merge for Mokaye's Markdown files: YAML front matter plus a Markdown body.
 *
 * The merge has to be safe and symmetric. Safe means no text from either side is ever dropped:
 * where two edits cannot be combined, both versions are kept between conflict markers. Symmetric
 * means two devices that merge the same pair of versions independently produce byte-identical
 * files, so syncing never ping-pongs.
 */

import { diff3Merge } from "node-diff3";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

/** Who wrote one side of a merge, shown in the conflict markers. */
export type Meta = {
  /** Name of the device, such as `iPhone`. */
  device: string;
  /** When that version was written, as an ISO timestamp. */
  at: string;
};

/** A file split into its front matter and body. */
export type Doc = {
  front: Record<string, unknown>;
  body: string;
};

/** The outcome of merging the bodies of a file. */
export type BodyResult = {
  /** The merged body. */
  text: string;
  /** How many regions still need a person to choose. */
  conflicts: number;
};

/** The outcome of merging one path. */
export type MergeResult = {
  /** Whether the path ends up written or deleted. */
  action: "write" | "delete";
  /** The merged file, empty for a delete. */
  text: string;
  /** How many conflict regions the merged file contains. */
  conflicts: number;
};

/** Which side of a conflict to keep. */
export type Choice = "first" | "second" | "both";

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/**
 * Splits a file into front matter and body.
 * @param text - The whole file.
 * @returns The parsed front matter (empty when there is none) and the body.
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
 */
export const serializeFile = (doc: Doc): string =>
  Object.keys(doc.front).length === 0
    ? doc.body
    : `---\n${stringifyYaml(doc.front, { lineWidth: 0 }).trimEnd()}\n---\n${doc.body}`;

/**
 * Compares two values by their JSON form.
 * @param a - One value.
 * @param b - The other value.
 * @returns True when they serialise the same.
 */
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * Reads a front matter timestamp.
 * @param value - The raw value.
 * @returns Milliseconds since the epoch, or NaN when it is not a date string.
 */
const asTime = (value: unknown): number =>
  typeof value === "string" ? Date.parse(value) : Number.NaN;

/**
 * Orders two values by their JSON form, so ties break the same way on every device.
 * @param a - One value.
 * @param b - The other value.
 * @returns A negative, zero or positive number.
 */
const byJson = (a: unknown, b: unknown): number => {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * Orders two strings.
 * @param x - One string.
 * @param y - The other string.
 * @returns A negative, zero or positive number.
 */
const compare = (x: string, y: string): number => (x < y ? -1 : x > y ? 1 : 0);

/**
 * Merges one front matter value that both sides changed differently.
 * @param key - The front matter key.
 * @param base - The value in the last synced version.
 * @param local - This device's value.
 * @param remote - The other device's value.
 * @param localTime - When this device last updated the file.
 * @param remoteTime - When the other device did.
 * @returns The merged value.
 */
const mergeValue = (
  key: string,
  base: unknown,
  local: unknown,
  remote: unknown,
  localTime: number,
  remoteTime: number,
): unknown => {
  if (
    Array.isArray(local) &&
    Array.isArray(remote) &&
    (base === undefined || Array.isArray(base))
  ) {
    // Set merge: keep what neither side removed, then add what either side added.
    const original = (base as unknown[] | undefined) ?? [];
    /**
     * Tells whether a list contains a value, comparing by JSON form.
     * @param list - The list to look in.
     * @param value - The value to look for.
     * @returns True when the list has an equal value.
     */
    const has = (list: unknown[], value: unknown) => list.some((item) => same(item, value));
    const kept = original.filter((value) => has(local, value) && has(remote, value));
    const added: unknown[] = [];
    for (const value of [...local, ...remote]) {
      if (!has(original, value) && !has(added, value)) added.push(value);
    }
    return [...kept, ...added.sort(byJson)];
  }
  if (key === "updated") return asTime(local) >= asTime(remote) ? local : remote;
  if (!Number.isNaN(localTime) && !Number.isNaN(remoteTime) && localTime !== remoteTime) {
    return localTime > remoteTime ? local : remote;
  }
  // Same or unknown timestamps: pick deterministically so both devices agree.
  return byJson(local, remote) >= 0 ? local : remote;
};

/**
 * Merges the front matter of three versions key by key.
 * @param base - Front matter of the last synced version.
 * @param local - This device's front matter.
 * @param remote - The other device's front matter.
 * @returns The merged front matter, in base key order with new keys appended alphabetically.
 */
export const mergeFront = (
  base: Doc["front"],
  local: Doc["front"],
  remote: Doc["front"],
): Doc["front"] => {
  const localTime = asTime(local.updated);
  const remoteTime = asTime(remote.updated);
  const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  const decided = new Map<string, unknown>();
  for (const key of keys) {
    const b = base[key];
    const l = local[key];
    const r = remote[key];
    if (same(l, r)) decided.set(key, l);
    else if (same(l, b)) decided.set(key, r);
    else if (same(r, b)) decided.set(key, l);
    else decided.set(key, mergeValue(key, b, l, r, localTime, remoteTime));
  }
  // Base order first, then new keys alphabetically, so an untouched file is not reshuffled.
  const order = [...Object.keys(base), ...[...keys].filter((key) => !(key in base)).sort()];
  const merged: Record<string, unknown> = {};
  for (const key of order) {
    if (decided.get(key) !== undefined) merged[key] = decided.get(key);
  }
  return merged;
};

/**
 * Writes one conflict marker line.
 * @param tag - The marker kind, such as `conflict` or `conflict-end`.
 * @param meta - Who wrote the side the marker opens, when it opens one.
 * @returns An HTML comment line, readable on GitHub too.
 */
const marker = (tag: string, meta?: Meta): string =>
  `<!-- mokaye:${tag}${
    meta ? ` device=${JSON.stringify(meta.device)} at=${JSON.stringify(meta.at)}` : ""
  } -->`;

/**
 * Tells whether `prefix` is the start of `list`.
 * @param list - The tokens to look in.
 * @param prefix - The tokens to look for.
 * @returns True when `list` starts with `prefix`.
 */
const startsWith = (list: string[], prefix: string[]): boolean =>
  prefix.length <= list.length && prefix.every((token, i) => list[i] === token);

/**
 * Tells whether `suffix` is the end of `list`.
 * @param list - The tokens to look in.
 * @param suffix - The tokens to look for.
 * @returns True when `list` ends with `suffix`.
 */
const endsWith = (list: string[], suffix: string[]): boolean =>
  suffix.length <= list.length &&
  suffix.every((token, i) => list[list.length - suffix.length + i] === token);

/**
 * Merges a region where one side changed the words and the other only added text at its start or
 * end, for example a typo fix next to a new sentence. Both edits fit: take the change and the addition.
 * @param original - The tokens in the last synced version.
 * @param a - One side's tokens.
 * @param b - The other side's tokens.
 * @returns The merged tokens, or null when the edits overlap.
 */
const edgeMerge = (original: string[], a: string[], b: string[]): string[] | null => {
  /**
   * Combines a changed side with a side that only added text around the original.
   * @param changed - The side that changed the words.
   * @param added - The side that kept them and added text.
   * @returns The combined tokens, or null when `added` is not the original plus an addition.
   */
  const pure = (changed: string[], added: string[]): string[] | null => {
    if (startsWith(added, original)) return [...changed, ...added.slice(original.length)];
    if (endsWith(added, original)) {
      return [...added.slice(0, added.length - original.length), ...changed];
    }
    return null;
  };
  return pure(a, b) ?? pure(b, a);
};

/**
 * Second chance for a conflicting region: merge it word by word. Two edits to different words of
 * the same paragraph combine cleanly; edits to the same words still conflict. Insertions at the
 * same spot are both kept, in a fixed order.
 * @param base - The region in the last synced version.
 * @param local - This device's region.
 * @param remote - The other device's region.
 * @returns The merged text, or null when the words themselves conflict.
 */
const mergeWords = (base: string, local: string, remote: string): string | null => {
  /**
   * Splits text into words and the whitespace between them, so joining the tokens restores it.
   * @param text - The text to split.
   * @returns The tokens in order.
   */
  const tokens = (text: string) => text.split(/(\s+)/).filter((token) => token !== "");
  const chunks = diff3Merge(tokens(local), tokens(base), tokens(remote), {
    excludeFalseConflicts: true,
  });
  const out: string[] = [];
  for (const chunk of chunks) {
    if (chunk.ok) {
      out.push(...chunk.ok);
      continue;
    }
    const { a, o, b } = chunk.conflict ?? { a: [], o: [], b: [] };
    if (o.length > 0) {
      const edge = edgeMerge(o, a, b);
      if (edge === null) return null;
      out.push(...edge);
      continue;
    }
    out.push(...[a.join(""), b.join("")].sort(compare));
  }
  return out.join("");
};

/**
 * Merges the bodies of three versions of a file.
 * @param base - The body in the last synced version.
 * @param local - This device's body.
 * @param remote - The other device's body.
 * @param localMeta - Who wrote the local body.
 * @param remoteMeta - Who wrote the remote body.
 * @returns The merged body and the number of conflict regions left in it.
 */
export const mergeBody = (
  base: string,
  local: string,
  remote: string,
  localMeta: Meta,
  remoteMeta: Meta,
): BodyResult => {
  const chunks = diff3Merge(local.split("\n"), base.split("\n"), remote.split("\n"), {
    excludeFalseConflicts: true,
  });
  const out: string[] = [];
  let conflicts = 0;
  for (const chunk of chunks) {
    if (chunk.ok) {
      out.push(...chunk.ok);
      continue;
    }
    const { a, o, b } = chunk.conflict ?? { a: [], o: [], b: [] };
    if (o.length === 0) {
      // Both sides inserted at the same spot and neither removed anything: keep both, in a fixed order.
      const pair = [a, b].sort((x, y) => compare(x.join("\n"), y.join("\n")));
      out.push(...(pair[0] ?? []), ...(pair[1] ?? []));
      continue;
    }
    const words =
      a.length > 0 && b.length > 0 ? mergeWords(o.join("\n"), a.join("\n"), b.join("\n")) : null;
    if (words !== null) {
      out.push(...words.split("\n"));
      continue;
    }
    conflicts++;
    const sides = [
      { meta: localMeta, lines: a },
      { meta: remoteMeta, lines: b },
    ].sort((x, y) =>
      compare(
        `${x.meta.device}\u0000${x.meta.at}\u0000${x.lines.join("\n")}`,
        `${y.meta.device}\u0000${y.meta.at}\u0000${y.lines.join("\n")}`,
      ),
    );
    const [first, second] = sides;
    if (!first || !second) continue;
    out.push(
      marker("conflict", first.meta),
      ...first.lines,
      marker("conflict-other", second.meta),
      ...second.lines,
      marker("conflict-end"),
    );
  }
  return { text: out.join("\n"), conflicts };
};

/**
 * Merges one file across base (the last synced version), local and remote. A missing version is null.
 * @param base - The last synced version, or null when the path is new to both sides.
 * @param local - This device's version, or null when it deleted the file.
 * @param remote - The other device's version, or null when it deleted the file.
 * @param localMeta - Who wrote the local version.
 * @param remoteMeta - Who wrote the remote version.
 * @returns Whether to write or delete the path, and the merged text.
 */
export const mergeEntry = (
  base: string | null,
  local: string | null,
  remote: string | null,
  localMeta: Meta,
  remoteMeta: Meta,
): MergeResult => {
  /**
   * Builds a successful write result.
   * @param text - The merged file.
   * @returns A write result with no conflicts.
   */
  const write = (text: string): MergeResult => ({ action: "write", text, conflicts: 0 });
  const remove: MergeResult = { action: "delete", text: "", conflicts: 0 };

  if (local === remote) return local === null ? remove : write(local);
  if (base !== null && local === base) return remote === null ? remove : write(remote ?? "");
  if (base !== null && remote === base) return local === null ? remove : write(local ?? "");
  // One side deleted a file the other edited: the edit wins, the file stays.
  if (local === null) return write(remote ?? "");
  if (remote === null) return write(local);

  const l = parseFile(local);
  const r = parseFile(remote);
  if (base === null) {
    // Both devices created the same path (for example today's journal): keep both bodies.
    const front = mergeFront({}, l.front, r.front);
    const [first = "", second = ""] = [l.body, r.body].sort();
    const body = first === second ? first : `${first.replace(/\n+$/, "")}\n\n${second}`;
    return write(serializeFile({ front, body }));
  }
  const b = parseFile(base);
  const front = mergeFront(b.front, l.front, r.front);
  const body = mergeBody(b.body, l.body, r.body, localMeta, remoteMeta);
  return {
    action: "write",
    text: serializeFile({ front, body: body.text }),
    conflicts: body.conflicts,
  };
};

/**
 * Resolves every conflict block in a file, the way the conflict card's buttons do.
 * @param text - A file that may contain conflict markers.
 * @param choice - Which side to keep: the first, the second, or both.
 * @returns The file without markers.
 */
export const resolveConflicts = (text: string, choice: Choice): string => {
  const out: string[] = [];
  let part: "none" | "first" | "second" = "none";
  for (const line of text.split("\n")) {
    if (line.startsWith("<!-- mokaye:conflict ")) part = "first";
    else if (line.startsWith("<!-- mokaye:conflict-other ")) part = "second";
    else if (line === "<!-- mokaye:conflict-end -->") part = "none";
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
