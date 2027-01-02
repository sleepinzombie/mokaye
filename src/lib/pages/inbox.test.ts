/**
 * @file Tests for the Inbox: where a note is stored, the order of the list, deleting with undo, and a note captured
 * offline reaching another device once published.
 */

import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { publish } from "@/lib/sync/publish";
import { readStatus } from "@/lib/sync/follow-status";
import { setMeta } from "@/lib/store/meta";
import { createDevice, download, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub, type FakeGitHub } from "@/test/github/fake-github";
import { headFiles } from "@/test/github/repository";

import { addNote, findNote, notePath, readInbox, removeNote, restoreNote } from "./inbox";

const NOW = new Date(2027, 0, 1, 9, 15, 2);
const LATER = new Date(2027, 0, 1, 14, 5);

let github: FakeGitHub;
let device: Device;

/**
 * Prepares a device that has downloaded the repository, as the app does.
 * @returns The device.
 */
const ready = async (): Promise<Device> => {
  const made = createDevice(github);
  const { owner, name, branch } = github.repo;
  await setMeta(made.db, "repo", { owner, name });
  await setMeta(made.db, "branch", branch);
  await download(made);
  return made;
};

beforeEach(async () => {
  github = createFakeGitHub({ "README.md": "# Notes\n" });
  device = await ready();
});

describe("notes of the Inbox", () => {
  it("are files named by the time, listed the newest first", async () => {
    const first = await addNote(device.db, " Buy oat milk \n", NOW, "aaaaaaaaaa");
    await addNote(device.db, "Call the bank", LATER, "bbbbbbbbbb");

    expect(first.path).toBe("inbox/20270101-091502--aaaaaaaaaa.md");
    expect(first.content).toContain("id: aaaaaaaaaa\n");
    expect(first.content.endsWith("---\n\nBuy oat milk\n")).toBe(true);
    expect((await readInbox(device.db, LATER)).map(({ text }) => text)).toEqual([
      "Call the bank",
      "Buy oat milk",
    ]);
    expect((await findNote(device.db, "aaaaaaaaaa"))?.path).toBe(first.path);
  });

  it("are listed when they were written by hand", async () => {
    await setMeta(device.db, "branch", "main");
    const path = notePath(NOW, "cccccccccc").replace("--cccccccccc", "");
    await device.db.files.put({
      ...{ path, content: "Just text\n", base: null },
      ...{ dirty: true, blobId: null, sent: [] },
    });

    const [note] = await readInbox(device.db, LATER);
    expect(note).toMatchObject({ text: "Just text", captured: "" });
    expect((await findNote(device.db, note!.id))?.path).toBe(path);
  });

  it("reach another device once published, and a delete does too", async () => {
    const { path, content } = await addNote(device.db, "Offline thought", NOW);
    const names = (await readStatus(device.db))!.waiting.map(({ name }) => name);
    expect(names).toEqual(["Inbox: Offline thought"]);
    await publish(device.client, device.db);
    const other = await ready();
    expect(await textOn(other, path)).toBe(content);

    await removeNote(other.db, path);
    await publish(other.client, other.db);
    expect(headFiles(github.repo).has(path)).toBe(false);
  });

  it("come back with Undo, whether or not the delete was published", async () => {
    const { path, content } = await addNote(device.db, "Keep me", NOW);
    const unsent = (await removeNote(device.db, path))!;
    expect(await device.db.files.get(path)).toBeUndefined();
    await restoreNote(device.db, unsent);
    expect(await textOn(device, path)).toBe(content);

    await publish(device.client, device.db);
    const sent = (await removeNote(device.db, path))!;
    await restoreNote(device.db, sent);
    expect((await device.db.files.get(path))?.dirty).toBe(false);

    const again = (await removeNote(device.db, path))!;
    await publish(device.client, device.db);
    await restoreNote(device.db, again);
    await publish(device.client, device.db);
    expect(headFiles(github.repo).get(path)?.toString()).toBe(content);
  });
});
