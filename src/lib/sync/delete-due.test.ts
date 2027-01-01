/**
 * @file Tests for deleting pages left in the Trash, on a fake IndexedDB and the simulated GitHub: what is due, the
 * delete going out with Publish all, an edit that beats it, and a failure that leaves the page restorable.
 */

import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { readTrash, restorePage } from "@/lib/pages/trash";
import { setMeta } from "@/lib/store/meta";
import { createDevice, download, edit, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub, failNext, type FakeGitHub } from "@/test/github/fake-github";
import { commitElsewhere, headFiles } from "@/test/github/repository";

import { dueFiles } from "./delete-due";
import { publish } from "./publish";

const LONG_AGO = "2026-01-01T10:00:00+04:00";

/**
 * Makes a page's text.
 * @param id - Its id, which is also its title.
 * @param extra - More front matter lines.
 * @returns The text.
 */
const page = (id: string, extra = ""): string =>
  `---\nid: ${id}\ntitle: ${id}\n${extra}updated: ${LONG_AGO}\n---\n\nText of ${id}.\n`;

const FILES = {
  "pages/a.md": page("a", `trashed: ${LONG_AGO}\n`),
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

describe("deleting what has been in the Trash for 30 days", () => {
  it("goes out with Publish all, with the pages under it, and not with one page", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    expect((await readTrash(device.db))[0]).toMatchObject({ id: "a", due: true, subpages: 1 });

    await publish(device.client, device.db, ["pages/c.md"]);
    expect(onGitHub(github)).toHaveLength(3);

    expect(await publish(device.client, device.db)).toEqual({ ok: true });
    expect(onGitHub(github)).toEqual(["pages/c.md"]);
    expect((await device.db.files.toArray()).map((row) => row.path)).toEqual(["pages/c.md"]);
  });

  it("leaves a page that was edited on another device, and the pages under it", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    const laptop = await ready(github);
    await edit(laptop, "pages/a.md", "Text of a.", "Written on the laptop.");
    await publish(laptop.client, laptop.db);

    expect(await publish(device.client, device.db)).toEqual({ ok: true });
    expect(onGitHub(github)).toEqual(Object.keys(FILES));
    expect(await textOn(device, "pages/a.md")).toContain("Written on the laptop.");
  });

  it("waits for the next publish when an edit lands while it is on its way", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    const { graphql } = device.client;
    /**
     * Has another device publish an edit, then sends.
     * @param query - The GraphQL document.
     * @param variables - Its variables.
     * @returns GitHub's answer.
     */
    const delayed: typeof graphql = async (query, variables) => {
      device.client.graphql = graphql;
      commitElsewhere(github.repo, { "pages/a.md": page("a", "note: kept\n") });
      return graphql(query, variables);
    };
    device.client.graphql = delayed;

    await publish(device.client, device.db);

    expect(onGitHub(github)).toEqual(Object.keys(FILES));
    expect(await textOn(device, "pages/a.md")).toContain("note: kept");
    expect(await textOn(device, "pages/b.md")).toBe(FILES["pages/b.md"]);
  });

  it("waits while a page under it was edited recently or is not published", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    await edit(device, "pages/b.md", "Text of b.", "Changed here.");

    expect(await dueFiles(device.db)).toEqual([]);
  });

  it("keeps a page restored before it was published", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    await restorePage(device.db, "a");
    await publish(device.client, device.db);

    expect(onGitHub(github)).toEqual(Object.keys(FILES));
  });

  it("gives the pages back when the delete does not reach GitHub", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    failNext(github, "commit", "offline");

    expect(await publish(device.client, device.db)).toMatchObject({ ok: false });
    expect(await textOn(device, "pages/a.md")).toBe(FILES["pages/a.md"]);
    expect((await readTrash(device.db))[0]?.due).toBe(true);
    expect(await publish(device.client, device.db)).toEqual({ ok: true });
    expect(onGitHub(github)).toEqual(["pages/c.md"]);
  });

  it("finds that a delete landed although the reply was lost", async () => {
    const github = createFakeGitHub(FILES);
    const device = await ready(github);
    failNext(github, "commit", "lost");

    expect(await publish(device.client, device.db)).toEqual({ ok: true });
    expect(onGitHub(github)).toEqual(["pages/c.md"]);
    expect((await device.db.files.toArray()).map((row) => row.path)).toEqual(["pages/c.md"]);
  });
});
