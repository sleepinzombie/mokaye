/**
 * @file Reads the conflicts in a page so a person can settle them one at a time. It works on the text, so it finds
 * them wherever they are: in a paragraph, a list, a table or a block of code.
 */

import { isRegion, toUnits, versionsOf } from "./regions";

/** One of the versions to choose between. */
export type Choosable = {
  /** The device that wrote it, or an empty string when the marker does not say. */
  device: string;
  /** When, as written in the marker, or an empty string. */
  at: string;
  text: string;
};

/** A place that needs a choice. */
export type Conflict = { versions: Choosable[] };

/** Which version to keep, by its position, or every one of them. */
export type Keep = number | "all";

/**
 * Reads one value of a marker.
 * @param by - The marker's attributes.
 * @param name - The attribute.
 * @returns Its value, or an empty string.
 */
const attribute = (by: string, name: string): string => {
  const quoted = new RegExp(`${name}=("(?:[^"\\\\]|\\\\.)*")`).exec(by)?.[1];
  try {
    return quoted ? (JSON.parse(quoted) as string) : "";
  } catch {
    return "";
  }
};

/**
 * Lists the conflicts of a page, in the order they appear.
 * @param text - The page.
 * @returns The conflicts.
 */
export const conflictsIn = (text: string): Conflict[] =>
  toUnits(text)
    .filter(isRegion)
    .map((region) => ({
      versions: versionsOf(region).map(({ by, lines }) => ({
        device: attribute(by, "device"),
        at: attribute(by, "at"),
        text: lines.join("\n"),
      })),
    }));

/** A line that begins a list item, a quote, a table row, a heading or an indented block. */
const STRUCTURED = /^(\s|[-*+>|#]|\d+[.)])/;

/**
 * Puts versions one after the other. Two paragraphs get a blank line between them, so they stay two.
 * @param versions - Their texts.
 * @returns One text.
 */
const together = (versions: readonly string[]): string =>
  versions.reduce((all, next) => {
    const last = all.slice(all.lastIndexOf("\n") + 1);
    const [first = ""] = next.split("\n");
    const paragraphs =
      last.trim() && first.trim() && !STRUCTURED.test(last) && !STRUCTURED.test(first);
    return `${all}${paragraphs ? "\n\n" : "\n"}${next}`;
  });

/**
 * Settles one conflict. Nothing else in the page changes.
 * @param text - The page.
 * @param at - Which conflict, counting from 0.
 * @param keep - What to keep.
 * @returns The page without that conflict's markers.
 * @example
 * settleConflict(page, 0, 1); // keeps the second version of the first conflict
 */
export const settleConflict = (text: string, at: number, keep: Keep): string => {
  const units = toUnits(text);
  const where = units.flatMap((unit, index) => (isRegion(unit) ? [index] : []))[at];
  if (where === undefined) return text;
  const versions = versionsOf(units[where]!).map((version) => version.lines);
  const kept = keep === "all" ? versions : versions.slice(keep, keep + 1);
  const texts = kept.filter((lines) => lines.length > 0).map((lines) => lines.join("\n"));
  units.splice(where, 1, ...(texts.length > 0 ? [together(texts)] : []));
  return units.join("\n");
};
