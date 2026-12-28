/**
 * @file The repository the simulated GitHub holds in memory: its commits, the files of each and the
 * branch head. Blob ids are Git's own, so an id worked out on a device can be compared with them.
 */

import { createHash } from "node:crypto";

/** The files of a commit or a folder, by path, as the bytes GitHub would store. */
export type Files = ReadonlyMap<string, Buffer>;

export type Commit = {
  oid: string;
  files: Files;
  tree: string;
  message: string;
  date: string;
  parent: string | null;
};

export type FakeRepository = {
  owner: string;
  name: string;
  branch: string;
  /** The commit at the head of the branch, or `null` while there is no commit. */
  head: string | null;
  canWrite: boolean;
  /** Every commit ever made, including those a force push dropped, as GitHub keeps them. */
  commits: Map<string, Commit>;
  /** Every tree that has been listed or committed, by id, with paths relative to it. */
  trees: Map<string, Files>;
  blobs: Map<string, Buffer>;
};

/**
 * Hashes text or bytes with SHA-1.
 * @param parts - What to hash, in order.
 * @returns The hex digest.
 */
const sha1 = (...parts: (string | Buffer)[]): string =>
  parts.reduce((hash, part) => hash.update(part), createHash("sha1")).digest("hex");

/**
 * Works out the id Git gives a file's content.
 * @param bytes - The content.
 * @returns The blob id.
 */
export const blobId = (bytes: Buffer): string => sha1(`blob ${bytes.length}\0`, bytes);

/**
 * Registers a folder's tree, so it can be listed by id later.
 * @param repo - The repository.
 * @param files - The folder's files, with paths relative to it.
 * @returns The tree's id.
 */
export const treeOf = (repo: FakeRepository, files: Files): string => {
  const listing = [...files].map(([path, bytes]) => `${path}\0${blobId(bytes)}`).sort();
  const id = sha1("tree", listing.join("\n"));
  repo.trees.set(id, files);
  return id;
};

/**
 * Makes a commit the head of the branch.
 * @param repo - The repository.
 * @param files - Every file of the new commit.
 * @param message - The commit's message.
 * @returns The new commit's id.
 */
export const addCommit = (repo: FakeRepository, files: Files, message: string): string => {
  const oid = sha1(`commit ${repo.commits.size} ${repo.head} ${message}`);
  for (const bytes of files.values()) repo.blobs.set(blobId(bytes), bytes);
  const date = new Date(Date.UTC(2026, 0, 1, 0, repo.commits.size)).toISOString();
  const commit = { oid, files, tree: treeOf(repo, files), message, date, parent: repo.head };
  repo.commits.set(oid, commit);
  repo.head = oid;
  return oid;
};

/**
 * Gives the files at the head.
 * @param repo - The repository.
 * @returns The files, none while there is no commit.
 */
export const headFiles = (repo: FakeRepository): Files =>
  repo.commits.get(repo.head ?? "")?.files ?? new Map();

/**
 * Commits a change as someone else would, such as another device or an edit on github.com.
 * @param repo - The repository.
 * @param changes - The new text of each path, or `null` to delete it.
 * @param message - The commit's message.
 * @returns The new commit's id.
 */
export const commitElsewhere = (
  repo: FakeRepository,
  changes: Record<string, string | null>,
  message = "Elsewhere",
): string => {
  const files = new Map(headFiles(repo));
  for (const [path, text] of Object.entries(changes)) {
    if (text === null) files.delete(path);
    else files.set(path, Buffer.from(text));
  }
  return addCommit(repo, files, message);
};

/**
 * Creates a repository.
 * @param files - The text of each file of its first commit; without any it has no commit.
 * @returns The repository `example-user/notes`, on `main`.
 * @example
 * createRepository({ "README.md": "# Notes\n" });
 */
export const createRepository = (files: Record<string, string> = {}): FakeRepository => {
  const repo: FakeRepository = {
    ...{ owner: "example-user", name: "notes", branch: "main", head: null, canWrite: true },
    ...{ commits: new Map(), trees: new Map(), blobs: new Map() },
  };
  if (Object.keys(files).length > 0) commitElsewhere(repo, files, "First commit");
  return repo;
};
