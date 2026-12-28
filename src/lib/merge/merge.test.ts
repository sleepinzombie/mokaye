/**
 * @file Tests for the three-way merge: realistic scenarios first, then property tests that throw
 * thousands of random edit pairs at it and check the guarantees the sync engine depends on.
 *
 * In the property tests every line is a unique token: `b*` come from the base, `L*` were written
 * on the local side and `R*` on the remote side, so we can tell exactly whose text ended up where.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { stringify } from "yaml";

import { hasConflicts, resolveConflicts } from "@/lib/merge/conflicts";
import { mergeEntry } from "@/lib/merge/merge";
import type { Meta } from "@/lib/merge/types";
import { readFrontMatter, splitPage } from "@/lib/pages/front-matter";

const phone: Meta = { device: "iPhone", at: "2026-12-12T10:02:45+04:00" };
const laptop: Meta = { device: "MacBook", at: "2026-12-12T10:03:10+04:00" };

const baseFront = {
  id: "k3f9x2a7qd",
  title: "Launch plan",
  tags: ["work"],
  created: "2026-12-12T09:14:02+04:00",
  updated: "2026-12-12T09:14:02+04:00",
};

/**
 * Writes front matter and a body as a page file.
 * @param doc - The parts.
 * @param doc.front - The front matter.
 * @param doc.body - The body.
 * @returns The file.
 */
const serializeFile = ({ front, body }: { front: object; body: string }) =>
  `---\n${stringify(front, { lineWidth: 0 })}---\n${body}`;

/**
 * Reads a page file back.
 * @param text - The file.
 * @returns Its front matter and body.
 */
const parseFile = (text: string) => ({
  front: readFrontMatter(text).values,
  body: splitPage(text).body,
});

const NUM_RUNS = 3000;

// The properties run thousands of random cases, so their time varies with the machine. Vitest's default
// limit of 5 seconds is close to what the slowest takes on a busy CI runner, so they get far more room
// instead of fewer runs, which would weaken what they check.
const PROPERTY_TIMEOUT_MS = 30_000;

/**
 * Builds a page file from front matter and a body.
 * @param front - The front matter.
 * @param body - The Markdown body.
 * @returns The file text.
 */
const page = (front: Record<string, unknown>, body: string) => serializeFile({ front, body });

/**
 * Merges as the phone sees it: phone local, laptop remote.
 * @param base - The last synced version.
 * @param a - The phone's version.
 * @param b - The laptop's version.
 * @returns The merge result.
 */
const merge = (base: string | null, a: string | null, b: string | null) =>
  mergeEntry(base, a, b, phone, laptop);

/**
 * Merges as the laptop sees it: laptop local, phone remote.
 * @param base - The last synced version.
 * @param a - The phone's version.
 * @param b - The laptop's version.
 * @returns The merge result.
 */
const mergeFlipped = (base: string | null, a: string | null, b: string | null) =>
  mergeEntry(base, b, a, laptop, phone);

/**
 * Builds a body of numbered paragraphs.
 * @param count - How many paragraphs.
 * @returns The body text.
 */
const paragraphs = (count: number) =>
  Array.from({ length: count }, (_, i) => `Paragraph ${i + 1} text.`).join("\n\n") + "\n";

describe("scenarios", () => {
  const base = page(baseFront, paragraphs(6));

  it("edits in different paragraphs merge silently", () => {
    const a = base.replace("Paragraph 1 text.", "Paragraph 1 edited on the phone.");
    const b = base.replace("Paragraph 5 text.", "Paragraph 5 edited on the laptop.");
    const m = merge(base, a, b);
    expect(m.conflicts).toBe(0);
    expect(m.text).toContain("edited on the phone");
    expect(m.text).toContain("edited on the laptop");
    expect(hasConflicts(m.text)).toBe(false);
    expect(mergeFlipped(base, a, b).text).toBe(m.text);
  });

  it("the same paragraph edited on both sides keeps both versions with markers", () => {
    const a = base.replace("Paragraph 3 text.", "Paragraph 3, phone version.");
    const b = base.replace("Paragraph 3 text.", "Paragraph 3, laptop version.");
    const m = merge(base, a, b);
    expect(m.conflicts).toBe(1);
    expect(m.text).toContain("phone version");
    expect(m.text).toContain("laptop version");
    expect(m.text).toContain('<!-- mokaye:conflict device="MacBook"');
    expect(m.text).toContain('<!-- mokaye:conflict-other device="iPhone"');
    expect(mergeFlipped(base, a, b).text).toBe(m.text);
    expect(resolveConflicts(m.text, "first")).toContain("laptop version");
    expect(resolveConflicts(m.text, "first")).not.toContain("phone version");
    expect(resolveConflicts(m.text, "second")).toContain("phone version");
    const both = resolveConflicts(m.text, "both");
    expect(both).toContain("phone version");
    expect(both).toContain("laptop version");
    expect(hasConflicts(both)).toBe(false);
  });

  it("both devices appending to the end of a page keep both, without a conflict card", () => {
    const a = `${base}Added on the phone.\n`;
    const b = `${base}Added on the laptop.\n`;
    const m = merge(base, a, b);
    expect(m.conflicts).toBe(0);
    expect(m.text).toContain("Added on the phone.");
    expect(m.text).toContain("Added on the laptop.");
    expect(mergeFlipped(base, a, b).text).toBe(m.text);
  });

  it("one side edits while the other deletes a paragraph: a conflict that keeps the edit", () => {
    const a = base.replace("Paragraph 2 text.", "Paragraph 2 edited.");
    const b = base.replace("Paragraph 2 text.\n\n", "");
    const m = merge(base, a, b);
    expect(m.conflicts).toBe(1);
    expect(m.text).toContain("Paragraph 2 edited.");
  });

  it("front matter: different keys merge, tags are a set merge, updated takes the latest", () => {
    const a = page(
      {
        ...baseFront,
        title: "Launch plan v2",
        tags: ["work", "q1"],
        updated: "2026-12-12T10:00:00+04:00",
      },
      paragraphs(6),
    );
    const b = page(
      { ...baseFront, icon: "🚀", tags: ["work", "urgent"], updated: "2026-12-12T10:05:00+04:00" },
      paragraphs(6),
    );
    const front = parseFile(merge(base, a, b).text).front;
    expect(front.title).toBe("Launch plan v2");
    expect(front.icon).toBe("🚀");
    expect(front.tags).toEqual(["work", "q1", "urgent"]);
    expect(front.updated).toBe("2026-12-12T10:05:00+04:00");
    expect(merge(base, a, b).text).toBe(mergeFlipped(base, a, b).text);
  });

  it("front matter: the same key changed on both sides goes to the later edit", () => {
    const a = page(
      { ...baseFront, title: "Phone title", updated: "2026-12-12T10:00:00+04:00" },
      paragraphs(6),
    );
    const b = page(
      { ...baseFront, title: "Laptop title", updated: "2026-12-12T10:05:00+04:00" },
      paragraphs(6),
    );
    expect(parseFile(merge(base, a, b).text).front.title).toBe("Laptop title");
    expect(parseFile(mergeFlipped(base, a, b).text).front.title).toBe("Laptop title");
  });

  it("a tag removed on one side and untouched on the other is removed", () => {
    const original = page({ ...baseFront, tags: ["work", "old"] }, paragraphs(2));
    const a = page({ ...baseFront, tags: ["work"] }, paragraphs(2));
    const b = page({ ...baseFront, tags: ["work", "old", "new"] }, paragraphs(2));
    expect(parseFile(merge(original, a, b).text).front.tags).toEqual(["work", "new"]);
  });

  it("an untouched file keeps its key order and formatting", () => {
    const m = merge(base, base, base.replace("Paragraph 1 text.", "Edited."));
    expect(m.text.startsWith("---\nid: k3f9x2a7qd\ntitle: Launch plan\n")).toBe(true);
  });

  it("deleted on one side and edited on the other: the edit survives", () => {
    const edited = base.replace("Paragraph 1 text.", "Edited.");
    expect(merge(base, null, edited)).toMatchObject({ action: "write", text: edited });
    expect(merge(base, edited, null)).toMatchObject({ action: "write", text: edited });
    expect(merge(base, null, base)).toMatchObject({ action: "delete" });
    expect(merge(base, null, null)).toMatchObject({ action: "delete" });
  });

  it("the same journal day created on two devices keeps both, in the same order on both", () => {
    const a = page(
      {
        id: "j1",
        title: "2026-12-12",
        created: "2026-12-12T08:00:00+04:00",
        updated: "2026-12-12T08:30:00+04:00",
      },
      "Grateful for the quiet morning.\n",
    );
    const b = page(
      {
        id: "j1",
        title: "2026-12-12",
        created: "2026-12-12T09:00:00+04:00",
        updated: "2026-12-12T09:10:00+04:00",
      },
      "Focus: finish the launch copy.\n",
    );
    const m = merge(null, a, b);
    expect(m.text).toContain("quiet morning");
    expect(m.text).toContain("launch copy");
    expect(mergeFlipped(null, a, b).text).toBe(m.text);
    expect(parseFile(m.text).front.updated).toBe("2026-12-12T09:10:00+04:00");
  });

  it("files without front matter merge too", () => {
    const m = merge("one\n\ntwo\n\nthree\n", "ONE\n\ntwo\n\nthree\n", "one\n\ntwo\n\nTHREE\n");
    expect(m.text).toBe("ONE\n\ntwo\n\nTHREE\n");
  });

  it("different words of the same paragraph merge silently; the same word conflicts", () => {
    const original = "Intro.\n\nMeet at 3pm in room 1 with the team.\n\nOutro.\n";
    const phoneEdit = original.replace("3pm", "5pm");
    const laptopEdit = original.replace("room 1", "room 4");
    const m = merge(original, phoneEdit, laptopEdit);
    expect(m.conflicts).toBe(0);
    expect(m.text).toBe("Intro.\n\nMeet at 5pm in room 4 with the team.\n\nOutro.\n");
    expect(mergeFlipped(original, phoneEdit, laptopEdit).text).toBe(m.text);

    const clash = merge(original, phoneEdit, original.replace("3pm", "4pm"));
    expect(clash.conflicts).toBe(1);
    expect(clash.text).toContain("5pm");
    expect(clash.text).toContain("4pm");
  });

  it("a typo fix and an added sentence in the same paragraph merge silently", () => {
    const original = "First thoughts on the launch.\n\nThe plan is to ship on Frday.\n\nNotes.\n";
    const typo = original.replace("Frday", "Friday");
    const added = original.replace("on Frday.", "on Frday. Marketing needs a week.");
    const m = merge(original, typo, added);
    expect(m.conflicts).toBe(0);
    expect(m.text).toContain("Friday. Marketing needs a week.");
  });

  it("merges a 5,000 line page with 40 edits per side quickly", () => {
    const lines = Array.from({ length: 5000 }, (_, i) => `Line ${i}`);
    /**
     * Rewrites every 120th line, starting at an offset, to simulate scattered edits.
     * @param offset - Which line in each block of 120 to edit.
     * @returns The edited page.
     */
    const edit = (offset: number) =>
      lines.map((line, i) => (i % 120 === offset ? `${line} edited` : line)).join("\n");
    const started = performance.now();
    const m = merge(lines.join("\n"), edit(10), edit(70));
    expect(m.conflicts).toBe(0);
    expect(performance.now() - started).toBeLessThan(500);
  });
});

type Op = { kind: "del" | "mod" | "ins"; at: number };

const opArb = fc.record({
  kind: fc.constantFrom<Op["kind"]>("del", "mod", "ins"),
  at: fc.nat(40),
});
const editsArb = fc.array(opArb, { maxLength: 5 });
const baseArb = fc
  .integer({ min: 0, max: 12 })
  .map((count) => Array.from({ length: count }, (_, i) => `b${i}`));
const fileArb = fc.record({ base: baseArb, localOps: editsArb, remoteOps: editsArb });

/**
 * Applies random edits to a list of unique tokens.
 * @param lines - The tokens to start from.
 * @param ops - The edits: delete, modify or insert at a position.
 * @param tag - A letter that makes the new tokens unique to one side.
 * @returns The edited tokens.
 */
const apply = (lines: string[], ops: Op[], tag: string): string[] => {
  const out = [...lines];
  let n = 0;
  for (const op of ops) {
    if (op.kind === "ins") {
      out.splice(op.at % (out.length + 1), 0, `${tag}i${n++}`);
    } else if (out.length > 0) {
      const index = op.at % out.length;
      if (op.kind === "del") out.splice(index, 1);
      else out[index] = `${tag}m${n++}`;
    }
  }
  return out;
};

/**
 * Joins tokens into a body, one per line.
 * @param lines - The tokens.
 * @returns The body text.
 */
const body = (lines: string[]) => lines.join("\n");

describe("properties", { timeout: PROPERTY_TIMEOUT_MS }, () => {
  it("never loses text: every line either device wrote or kept appears in the merge", () => {
    fc.assert(
      fc.property(fileArb, ({ base, localOps, remoteOps }) => {
        const local = apply(base, localOps, "L");
        const remote = apply(base, remoteOps, "R");
        const merged = merge(body(base), body(local), body(remote)).text;
        for (const token of local.filter((line) => line.startsWith("L"))) {
          expect(merged).toContain(token);
        }
        for (const token of remote.filter((line) => line.startsWith("R"))) {
          expect(merged).toContain(token);
        }
        for (const token of base) {
          if (local.includes(token) && remote.includes(token)) {
            expect(merged.split("\n")).toContain(token);
          }
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("is symmetric: both devices produce byte-identical files", () => {
    fc.assert(
      fc.property(fileArb, ({ base, localOps, remoteOps }) => {
        const a = body(apply(base, localOps, "L"));
        const b = body(apply(base, remoteOps, "R"));
        expect(merge(body(base), a, b)).toEqual(mergeFlipped(body(base), a, b));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("an unchanged side takes the other side's file exactly", () => {
    fc.assert(
      fc.property(fileArb, ({ base, remoteOps }) => {
        const original = body(base);
        const edited = body(apply(base, remoteOps, "R"));
        expect(merge(original, original, edited).text).toBe(edited);
        expect(merge(original, edited, original).text).toBe(edited);
        expect(merge(original, edited, edited).text).toBe(edited);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("resolving every conflict with Keep both leaves no markers and no lost lines", () => {
    fc.assert(
      fc.property(fileArb, ({ base, localOps, remoteOps }) => {
        const local = apply(base, localOps, "L");
        const remote = apply(base, remoteOps, "R");
        const merged = merge(body(base), body(local), body(remote)).text;
        const both = resolveConflicts(merged, "both");
        expect(hasConflicts(both)).toBe(false);
        expect(both).not.toContain("mokaye:conflict");
        for (const token of local.filter((line) => line.startsWith("L"))) {
          expect(both).toContain(token);
        }
        for (const token of remote.filter((line) => line.startsWith("R"))) {
          expect(both).toContain(token);
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("Keep this and Keep the other: every line survives in at least one of them", () => {
    fc.assert(
      fc.property(fileArb, ({ base, localOps, remoteOps }) => {
        const m = merge(
          body(base),
          body(apply(base, localOps, "L")),
          body(apply(base, remoteOps, "R")),
        );
        const first = resolveConflicts(m.text, "first").split("\n");
        const second = resolveConflicts(m.text, "second").split("\n");
        expect(hasConflicts(resolveConflicts(m.text, "first"))).toBe(false);
        for (const line of resolveConflicts(m.text, "both").split("\n")) {
          expect(first.includes(line) || second.includes(line)).toBe(true);
        }
        if (m.conflicts === 0) expect(first).toEqual(second);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("word level: edits inside one paragraph never lose a word and stay symmetric", () => {
    /**
     * Wraps words into a page body with a paragraph on each side.
     * @param words - The words of the middle paragraph.
     * @returns The body text.
     */
    const toText = (words: string[]) => `Intro.\n\n${words.join(" ")}\n\nOutro.\n`;
    fc.assert(
      fc.property(fileArb, ({ base, localOps, remoteOps }) => {
        const local = apply(base, localOps, "L");
        const remote = apply(base, remoteOps, "R");
        const m = merge(toText(base), toText(local), toText(remote));
        expect(m).toEqual(mergeFlipped(toText(base), toText(local), toText(remote)));
        const both = resolveConflicts(m.text, "both");
        for (const word of local.filter((w) => w.startsWith("L"))) {
          expect(m.text).toContain(word);
          expect(both).toContain(word);
        }
        for (const word of remote.filter((w) => w.startsWith("R"))) {
          expect(m.text).toContain(word);
          expect(both).toContain(word);
        }
        for (const word of base) {
          if (local.includes(word) && remote.includes(word)) expect(m.text).toContain(word);
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("front matter: symmetric, parseable, and tags added by either side survive", () => {
    const tagPool = ["a", "b", "c", "d"];
    const times = [
      "2026-12-12T10:00:00+04:00",
      "2026-12-12T10:05:00+04:00",
      "2026-12-12T10:05:00+04:00",
      "2026-12-12T11:30:00+04:00",
    ];
    const frontArb = fc.record({
      title: fc.constantFrom("Alpha", "Beta", "Gamma"),
      tags: fc.subarray(tagPool),
      updated: fc.constantFrom(...times),
    });
    /**
     * Builds a one-paragraph page from random front matter.
     * @param front - The random fields.
     * @param front.title - The page title.
     * @param front.tags - The tags.
     * @param front.updated - The update time.
     * @returns The file text.
     */
    const make = (front: { title: string; tags: string[]; updated: string }) =>
      page({ id: "x", ...front }, "text\n");

    fc.assert(
      fc.property(frontArb, frontArb, frontArb, (b0, a0, b1) => {
        const original = make(b0);
        const a = make(a0);
        const b = make(b1);
        const m = merge(original, a, b);
        expect(m).toEqual(mergeFlipped(original, a, b));
        const front = parseFile(m.text).front;
        const tags = (front.tags ?? []) as string[];
        for (const tag of a0.tags) if (!b0.tags.includes(tag)) expect(tags).toContain(tag);
        for (const tag of b1.tags) if (!b0.tags.includes(tag)) expect(tags).toContain(tag);
        for (const tag of b0.tags) {
          if (!a0.tags.includes(tag) && !b1.tags.includes(tag)) expect(tags).not.toContain(tag);
        }
        expect(parseFile(serializeFile(parseFile(m.text))).front).toEqual(front);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("add/add: two devices creating the same path keep everything, symmetrically", () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom("x", "y", "z"), { maxLength: 4 }),
        fc.array(fc.constantFrom("p", "q"), { maxLength: 4 }),
        (la, lb) => {
          const a = page({ id: "j", updated: "2026-12-12T10:00:00+04:00" }, `${la.join("\n")}\n`);
          const b = page({ id: "j", updated: "2026-12-12T11:30:00+04:00" }, `${lb.join("\n")}\n`);
          const m = merge(null, a, b);
          expect(m).toEqual(mergeFlipped(null, a, b));
          for (const token of [...la, ...lb]) expect(parseFile(m.text).body).toContain(token);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});
