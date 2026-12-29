/**
 * @file Tests for what the app says about sync: what the pill picks, and what is read from the device after
 * publishing, looking and failing, against the simulated GitHub.
 */

import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { addFile, deleteFile } from "@/lib/store/files";
import { getMeta, setMeta } from "@/lib/store/meta";
import { createDevice, download, edit, type Device } from "@/test/github/device";
import { createFakeGitHub, failNext, type FakeGitHub } from "@/test/github/fake-github";
import { commitElsewhere } from "@/test/github/repository";

import { chooseDeviceName } from "./device-name";
import { overdue, readStatus, REMIND_AFTER } from "./follow-status";
import { publish } from "./publish";
import { pullChanges } from "./pull";
import { pillOf, type SyncStatus } from "./status";

const PAGE = "pages/plan--aaaaaaaaaa.md";
const SETTINGS = ".mokaye/workspace.yml";

let github: FakeGitHub;
let device: Device;

beforeEach(async () => {
  github = createFakeGitHub({
    [PAGE]: "---\nid: aaaaaaaaaa\ntitle: Plan\n---\nOne.\n",
    [SETTINGS]: "format: 1\nwidth: wide\n",
  });
  device = createDevice(github);
  const { owner, name, branch } = github.repo;
  await setMeta(device.db, "repo", { owner, name });
  await setMeta(device.db, "branch", branch);
  await download(device);
});

/**
 * Reads the status.
 * @returns The status.
 */
const status = async () => (await readStatus(device.db))!;

/**
 * Looks for changes.
 * @returns What was left behind.
 */
const look = () => pullChanges(device.client, device.db, () => false);

/**
 * Publishes everything.
 * @returns The result.
 */
const send = () => publish(device.client, device.db);

describe("readStatus", () => {
  it("is nothing before the first download", async () => {
    expect(await readStatus(createDevice(github).db)).toBeNull();
  });

  it("names what waits, and since when", async () => {
    expect((await status()).waiting).toEqual([]);
    await edit(device, PAGE, "One.", "Two.");
    await addFile(device.db, "other.md", "x");
    expect((await status()).waiting).toEqual([
      { path: "other.md", name: "other.md", href: null },
      { path: PAGE, name: "Plan", href: "/page?id=aaaaaaaaaa" },
    ]);
    expect(await overdue(device.db)).toBe(0);
    expect(await overdue(device.db, Date.now() + REMIND_AFTER + 1000)).toBe(2);
  });

  it("counts from the first change, and starts again once published", async () => {
    await edit(device, PAGE, "One.", "Two.");
    const since = (await device.db.files.get(PAGE))!.since!;
    await edit(device, PAGE, "Two.", "Three.");
    expect((await device.db.files.get(PAGE))!.since).toBe(since);
    await send();
    expect((await device.db.files.get(PAGE))!.since).toBeUndefined();
  });

  it("says a deleted page waits", async () => {
    await deleteFile(device.db, PAGE);
    expect((await status()).waiting).toMatchObject([{ name: "Deleted: plan", href: null }]);
  });

  it("remembers when it looked and published", async () => {
    expect(await status()).toMatchObject({ checkedAt: "", publishedAt: "", problem: null });
    await look();
    expect((await status()).checkedAt).not.toBe("");
    await edit(device, PAGE, "One.", "Two.");
    await send();
    expect((await status()).publishedAt).not.toBe("");
  });

  it("forgets a lost connection once GitHub answers", async () => {
    await edit(device, PAGE, "One.", "Two.");
    failNext(github, "branches", "offline");
    await send();
    expect((await status()).problem).toBe("offline");
    await look();
    expect((await status()).problem).toBeNull();
  });

  it("keeps a refused publish after a look that works", async () => {
    await edit(device, PAGE, "One.", "Two.");
    github.repo.canWrite = false;
    await send();
    await look();
    expect((await status()).problem).toBe("forbidden");
    github.repo.canWrite = true;
    await send();
    expect((await status()).problem).toBeNull();
  });

  it("records why a look failed", async () => {
    failNext(github, "branches", "offline");
    await expect(look()).rejects.toThrow();
    expect((await status()).problem).toBe("offline");
    commitElsewhere(github.repo, { [SETTINGS]: "format: 2\n" });
    await look();
    expect((await status()).problem).toBe("newer");
  });

  it("names what could not be brought in, until it can be", async () => {
    await edit(device, SETTINGS, "wide", "full");
    commitElsewhere(github.repo, { [SETTINGS]: "format: 1\nwidth: narrow\n" });
    await look();
    expect((await status()).left).toEqual([SETTINGS]);
    await edit(device, SETTINGS, "full", "narrow");
    await look();
    expect((await status()).left).toEqual([]);
  });

  it("uses the chosen device name, and the guess when it is cleared", async () => {
    await chooseDeviceName(device.db, "  Kitchen   laptop ");
    expect((await status()).device).toBe("Kitchen laptop");
    await edit(device, PAGE, "One.", "Two.");
    await send();
    expect(github.repo.commits.get(github.repo.head!)?.message).toBe(
      "Update 1 page from Kitchen laptop",
    );
    await chooseDeviceName(device.db, " ");
    expect(await getMeta(device.db, "deviceName")).toBeUndefined();
  });
});

describe("pillOf", () => {
  const base: SyncStatus = {
    ...{ waiting: [], busy: false, online: true, problem: null, left: [] },
    ...{ publishedAt: "", checkedAt: "", device: "Mac" },
  };
  const waiting = [{ path: "a", name: "A", href: null }];

  it.each<[Partial<SyncStatus>, string]>([
    [{}, "Published"],
    [{ waiting }, "1 unpublished"],
    [{ waiting, busy: true, online: false }, "Publishing"],
    [{ waiting, online: false }, "Offline · 1"],
    [{ online: false, problem: "signed-out" }, "Sign in"],
    [{ waiting, problem: "busy" }, "1 unpublished"],
    [{ waiting, problem: "protected" }, "Needs attention"],
    [{ left: ["A"] }, "Needs attention"],
  ])("says %o as %s", (change, label) => {
    expect(pillOf({ ...base, ...change }).label).toBe(label);
  });
});
