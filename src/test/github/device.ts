/**
 * @file One device for sync tests: its own local store and its own browser, both against the simulated
 * GitHub. A test file that uses it must import `fake-indexeddb/auto`.
 */

import { pullRepository } from "@/lib/content-repo/pull-repo";
import type { GitHubClient } from "@/lib/github/client";
import { savePage } from "@/lib/pages/save-page";
import { createDatabase, type MokayeDatabase } from "@/lib/store/db";

import { clientFor, type FakeGitHub } from "./fake-github";

export type Device = { github: FakeGitHub; db: MokayeDatabase; client: GitHubClient };

/**
 * Creates a device that holds nothing yet.
 * @param github - The GitHub it talks to.
 * @returns The device.
 */
export const createDevice = (github: FakeGitHub): Device => ({
  github,
  db: createDatabase(`device-${crypto.randomUUID()}`),
  client: clientFor(github),
});

/**
 * Downloads the repository, as the app does.
 * @param device - The device.
 * @returns The commit the copy now matches.
 */
export const download = (device: Device): Promise<string> => {
  const { owner, name, branch } = device.github.repo;
  return pullRepository(device.client, device.db, { owner, name, branch }, () => {});
};

/**
 * Edits a page on the device and saves it, as the editor does.
 * @param device - The device.
 * @param path - The page.
 * @param from - The text to replace.
 * @param to - What to put there.
 */
export const edit = async (
  device: Device,
  path: string,
  from: string,
  to: string,
): Promise<void> => {
  const loaded = (await device.db.files.get(path))?.content ?? "";
  await savePage(device.db, { path, loaded, edited: loaded.replace(from, to) });
};

/**
 * Reads a file as the device has it.
 * @param device - The device.
 * @param path - The file.
 * @returns Its text, or `undefined` when the device does not hold it.
 */
export const textOn = async (device: Device, path: string): Promise<string | null | undefined> =>
  (await device.db.files.get(path))?.content;
