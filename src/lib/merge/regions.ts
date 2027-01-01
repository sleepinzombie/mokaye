/**
 * @file Treats a conflict that is already in a page as one unit, so a later merge never puts markers inside
 * markers. A region holds every version still being chosen between; when both devices changed it, all the
 * distinct versions are kept side by side.
 */

import { byJson, compare } from "@/lib/merge/compare";
import { marker } from "@/lib/merge/conflicts";

/** One version in a conflict: who wrote it, as written in its marker, and its lines. */
export type Version = { by: string; lines: string[] };

const START = /^<!-- mokaye:conflict (.*?) -->\s*$/;
const OTHER = /^<!-- mokaye:conflict-other (.*?) -->\s*$/;
const END = /^<!-- mokaye:conflict-end -->\s*$/;

/**
 * Tells whether a unit is a whole conflict region rather than one line.
 * @param unit - A unit of {@link toUnits}.
 * @returns Whether it is a region.
 */
export const isRegion = (unit: string): boolean => unit.includes("\n") && START.test(firstOf(unit));

/**
 * Gives the first line of a unit.
 * @param unit - The unit.
 * @returns The line.
 */
const firstOf = (unit: string): string => unit.slice(0, unit.indexOf("\n"));

/**
 * Splits text into lines, keeping each complete conflict region together. Joining the units with line breaks
 * gives the text back. Markers that do not pair up stay ordinary lines.
 * @param text - The text.
 * @returns The units.
 */
export const toUnits = (text: string): string[] => {
  const lines = text.split("\n");
  const units: string[] = [];
  let start = -1;
  for (const [index, line] of lines.entries()) {
    if (START.test(line)) {
      // An earlier start that never ended was not a region.
      if (start >= 0) units.push(...lines.slice(start, index));
      start = index;
    } else if (start < 0) units.push(line);
    else if (END.test(line)) {
      units.push(lines.slice(start, index + 1).join("\n"));
      start = -1;
    }
  }
  if (start >= 0) units.push(...lines.slice(start));
  return units;
};

/**
 * Reads the versions of a region.
 * @param region - A region unit.
 * @returns Its versions, in order.
 */
export const versionsOf = (region: string): Version[] => {
  const versions: Version[] = [];
  for (const line of region.split("\n").slice(0, -1)) {
    const by = (START.exec(line) ?? OTHER.exec(line))?.[1];
    if (by !== undefined) versions.push({ by, lines: [] });
    else versions.at(-1)?.lines.push(line);
  }
  return versions;
};

/**
 * Gives the versions one side of a clash amounts to. Where it holds regions among other lines, each version
 * of them comes with those lines.
 * @param by - Who wrote the side, for when it holds no region.
 * @param units - The side's units.
 * @returns Its versions.
 */
export const sideVersions = (by: string, units: readonly string[]): Version[] => {
  const parts = units.map((unit) =>
    isRegion(unit) ? versionsOf(unit) : [{ by: "", lines: [unit] }],
  );
  const count = Math.max(1, ...parts.map((versions) => versions.length));
  return Array.from({ length: count }, (_, at) => {
    const chosen = parts.map((versions) => versions[Math.min(at, versions.length - 1)]!);
    const author = chosen.find((version) => version.by !== "")?.by ?? by;
    return { by: author, lines: chosen.flatMap((version) => version.lines) };
  });
};

/**
 * Writes versions between conflict markers, each distinct text once, in an order every device agrees on.
 * @param versions - The versions.
 * @returns The lines: the block, or just the text when the versions are all the same.
 */
export const conflictBlock = (versions: readonly Version[]): string[] => {
  // By their JSON form, because no lines and one blank line join to the same text.
  const sorted = [...versions].sort((x, y) => compare(x.by, y.by) || byJson(x.lines, y.lines));
  const seen = new Map<string, Version>();
  for (const version of sorted) {
    const text = JSON.stringify(version.lines);
    if (!seen.has(text)) seen.set(text, version);
  }
  const [first, ...others] = [...seen.values()];
  if (!first) return [];
  if (others.length === 0) return first.lines;
  return [
    `<!-- mokaye:conflict ${first.by} -->`,
    ...first.lines,
    ...others.flatMap(({ by, lines }) => [`<!-- mokaye:conflict-other ${by} -->`, ...lines]),
    marker("conflict-end"),
  ];
};

/**
 * Gives the text of a version, to tell versions apart whoever wrote them.
 * @param version - The version.
 * @returns Its lines as one string.
 */
const textOf = (version: Version): string => JSON.stringify(version.lines);

/**
 * Gathers the versions left to choose between after both sides changed the same place. In a conflict that was
 * already open, a version one side replaced or removed is gone, and one neither touched stays. A side that
 * settled the conflict keeps everything it settled on.
 * @param base - The place in the last synced version.
 * @param sides - Who wrote each side, and its units.
 * @returns The versions, never none while a side has one.
 */
export const clashVersions = (
  base: readonly string[],
  sides: readonly { by: string; units: readonly string[] }[],
): Version[] => {
  const wasOpen = base.some(isRegion);
  const was = new Set(sideVersions("", base).map(textOf));
  const read = sides.map(({ by, units }) => ({
    versions: sideVersions(by, units),
    open: wasOpen && units.some(isRegion),
  }));
  const held = read.map(({ versions }) => new Set(versions.map(textOf)));
  const left = read.flatMap(({ versions, open }) =>
    versions.filter((version) => {
      const text = textOf(version);
      return !open || !was.has(text) || held.every((texts) => texts.has(text));
    }),
  );
  return left.length > 0 ? left : read.flatMap(({ versions }) => versions);
};
