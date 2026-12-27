/**
 * @file Tests for turning the old scratch text into a page: once, only when it was edited, and with nothing left out.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { textStorage } from "@/test/text-storage";

import { adoptScratch } from "./adopt-scratch";
import { listPages } from "./list-pages";
import { STARTER_MARKDOWN } from "./starter";
import { SCRATCH_KEY } from "./storage-keys";

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`test-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

it.each([
  ["a plain heading", "# My tries\n\nText\n", "My tries", "\n---\n\nText\n"],
  ["a formatted heading", "# My *tries*\n", "Scratch page", "\n---\n\n# My *tries*\n"],
  ["no heading", "Text", "Scratch page", "\n---\n\nText"],
])("makes a page of a text with %s", async (_name, text, title, end) => {
  const storage = textStorage({ [SCRATCH_KEY]: text });
  await adoptScratch(db, storage);
  const files = await db.files.toArray();
  expect(listPages(files).map((page) => page.title)).toEqual([title]);
  expect(files[0]?.content?.endsWith(end)).toBe(true);
  expect(files[0]).toMatchObject({ base: null, dirty: true });
  expect(storage.map.size).toBe(0);
});

it("makes one page when two tabs do it together", async () => {
  const [one, two] = [1, 2].map(() => textStorage({ [SCRATCH_KEY]: "# Tries\n" }));
  await Promise.all([adoptScratch(db, one!), adoptScratch(db, two!)]);
  expect(await db.files.count()).toBe(1);
});

it.each([
  ["was never edited", STARTER_MARKDOWN],
  ["is empty", "\n"],
])("makes no page of a text that %s", async (_name, text) => {
  const storage = textStorage({ [SCRATCH_KEY]: text });
  await adoptScratch(db, storage);
  expect(await db.files.count()).toBe(0);
  expect(storage.map.size).toBe(0);
});
