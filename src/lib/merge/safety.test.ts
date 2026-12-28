/**
 * @file Tests that the merge stays safe on pages that already hold a conflict: it never throws, never drops text, never nests conflict markers and keeps the markers paired.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { resolveConflicts } from "@/lib/merge/conflicts";
import { mergeEntry } from "@/lib/merge/merge";
import type { Meta, MergeResult } from "@/lib/merge/types";

const phone: Meta = { device: "iPhone", at: "2026-12-12T10:02:45+04:00" };
const laptop: Meta = { device: "MacBook", at: "2026-12-12T10:03:10+04:00" };

const PROPERTY = { timeout: 60_000 };

/**
 * Merges both ways round and checks that the two devices end with the same bytes.
 * @param base - The last synced version.
 * @param a - The phone's version.
 * @param b - The laptop's version.
 * @returns The result.
 */
const both = (base: string | null, a: string, b: string): MergeResult => {
  const result = mergeEntry(base, a, b, phone, laptop);
  expect(mergeEntry(base, b, a, laptop, phone)).toEqual(result);
  return result;
};

/**
 * Checks that every conflict marker opens or closes one region, with none inside another.
 * @param text - A merged file.
 */
const expectPairedMarkers = (text: string): void => {
  let open = false;
  let others = 0;
  for (const line of text.split("\n")) {
    const tag = /^<!-- mokaye:(conflict(?:-other|-end)?)\b/.exec(line)?.[1];
    if (tag === "conflict") {
      expect(open).toBe(false);
      open = true;
      others = 0;
    } else if (tag === "conflict-other") {
      expect(open).toBe(true);
      others += 1;
    } else if (tag === "conflict-end") {
      expect(open && others > 0).toBe(true);
      open = false;
    }
  }
  expect(open).toBe(false);
};

describe("conflicts inside conflicts", () => {
  it("tells an empty version from a blank line, the same way on both devices", () => {
    const region =
      '<!-- mokaye:conflict device="A" at="1" -->\nx\n<!-- mokaye:conflict-other device="B" at="1" -->\n<!-- mokaye:conflict-end -->';
    both(region, "", region.replace("\nx\n", "\ny\n"));
  });

  const base = "Intro.\n\nMeet at noon.\n\nOutro.\n";
  const once = both(base, base.replace("noon", "one"), base.replace("noon", "two")).text;

  it("keeps the newest of each version when both change a region again", () => {
    const { text, conflicts } = both(
      once,
      once.replace("at one", "at 1"),
      once.replace("at two", "at 2"),
    );
    expectPairedMarkers(text);
    expect(conflicts).toBe(1);
    for (const version of ["at 1.", "at 2."]) expect(text).toContain(version);
    for (const replaced of ["at one.", "at two."]) expect(text).not.toContain(replaced);
    expect(resolveConflicts(text, "both")).not.toContain("mokaye");
  });

  it("keeps a version neither side touched", () => {
    const { text } = both(once, once.replace("at one", "at 1"), once.replace("Outro", "End"));
    expect(text).toContain("at two.");
    const again = both(once, once.replace("at one", "at 1"), once.replace("at one", "at uno"));
    for (const version of ["at 1.", "at uno.", "at two."]) expect(again.text).toContain(version);
    expect(again.text).not.toContain("at one.");
  });

  it("keeps both when the two sides settle a conflict differently", () => {
    const { text } = both(once, resolveConflicts(once, "first"), resolveConflicts(once, "second"));
    for (const version of ["at one.", "at two."]) expect(text).toContain(version);
    expectPairedMarkers(text);
  });

  it("keeps markers paired when one side resolves and the other edits", () => {
    const resolved = resolveConflicts(once, "first");
    const { text } = both(once, resolved, once.replace("at two", "at 2"));
    expectPairedMarkers(text);
    expect(text).toContain("at 2.");
  });

  it("takes the resolution when the other side left the region alone", () => {
    const resolved = resolveConflicts(once, "first");
    const { text } = both(once, resolved, once.replace("Outro", "The end"));
    expect(text).toBe(resolved.replace("Outro", "The end"));
  });
});

describe("properties", PROPERTY, () => {
  type Edit = { kind: "change" | "add" | "remove"; at: number };
  const editArb = fc.record({
    kind: fc.constantFrom<Edit["kind"]>("change", "add", "remove"),
    at: fc.nat(40),
  });
  const turnArb = fc.record({
    resolve: fc.constantFrom(null, null, "first", "second", "both" as const),
    edits: fc.array(editArb, { maxLength: 4 }),
  });
  type Turn = typeof turnArb extends fc.Arbitrary<infer Value> ? Value : never;

  /**
   * Takes one device's turn: it may settle the conflicts, then edits some lines.
   * @param text - The page.
   * @param turn - What it does.
   * @param turn.resolve - Which versions to keep first, or `null` to leave the conflicts.
   * @param turn.edits - The lines it changes, adds and removes.
   * @param name - A word unique to this device and round.
   * @returns The page and the words written.
   */
  const take = (text: string, { resolve, edits }: Turn, name: string) => {
    const lines = (resolve ? resolveConflicts(text, resolve as "first") : text).split("\n");
    const words: string[] = [];
    for (const [index, { kind, at }] of edits.entries()) {
      const plain = [...lines.keys()].filter((line) => !lines[line]!.startsWith("<!-- "));
      const line = plain[at % Math.max(plain.length, 1)] ?? 0;
      const word = `${name}w${index}.`;
      if (kind === "remove") lines.splice(line, plain.length > 0 ? 1 : 0);
      else lines.splice(line, kind === "change" && plain.length > 0 ? 1 : 0, word);
      if (kind !== "remove") words.push(word);
    }
    return { text: lines.join("\n"), words: words.filter((word) => lines.includes(word)) };
  };

  it("never nests markers or loses new text, however often a page conflicts", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(turnArb, turnArb), { maxLength: 6 }), (rounds) => {
        let page = "one.\ntwo.\nthree.\nfour.\nfive.";
        for (const [round, [first, second]] of rounds.entries()) {
          const a = take(page, first, `a${round}`);
          const b = take(page, second, `b${round}`);
          page = both(page, a.text, b.text).text;
          expectPairedMarkers(page);
          for (const word of [...a.words, ...b.words]) expect(page).toContain(word);
          expectPairedMarkers(resolveConflicts(page, "both"));
          expect(resolveConflicts(page, "both")).not.toContain("mokaye:");
        }
      }),
      { numRuns: 4000 },
    );
  });
});
