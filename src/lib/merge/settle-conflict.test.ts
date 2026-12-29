/**
 * @file Tests for reading and settling the conflicts of a page: each is found wherever it sits, settling one changes
 * nothing else, and two devices resolving end with the same page.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { mergeEntry } from "./merge";
import { conflictsIn, settleConflict } from "./settle-conflict";
import type { Meta } from "./types";

const phone: Meta = { device: "iPhone", at: "2026-12-29T09:12:00+04:00" };
const laptop: Meta = { device: 'Ana\'s "Mac"', at: "2026-12-28T18:40:00+04:00" };

/**
 * Writes a conflict block.
 * @param versions - The versions' lines.
 * @returns The block.
 */
const block = (...versions: string[]): string =>
  [
    ...versions.flatMap((text, at) => [
      `<!-- mokaye:conflict${at === 0 ? "" : "-other"} device="D${at}" at="${at}" -->`,
      ...(text === "" ? [] : [text]),
    ]),
    "<!-- mokaye:conflict-end -->",
  ].join("\n");

describe("conflictsIn", () => {
  it("lists each with who wrote its versions", () => {
    const page = mergeEntry("Meet at noon.\n", "Meet at one.\n", "Meet at two.\n", phone, laptop);
    expect(conflictsIn(page.text)).toEqual([
      {
        versions: [
          { device: 'Ana\'s "Mac"', at: laptop.at, text: "Meet at two." },
          { device: "iPhone", at: phone.at, text: "Meet at one." },
        ],
      },
    ]);
  });

  it("finds none in a page without one, or with markers that do not pair up", () => {
    expect(conflictsIn("Plain.\n")).toEqual([]);
    expect(conflictsIn('<!-- mokaye:conflict device="A" at="1" -->\nOpen.\n')).toEqual([]);
  });

  it("reads a marker that does not say who", () => {
    const [conflict] = conflictsIn(
      "<!-- mokaye:conflict x -->\na\n<!-- mokaye:conflict-other y -->\nb\n<!-- mokaye:conflict-end -->",
    );
    expect(conflict!.versions[0]).toEqual({ device: "", at: "", text: "a" });
  });
});

describe("settleConflict", () => {
  const page = `Intro.\n\n${block("One.", "Two.")}\n\n- a\n${block("- b", "- c", "- d")}\n- e\n`;

  it("changes only the place settled", () => {
    expect(settleConflict(page, 0, 1)).toBe(
      `Intro.\n\nTwo.\n\n- a\n${block("- b", "- c", "- d")}\n- e\n`,
    );
    expect(settleConflict(page, 1, 2)).toBe(
      `Intro.\n\n${block("One.", "Two.")}\n\n- a\n- d\n- e\n`,
    );
  });

  it("keeps all, leaving paragraphs apart and list items together", () => {
    const text = settleConflict(settleConflict(page, 1, "all"), 0, "all");
    expect(text).toBe("Intro.\n\nOne.\n\nTwo.\n\n- a\n- b\n- c\n- d\n- e\n");
  });

  it("removes the place when the kept version is a removal", () => {
    expect(settleConflict(`a\n${block("", "b")}\nc`, 0, 0)).toBe("a\nc");
  });

  it("ignores a place that is not there", () => {
    expect(settleConflict(page, 5, 0)).toBe(page);
  });

  it("never drops text outside the markers, whatever is chosen", () => {
    const word = fc.constantFrom("a", "- b", "", "| c |", "> d", "```");
    fc.assert(
      fc.property(word, word, word, fc.constantFrom(0, 1, "all" as const), (before, x, y, keep) => {
        const text = `start\n${before}\n${block(x, y)}\nend`;
        const settled = settleConflict(text, 0, keep);
        expect(settled.startsWith(`start\n${before}`)).toBe(true);
        expect(settled.endsWith("end")).toBe(true);
        expect(settled).not.toContain("mokaye:");
      }),
    );
  });
});
