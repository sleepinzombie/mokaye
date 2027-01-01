/**
 * @file Tests for deleting a page in the Trash for good, on a fake IndexedDB and the simulated GitHub: the delete, an
 * edit that beats it, what would be lost with it, and failures that leave the page where it was.
 */

import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { readDeletion } from "@/lib/pages/deletion";
import { setFrontMatter } from "@/lib/pages/front-matter";
import { savePage } from "@/lib/pages/save-page";
import { setMeta } from "@/lib/store/meta";
import { createDevice, download, edit, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub, failNext, type FakeGitHub } from "@/test/github/fake-github";
import { headFiles } from "@/test/github/repository";

import { deleteNow } from "./delete-now";
import { publish } from "./publish";

const AT = "2027-01-01T10:00:00+04:00";

/**
 * Makes a page's text.
 * @param id - Its id, which is also its title.
 * @param extra - More front matter lines.
 * @returns The text.
 */
const page = (id: string, extra = ""): string =>
  `---\nid: ${id}\ntitle: ${id}\n${extra}updated: ${AT}\n---\n\nText of ${id}.\n`;

const FILES = {
  "pages/a.md": page("a", `trashed: ${AT}\n`),
  "pages/b.md": page("b", "parent: a\n"),
  "pages/c.md": page("c"),
};

/**
 * Makes a device that holds the pages.
 * @param github - The GitHub.
 * @returns The device.
 */
const ready = async (github: FakeGitHub): Promise<Device> => {
  const device = createDevice(github);
  const { owner, name, branch } = github.repo;
  await setMeta(device.db, "repo", { owner, name });
  await setMeta(device.db, "branch", branch);
  await download(device);
  return device;
};

/**
 * Lists the files GitHub holds.
 * @param github - The GitHub.
 * @returns Their paths.
 */
const onGitHub = (github: FakeGitHub): string[] => [...headFiles(github.repo).keys()].sort();

/**
 * Lists the files on a device.
 * @param device - The device.
 * @returns Their paths.
 */
const onDevice = async (device: Device): Promise<string[]> =>
  (await device.db.files.toArray()).map((row) => row.path);

describe("deleting a page in the Trash for good", () => {
  it("deletes it and the pages under it at once, and nothing else that waits", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    await edit(device, "pages/c.md", "Text of c.", "Not sent yet.");

    expect(await deleteNow(device.client, device.db, "a")).toEqual({ ok: true });
    expect(onGitHub(github)).toEqual(["pages/c.md"]);
    expect(headFiles(github.repo).get("pages/c.md")?.toString()).toBe(FILES["pages/c.md"]);
    expect(await onDevice(device)).toEqual(["pages/c.md"]);
    // The copy is at the new commit, so the next publish goes on top of it.
    expect(await publish(device.client, device.db)).toEqual({ ok: true });
  });

  it("keeps the pages when another device edited one of them", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    const laptop = await ready(github);
    await edit(laptop, "pages/b.md", "Text of b.", "Written on the laptop.");
    await publish(laptop.client, laptop.db);

    expect(await deleteNow(device.client, device.db, "a")).toEqual({
      ok: false,
      reason: "changed",
    });
    expect(onGitHub(github)).toEqual(Object.keys(FILES));
    expect(await textOn(device, "pages/b.md")).toContain("Written on the laptop.");
  });

  it("leaves everything as it was when the delete does not reach GitHub", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    await edit(device, "pages/b.md", "Text of b.", "Not sent yet.");
    const before = await device.db.files.toArray();
    failNext(github, "commit", "offline");

    expect(await deleteNow(device.client, device.db, "a")).toEqual({
      ok: false,
      reason: "offline",
    });
    expect(await device.db.files.toArray()).toEqual(before);
    expect(onGitHub(github)).toEqual(Object.keys(FILES));
  });

  it("finds that the delete landed although the reply was lost", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    failNext(github, "commit", "lost");

    expect(await deleteNow(device.client, device.db, "a")).toEqual({ ok: true });
    expect(await onDevice(device)).toEqual(["pages/c.md"]);
  });

  it("removes a page that was never published, without a commit", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    const content = page("d", `trashed: ${AT}\n`);
    await savePage(device.db, { path: "pages/d.md", loaded: "", edited: content });
    const commits = github.repo.commits.size;

    expect((await readDeletion(device.db, "d"))?.unsent).toBe("never");
    expect(await deleteNow(device.client, device.db, "d")).toEqual({ ok: true });
    expect(github.repo.commits.size).toBe(commits);
    expect(await onDevice(device)).not.toContain("pages/d.md");
  });

  it("counts unpublished writing as lost, and moving to the Trash as not", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    const loaded = (await textOn(device, "pages/c.md"))!;
    const edited = setFrontMatter(loaded, "trashed", AT)!;
    await savePage(device.db, { path: "pages/c.md", loaded, edited });
    expect((await readDeletion(device.db, "c"))?.unsent).toBe("none");

    await edit(device, "pages/c.md", "Text of c.", "More.");
    expect((await readDeletion(device.db, "c"))?.unsent).toBe("changes");
  });

  it("refuses a page that is not in the Trash", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);

    expect(await deleteNow(device.client, device.db, "c")).toMatchObject({ ok: false });
    expect(onGitHub(github)).toEqual(Object.keys(FILES));
  });
});
