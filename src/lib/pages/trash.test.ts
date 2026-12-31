/**
 * @file Tests for the Trash: what is out of sight, bringing a page back, and two devices where one trashes a page the
 * other edits, on a fake IndexedDB and the simulated GitHub.
 */

import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { setMeta } from "@/lib/store/meta";
import { publish } from "@/lib/sync/publish";
import { pullChanges } from "@/lib/sync/pull";
import { createDevice, download, edit, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub } from "@/test/github/fake-github";

import { setFrontMatter } from "./front-matter";
import { readLibrary } from "./read-library";
import { savePage } from "./save-page";
import { readTrash, restorePage, trashStateOf } from "./trash";

/**
 * Makes a page's text.
 * @param id - Its id, which is also its title.
 * @param parent - Its parent's id.
 * @returns The text.
 */
const page = (id: string, parent = ""): string =>
  `---\nid: ${id}\ntitle: ${id}\n${parent && `parent: ${parent}\n`}---\n\nText of ${id}.\n`;

const FILES = {
  "pages/a.md": page("a"),
  "pages/b.md": page("b", "a"),
  "pages/c.md": page("c", "b"),
};

/**
 * Makes a device that holds the pages.
 * @param github - The GitHub.
 * @returns The device.
 */
const ready = async (github = createFakeGitHub(FILES)): Promise<Device> => {
  const device = createDevice(github);
  const { owner, name, branch } = github.repo;
  await setMeta(device.db, "repo", { owner, name });
  await setMeta(device.db, "branch", branch);
  await download(device);
  return device;
};

/**
 * Moves a page to the Trash, as the app does.
 * @param device - The device.
 * @param id - The page.
 * @param at - When.
 */
const bin = async (device: Device, id: string, at = "2027-01-01T10:00:00+04:00") => {
  const path = `pages/${id}.md`;
  const loaded = (await textOn(device, path))!;
  await savePage(device.db, { path, loaded, edited: setFrontMatter(loaded, "trashed", at)! });
};

/**
 * Lists the ids the tree shows, parents before children.
 * @param device - The device.
 * @returns The ids.
 */
const shown = async (device: Device): Promise<string[]> => {
  const ids: string[] = [];
  let level = (await readLibrary(device.db)).items;
  while (level.length > 0) {
    ids.push(...level.map((item) => item.id));
    level = level.flatMap((item) => [...item.children]);
  }
  return ids;
};

describe("the Trash", () => {
  it("takes the pages under one out of sight with it, unchanged, and gives them back", async () => {
    const device = await ready();
    await bin(device, "b");

    expect(await shown(device)).toEqual(["a"]);
    expect(await textOn(device, "pages/c.md")).toBe(FILES["pages/c.md"]);
    expect(await trashStateOf(device.db, "pages/b.md")).toBe("self");
    expect(await trashStateOf(device.db, "pages/c.md")).toBe("under");
    expect((await readTrash(device.db)).map((row) => row.id)).toEqual(["b"]);

    await restorePage(device.db, "b");
    expect(await shown(device)).toEqual(["a", "b", "c"]);
  });

  it("brings a page back to the top level when a page above it is still there", async () => {
    const device = await ready();
    await bin(device, "c", "2027-01-01T09:00:00+04:00");
    await bin(device, "a");
    expect((await readTrash(device.db)).map((row) => row.id)).toEqual(["a", "c"]);

    await restorePage(device.db, "c");
    expect(await shown(device)).toEqual(["c"]);
    expect(await textOn(device, "pages/c.md")).toContain('parent: ""');
  });

  it("keeps both when one device trashes a page the other edits", async () => {
    const github = createFakeGitHub(FILES);
    const phone = await ready(github);
    const laptop = await ready(github);
    await bin(phone, "b");
    await edit(laptop, "pages/b.md", "Text of b.", "Written on the laptop.");
    await publish(phone.client, phone.db);
    await publish(laptop.client, laptop.db);
    await pullChanges(phone.client, phone.db);

    for (const device of [phone, laptop]) {
      expect(await textOn(device, "pages/b.md")).toContain("Written on the laptop.");
      expect(await trashStateOf(device.db, "pages/b.md")).toBe("self");
    }
    expect(await textOn(phone, "pages/b.md")).toBe(await textOn(laptop, "pages/b.md"));
  });
});
