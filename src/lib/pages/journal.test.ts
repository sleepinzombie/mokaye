/**
 * @file Tests for the journal, on a fake IndexedDB and the simulated GitHub: where a day is kept, that looking at one
 * stores nothing, and that the same day written on two offline devices keeps both texts.
 */

import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { setMeta } from "@/lib/store/meta";
import { publish } from "@/lib/sync/publish";
import { pullChanges } from "@/lib/sync/pull";
import { createDevice, download, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub, type FakeGitHub } from "@/test/github/fake-github";

import { addDays, dayFromValue, dayOfPath, dayValue, journalPath, openDay } from "./journal";
import { savePage } from "./save-page";

const DAY = new Date(2027, 0, 1);
const PATH = "journal/2027/2027-01-01.md";

/**
 * Makes a device that has downloaded the repository.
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
 * Writes in a day, as the app does.
 * @param device - The device.
 * @param text - What is typed.
 */
const write = async (device: Device, text: string): Promise<void> => {
  const { path, content } = await openDay(device.db, DAY);
  await savePage(device.db, { path, loaded: content, edited: `${content}${text}\n` });
};

describe("the journal", () => {
  it("keeps a day under its year and date, and reads the date back", () => {
    expect(journalPath(DAY)).toBe(PATH);
    expect(dayOfPath(PATH)).toEqual(DAY);
    expect(dayOfPath("pages/plan--k3f9x2a7qd.md")).toBeNull();
  });

  it("moves between days across months and years, and refuses a date that does not exist", () => {
    expect(dayValue(addDays(DAY, -1))).toBe("2026-12-31");
    expect(dayValue(addDays(new Date(2028, 1, 28), 1))).toBe("2028-02-29");
    expect(dayFromValue("2027-01-01")).toEqual(DAY);
    expect(dayFromValue("2027-02-30")).toBeNull();
    expect(dayFromValue("tomorrow")).toBeNull();
  });

  it("stores nothing for a day that is only opened", async () => {
    const device = await ready(createFakeGitHub({ "README.md": "x\n" }));
    const { content } = await openDay(device.db, DAY);
    await savePage(device.db, { path: PATH, loaded: content, edited: content });

    expect(await textOn(device, PATH)).toBeUndefined();
  });

  it("keeps both texts when two offline devices start the same day", async () => {
    const github = createFakeGitHub({ "README.md": "x\n" });
    const phone = await ready(github);
    const laptop = await ready(github);
    await write(phone, "From the phone.");
    await write(laptop, "From the laptop.");
    await publish(phone.client, phone.db);
    await publish(laptop.client, laptop.db);
    await pullChanges(phone.client, phone.db);

    const text = await textOn(phone, PATH);
    expect(text).toContain("From the phone.");
    expect(text).toContain("From the laptop.");
    expect(text).toBe(await textOn(laptop, PATH));
    expect((await openDay(phone.db, DAY)).content).toBe(text);
  });
});
