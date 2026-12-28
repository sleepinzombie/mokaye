/**
 * @file Tests that the merge stays safe on files edited by hand, on pages that already hold a conflict and on
 * YAML files: it never throws, never drops text, never nests conflict markers and rewrites only what changed.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { resolveConflicts } from "@/lib/merge/conflicts";
import { mergeEntry, mergeFile } from "@/lib/merge/merge";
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

const HAND = `---
# written by hand
id: k3f9x2a7qd
title: 'Plan'   # keep me
tags: [work, home]
rating: 1.0
updated: 2026-12-12T09:00:00+04:00
---

One.

Two.

Three.
`;

describe("front matter", () => {
  it.each([
    ["is not valid YAML", "title: [oops"],
    ["repeats a key", "title: a\ntitle: b"],
  ])("merges front matter that %s as text, without throwing", (_name, broken) => {
    const base = `---\n${broken}\n---\n\nOne.\n\nTwo.\n`;
    const result = both(base, base.replace("One", "Phone"), base.replace("Two", "Laptop"));
    expect(result.text).toBe(base.replace("One", "Phone").replace("Two", "Laptop"));
  });

  it("keeps a line of words that one side put between the fences", () => {
    const stray = HAND.replace(/---\n[\s\S]*?\n---\n/, "---\nremember the milk\n---\n");
    const result = both(HAND, stray, HAND.replace("Three.", "Four."));
    expect(result.text).toContain("remember the milk");
    expect(result.text).toContain("Four.");
  });

  it("rewrites only the lines of the keys that changed", () => {
    const a = HAND.replace("'Plan'", "'Trip'");
    const b = HAND.replace("rating: 1.0", "rating: 2.5").replace("Two.", "2.");
    expect(both(HAND, a, b).text).toBe(
      a.replace("rating: 1.0", "rating: 2.5").replace("Two.", "2."),
    );
  });

  it("merges a list without losing the comments around it", () => {
    const a = HAND.replace("[work, home]", "[work, home, q1]");
    const b = HAND.replace("[work, home]", "[work, urgent]  # why");
    const { text } = both(HAND, a, b);
    expect(text).toContain("tags: [work, q1, urgent]  # why\n");
    expect(text).toContain("# written by hand");
    expect(text).toContain("title: 'Plan'   # keep me\n");
  });

  it("keeps a comment inside a list that both sides added to", () => {
    const base = "---\ntags:\n  # main ones\n  - work\n---\n\nText.\n";
    const { text } = both(
      base,
      base.replace("work", "work\n  - a"),
      base.replace("work", "work\n  - b"),
    );
    expect(text).toContain("# main ones");
  });

  it("takes the other side's front matter whole when this side left it alone", () => {
    const theirs = HAND.replace("title:", "icon: x\ntitle:");
    expect(both(HAND, HAND.replace("One.", "1."), theirs).text).toBe(theirs.replace("One.", "1."));
  });

  it("keeps a key one side edited while the other removed it", () => {
    const a = HAND.replace("rating: 1.0\n", "");
    const b = HAND.replace("rating: 1.0", "rating: 3");
    expect(both(HAND, a, b).text).toContain("rating: 3\n");
  });
});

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

describe("YAML files", () => {
  const settings = ".mokaye/workspace.yml";
  const base = "format: 1 # version\nfavourites:\n  - a\nwidth: wide\n";

  /**
   * Merges a settings file both ways round.
   * @param path - The file's path.
   * @param a - One side.
   * @param b - The other.
   * @returns The result.
   */
  const yaml = (path: string, a: string, b: string) => {
    const result = mergeFile(path, base, a, b, phone, laptop);
    const flipped = mergeFile(path, base, b, a, laptop, phone);
    expect(flipped.action).toBe(result.action);
    if (result.action === "write") expect(flipped.text).toBe(result.text);
    expect(result.text).not.toContain("mokaye:conflict");
    return result;
  };

  it("merges settings by key", () => {
    const result = yaml(
      settings,
      base.replace("- a\n", "- a\n  - b\n"),
      base.replace("wide", "full"),
    );
    expect(result.action).toBe("write");
    expect(parse(result.text)).toEqual({ format: 1, favourites: ["a", "b"], width: "full" });
    expect(result.text).toContain("# version");
  });

  it.each([
    [
      "one setting changed both ways",
      settings,
      base.replace("wide", "full"),
      base.replace("wide", "narrow"),
    ],
    ["broken YAML", settings, "format: [", base.replace("wide", "full")],
    [
      "another file",
      "databases/x/database.yml",
      base.replace("wide", "full"),
      base.replace("wide", "narrow"),
    ],
  ])("reports a clash for %s and keeps this side's file", (_name, path, a, b) => {
    expect(yaml(path, a, b)).toMatchObject({ action: "clash" });
    expect(mergeFile(path, base, a, b, phone, laptop).text).toBe(a);
  });
});

type Change = "title" | "tag" | "comment" | "key" | "drop" | "body" | "start" | "break" | "stray";

const changeArb = fc.subarray<Change>(
  ["title", "tag", "comment", "key", "drop", "body", "start", "break", "stray"],
  { maxLength: 4 },
);

/**
 * Edits the hand-written page as a person might, writing words that say which side wrote them.
 * @param changes - What to do.
 * @param side - A word unique to the side.
 * @returns The page.
 */
const byHand = (changes: readonly Change[], side: string): string =>
  changes.reduce((text, change) => {
    const edits: Record<Change, [RegExp | string, string]> = {
      title: ["'Plan'", `'${side}title'`],
      tag: ["home]", `home, ${side}tag]`],
      comment: ["id:", `# ${side}comment\nid:`],
      key: ["rating:", `${side}key: ${side}value\nrating:`],
      drop: [/rating: 1\.0\n/, ""],
      body: ["Two.", `${side}body.`],
      start: ["One.", `${side}start.\n\nOne.`],
      break: ["updated:", `${side}broken: [\nupdated:`],
      stray: ["id:", `${side}stray words\nid:`],
    };
    const [from, to] = edits[change];
    return text.replace(from, () => to);
  }, HAND);

/**
 * Lists the words a side wrote that the merge has to keep.
 * @param mine - What this side did.
 * @param theirs - What the other side did.
 * @param side - This side's word.
 * @returns The words.
 */
const written = (mine: readonly Change[], theirs: readonly Change[], side: string): string[] =>
  mine.flatMap((change) => {
    if (change === "drop" || (change === "title" && theirs.includes("title"))) return [];
    const suffix = { key: "value", break: "broken", stray: "stray words" };
    return [side + (suffix[change as keyof typeof suffix] ?? change)];
  });

describe("properties", PROPERTY, () => {
  it("keeps what both sides wrote by hand, and both devices end the same", () => {
    fc.assert(
      fc.property(changeArb, changeArb, (a, b) => {
        const { text } = both(HAND, byHand(a, "A"), byHand(b, "B"));
        for (const word of [...written(a, b, "A"), ...written(b, a, "B")]) {
          expect(text).toContain(word);
        }
        expectPairedMarkers(text);
      }),
      { numRuns: 4000 },
    );
  });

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

  it("never puts markers in a YAML file", () => {
    const value = fc.constantFrom("1", "two", "[a]", "[a, b]", "{ x: 1 }", "[");
    const file = fc
      .array(fc.tuple(fc.constantFrom("format", "favourites", "width", "# note"), value), {
        maxLength: 4,
      })
      .map((pairs) => pairs.map(([key, v]) => `${key}: ${v}\n`).join(""));
    const path = fc.constantFrom(".mokaye/workspace.yml", "databases/x/database.yml");
    fc.assert(
      fc.property(path, file, file, file, (name, base, a, b) => {
        const one = mergeFile(name, base, a, b, phone, laptop);
        const two = mergeFile(name, base, b, a, laptop, phone);
        expect(two.action).toBe(one.action);
        if (one.action === "write") expect(two.text).toBe(one.text);
        expect(one.text).not.toContain("mokaye:");
      }),
      { numRuns: 4000 },
    );
  });
});
