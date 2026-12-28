/**
 * @file Tests for bringing in changes, against the simulated GitHub: what changed elsewhere arrives, is merged
 * with edits made here without losing or repeating text, and nothing is committed.
 */

import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { addFile, deleteFile } from "@/lib/store/files";
import { getMeta, setMeta } from "@/lib/store/meta";
import { createDevice, download, edit, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub, failNext, land, type FakeGitHub } from "@/test/github/fake-github";
import { commitElsewhere, headFiles } from "@/test/github/repository";

import { publish } from "./publish";
import { pullChanges } from "./pull";

const A = "pages/a--aaaaaaaaaa.md";
const B = "pages/b--bbbbbbbbbb.md";

let github: FakeGitHub;
let phone: Device;
let laptop: Device;

/**
 * Prepares a device that has downloaded the repository, as the app does.
 * @param name - What the device calls itself.
 * @returns The device.
 */
const ready = async (name: string): Promise<Device> => {
  const made = createDevice(github);
  const { owner, name: repo, branch } = github.repo;
  await setMeta(made.db, "repo", { owner, name: repo });
  await setMeta(made.db, "branch", branch);
  await setMeta(made.db, "deviceName", name);
  await download(made);
  return made;
};

beforeEach(async () => {
  github = createFakeGitHub({ [A]: "One.\n\nTwo.\n", [B]: "B.\n" });
  [phone, laptop] = [await ready("Phone"), await ready("Laptop")];
});

/**
 * Brings changes in.
 * @param device - The device.
 * @param held - The files being typed in.
 * @returns What was left behind.
 */
const pull = (device: Device, held: string[] = []) =>
  pullChanges(device.client, device.db, (path) => held.includes(path));

/**
 * Reads what waits to be published.
 * @param device - The device.
 * @returns The paths.
 */
const waiting = async (device: Device) =>
  (await device.db.files.filter((file) => file.dirty).toArray()).map((file) => file.path);

describe("pullChanges", () => {
  it("does nothing while the branch has not moved", async () => {
    const calls = github.calls.length;
    expect(await pull(phone)).toBeNull();
    expect(github.calls.slice(calls)).toEqual(["branches"]);
  });

  it("takes new, changed and deleted files without committing", async () => {
    commitElsewhere(github.repo, { [A]: "Changed.\n", [B]: null, "pages/c.md": "New.\n" });
    const head = github.repo.head;
    await pull(phone);
    expect(await textOn(phone, A)).toBe("Changed.\n");
    expect(await textOn(phone, B)).toBeUndefined();
    expect(await textOn(phone, "pages/c.md")).toBe("New.\n");
    expect(await waiting(phone)).toEqual([]);
    expect(await getMeta(phone.db, "headOid")).toBe(head);
    expect(github.repo.head).toBe(head);
  });

  it("merges edits to the same page, which stays unpublished", async () => {
    await edit(phone, A, "One.", "Phone.");
    await edit(laptop, A, "Two.", "Laptop.");
    await publish(laptop.client, laptop.db);
    await pull(phone);
    expect(await textOn(phone, A)).toBe("Phone.\n\nLaptop.\n");
    expect(await waiting(phone)).toEqual([A]);
  });

  it("names the other device in a conflict", async () => {
    await edit(phone, B, "B.", "Mine.");
    await edit(laptop, B, "B.", "Theirs.");
    await publish(laptop.client, laptop.db);
    await pull(phone);
    const text = await textOn(phone, B);
    expect(text).toContain('device="Phone"');
    expect(text).toContain('device="Laptop"');
    expect(text).toContain("Mine.");
    expect(text).toContain("Theirs.");
  });

  it("keeps a page one side edited and the other deleted, whichever way round", async () => {
    await edit(phone, A, "One.", "Kept.");
    await deleteFile(phone.db, B);
    commitElsewhere(github.repo, { [A]: null, [B]: "B edited.\n" });
    await pull(phone);
    expect(await textOn(phone, A)).toContain("Kept.");
    expect(await textOn(phone, B)).toBe("B edited.\n");
    expect(await waiting(phone)).toEqual([A]);
  });

  it("leaves a page being typed in, and takes it later", async () => {
    const from = await getMeta(phone.db, "headOid");
    commitElsewhere(github.repo, { [A]: "New A.\n", [B]: "New B.\n" });
    expect((await pull(phone, [A]))?.held).toEqual(new Set([A]));
    expect(await textOn(phone, A)).toBe("One.\n\nTwo.\n");
    expect(await textOn(phone, B)).toBe("New B.\n");
    expect(await getMeta(phone.db, "headOid")).toBe(from);
    await pull(phone);
    expect(await textOn(phone, A)).toBe("New A.\n");
    expect(await getMeta(phone.db, "headOid")).toBe(github.repo.head);
  });

  it("takes in nothing from a newer format", async () => {
    commitElsewhere(github.repo, { [A]: "New.\n", ".mokaye/workspace.yml": "format: 2\n" });
    expect(await pull(phone)).toBeNull();
    expect(await textOn(phone, A)).toBe("One.\n\nTwo.\n");
  });

  it("keeps an unsent new file that GitHub has never had", async () => {
    await addFile(phone.db, "pages/new.md", "Draft.\n");
    commitElsewhere(github.repo, { [A]: "x\n" });
    await pull(phone);
    expect(await textOn(phone, "pages/new.md")).toBe("Draft.\n");
    expect(await waiting(phone)).toEqual(["pages/new.md"]);
  });

  it("carries on after being cut off", async () => {
    commitElsewhere(github.repo, { [A]: "x\n" });
    failNext(github, "blobs", "offline");
    await expect(pull(phone)).rejects.toThrow();
    await pull(phone);
    expect(await textOn(phone, A)).toBe("x\n");
  });
});

describe("a publish nobody heard back from", () => {
  /**
   * Sends the phone's edit so that it lands without the phone knowing, then types more.
   * @param how - Whether the reply is lost or the commit lands late.
   */
  const lose = async (how: "lost" | "late"): Promise<void> => {
    await edit(phone, B, "B.", "start one");
    failNext(github, "commit", how);
    // A lost reply is noticed at once unless reading what moved the branch fails too.
    if (how === "lost") failNext(github, "trees", "offline");
    await publish(phone.client, phone.db);
    if (how === "late") land(github);
    await edit(phone, B, "start one", "start one two");
  };

  it.each(["lost", "late"] as const)("does not repeat text after a %s reply", async (how) => {
    await lose(how);
    await pull(phone);
    expect(await textOn(phone, B)).toBe("start one two\n");
    expect(await waiting(phone)).toEqual([B]);
  });

  it.each(["lost", "late"] as const)(
    "does not repeat text another device built on after a %s reply",
    async (how) => {
      await lose(how);
      await pull(laptop);
      await edit(laptop, B, "start one", "Laptop says: start one");
      await publish(laptop.client, laptop.db);
      await pull(phone);
      expect(await textOn(phone, B)).toBe("Laptop says: start one two\n");
    },
  );

  it("does the same for a new file", async () => {
    await addFile(phone.db, "pages/new.md", "start one\n");
    failNext(github, "commit", "late");
    await publish(phone.client, phone.db);
    land(github);
    await edit(phone, "pages/new.md", "one", "one two");
    await pull(laptop);
    await edit(laptop, "pages/new.md", "start", "So: start");
    await publish(laptop.client, laptop.db);
    await pull(phone);
    expect(await textOn(phone, "pages/new.md")).toBe("So: start one two\n");
    expect(headFiles(github.repo).get("pages/new.md")?.toString()).toBe("So: start one\n");
  });
});
