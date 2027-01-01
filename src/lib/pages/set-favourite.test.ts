/**
 * @file Tests for adding and taking out favourites: what is written into the settings file, what waits to be published
 * and two devices changing the list, on a fake IndexedDB and the simulated GitHub.
 */

import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { setMeta } from "@/lib/store/meta";
import { publish } from "@/lib/sync/publish";
import { pullChanges as pull } from "@/lib/sync/pull";
import { createDevice, download, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub } from "@/test/github/fake-github";

import { readFavourites, storedFavourites } from "./read-favourites";
import { favouriteState, saveFavourite, setFavourite } from "./set-favourite";

const SETTINGS = ".mokaye/workspace.yml";
const FILE = "format: 1 # version\n# Kept by hand.\nwidth: wide\n";

describe("setFavourite", () => {
  it("adds and takes out a page, leaving the rest of the file as it was", () => {
    const one = setFavourite(FILE, "a", true)!;
    expect(one).toBe(`${FILE}favourites:\n  - a\n`);
    const two = setFavourite(one, "b", true)!;
    expect(two).toBe(`${FILE}favourites:\n  - a\n  - b\n`);
    const none = setFavourite(setFavourite(two, "a", false)!, "b", false)!;
    expect(none).toBe(`${FILE}favourites: []\n`);
    expect(setFavourite(none, "c", true)).toBe(`${FILE}favourites:\n  - c\n`);
  });

  it("keeps the style of a list written by hand, and Windows line endings", () => {
    expect(setFavourite("favourites: [a] # mine\nformat: 1\n", "b", true)).toBe(
      "favourites: [a, b] # mine\nformat: 1\n",
    );
    expect(setFavourite("format: 1\r\n", "a", true)).toBe("format: 1\r\nfavourites:\r\n  - a\r\n");
  });

  it("keeps an id that looks like a number as text", () => {
    expect(readFavourites(setFavourite("format: 1\n", "0123456789", true)!)).toEqual([
      "0123456789",
    ]);
  });

  it("writes nothing into a file it cannot read, or over a value that is not a list", () => {
    expect(setFavourite("format: [1\n", "a", true)).toBeNull();
    expect(setFavourite("favourites: none\n", "a", true)).toBeNull();
  });
});

/**
 * Publishes everything that waits on a device.
 * @param device - The device.
 * @returns What publishing did.
 */
const send = (device: Device) => publish(device.client, device.db);

/**
 * Makes two devices that hold the same settings.
 * @returns Both.
 */
const pair = async () => {
  const github = createFakeGitHub({ [SETTINGS]: FILE });
  const { owner, name, branch } = github.repo;
  const devices = [createDevice(github), createDevice(github)] as const;
  for (const device of devices) {
    await setMeta(device.db, "repo", { owner, name });
    await setMeta(device.db, "branch", branch);
    await download(device);
  }
  return { phone: devices[0], laptop: devices[1] };
};

describe("favourites on two devices", () => {
  it("keeps what each added, and what either took out stays out", async () => {
    const { phone, laptop } = await pair();
    await saveFavourite(phone.db, "a", true);
    await saveFavourite(laptop.db, "b", true);
    await send(phone);
    await send(laptop);
    await pull(phone.client, phone.db);
    expect(await storedFavourites(phone.db)).toEqual(["a", "b"]);
    expect(await textOn(phone, SETTINGS)).toBe(await textOn(laptop, SETTINGS));

    await saveFavourite(phone.db, "a", false);
    await saveFavourite(laptop.db, "c", true);
    await send(phone);
    await send(laptop);
    await pull(phone.client, phone.db);
    expect(await storedFavourites(phone.db)).toEqual(["b", "c"]);
    expect(await storedFavourites(laptop.db)).toEqual(["b", "c"]);
  });

  it("says whether a page is one, and nothing when the list cannot be changed", async () => {
    const { phone } = await pair();
    expect(await favouriteState(phone.db, "a")).toBe(false);
    await saveFavourite(phone.db, "a", true);
    expect(await favouriteState(phone.db, "a")).toBe(true);
    await phone.db.files.update(SETTINGS, { content: "favourites: none\n" });
    expect(await favouriteState(phone.db, "a")).toBeNull();
  });

  it("has nothing to publish when a change is undone", async () => {
    const { phone } = await pair();
    await saveFavourite(phone.db, "a", true);
    await send(phone);
    await saveFavourite(phone.db, "b", true);
    await saveFavourite(phone.db, "b", false);
    expect((await phone.db.files.get(SETTINGS))?.dirty).toBe(false);
  });
});
