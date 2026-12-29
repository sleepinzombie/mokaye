/**
 * @file The local copy of the content repository, kept in IndexedDB with Dexie. A `files` table holds
 * one row per file in the repository and a `meta` table holds what the device remembers about the
 * repository it follows. The schema is versioned so a later change can upgrade devices that already
 * hold data.
 */

import Dexie, { type EntityTable } from "dexie";

import type { PublishFailure } from "@/lib/sync/problem";

import { trackWaiting } from "./waiting";

/** The name of the IndexedDB database. The device wipe removes it with every other database. */
export const DB_NAME = "mokaye";

/**
 * One file of the repository. After a download `content` and `base` are the same text and `dirty` is
 * false.
 */
export type FileRecord = {
  path: string;
  /** The text on this device, or `null` when it was deleted here and GitHub still has it. */
  content: string | null;
  /** The text as last seen on GitHub, which a three-way merge needs, or `null` when it was never there. */
  base: string | null;
  /** Whether `content` differs from `base`, so there is something to send. */
  dirty: boolean;
  /** The Git blob id of `base`, to tell whether GitHub's copy changed, or `null` when there is none. */
  blobId: string | null;
  /**
   * Every version sent to GitHub whose outcome is not known, `null` standing for a delete. A reply can be
   * lost, or come before the commit lands, so one of these may turn up on GitHub later. Recognising it
   * keeps the text from being merged with itself. A row written by a release older than schema version 2,
   * after a rollback, has none.
   */
  sent?: (string | null)[];
  /** Since when the file has had changes GitHub does not have, in milliseconds since 1970. */
  since?: number;
};

/** What the device remembers about the repository it follows. */
export type MetaValues = {
  repo: { owner: string; name: string };
  branch: string;
  /** The commit the local copy was last brought up to date with. */
  headOid: string;
  formatVersion: number;
  /** The name commit messages give this device, when the owner chose one. */
  deviceName: string;
  /** When changes were last looked for with success, in milliseconds since 1970. */
  checkedAt: number;
  /** When something was last published from this device, in milliseconds since 1970. */
  publishedAt: number;
  /** Why the last look for changes failed, or `null`. */
  checkProblem: PublishFailure | null;
  /** Why the last publish failed, or `null`. */
  publishProblem: PublishFailure | null;
  /** The files that could not be brought in. */
  left: string[];
  /** Where the app's installation is managed on GitHub, when GitHub gave an address for it. */
  installationUrl: string;
  /** Set after Disconnect, so the next start lists the repositories instead of picking the only one. */
  choosing: true;
};

/** A row of the `meta` table: one setting, keyed by its name. */
export type MetaRecord = {
  [K in keyof MetaValues]: { key: K; value: MetaValues[K] };
}[keyof MetaValues];

/** The database with its two tables. */
export type MokayeDatabase = Dexie & {
  files: EntityTable<FileRecord, "path">;
  meta: EntityTable<MetaRecord, "key">;
};

/**
 * Creates a handle to the database. Nothing is opened until the first read or write, so this is safe
 * to call where there is no IndexedDB yet.
 * @param name - The database name; only tests use another one.
 * @returns The database.
 */
export const createDatabase = (name: string = DB_NAME): MokayeDatabase => {
  const db = new Dexie(name) as MokayeDatabase;
  db.version(1).stores({ files: "path", meta: "key" });
  // Version 2 lets a file be new or deleted and remembers what was sent. The rows of version 1 only
  // lack the list of what was sent, so nothing else in them changes.
  db.version(2).upgrade((upgrade) =>
    upgrade
      .table<FileRecord>("files")
      .toCollection()
      .modify((file) => {
        file.sent = [];
      }),
  );
  trackWaiting(db);
  return db;
};

let shared: MokayeDatabase | undefined;

/**
 * Returns the one database this tab uses, creating the handle on first use. Browser only.
 * @returns The database.
 */
export const getDatabase = (): MokayeDatabase => {
  shared ??= createDatabase();
  return shared;
};
