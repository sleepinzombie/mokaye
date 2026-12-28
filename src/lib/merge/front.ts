/**
 * @file Merges the YAML front matter of three versions of a page, key by key. Lists such as tags are
 * merged as sets, the later edit wins for a value both sides changed, and ties are broken by a fixed
 * order so both devices pick the same value.
 */

import { byJson, sameJson } from "@/lib/merge/compare";
import type { Doc } from "@/lib/merge/types";

/**
 * Reads a front matter timestamp.
 * @param value - The raw value.
 * @returns Milliseconds since the epoch, or NaN when it is not a date string.
 */
const asTime = (value: unknown): number =>
  typeof value === "string" ? Date.parse(value) : Number.NaN;

/**
 * Tells whether a list contains a value, comparing by JSON form.
 * @param list - The list to look in.
 * @param value - The value to look for.
 * @returns True when the list has an equal value.
 */
const has = (list: unknown[], value: unknown): boolean =>
  list.some((item) => sameJson(item, value));

/**
 * Merges two lists as sets: keep what neither side removed, then add what either side added.
 * @param original - The list in the last synced version.
 * @param local - This device's list.
 * @param remote - The other device's list.
 * @returns The merged list, with additions in a fixed order.
 */
const mergeSets = (original: unknown[], local: unknown[], remote: unknown[]): unknown[] => {
  const kept = original.filter((value) => has(local, value) && has(remote, value));
  const added: unknown[] = [];
  for (const value of [...local, ...remote]) {
    if (!has(original, value) && !has(added, value)) added.push(value);
  }
  return [...kept, ...added.sort(byJson)];
};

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
  // An edit beats a removal, as it does for a whole file.
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  if (
    Array.isArray(local) &&
    Array.isArray(remote) &&
    (base === undefined || Array.isArray(base))
  ) {
    return mergeSets((base as unknown[] | undefined) ?? [], local, remote);
  }
  if (key === "updated" && asTime(local) !== asTime(remote)) {
    if (asTime(local) > asTime(remote)) return local;
    if (asTime(remote) > asTime(local)) return remote;
  }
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
    if (sameJson(l, r)) decided.set(key, l);
    else if (sameJson(l, b)) decided.set(key, r);
    else if (sameJson(r, b)) decided.set(key, l);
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
