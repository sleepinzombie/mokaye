/**
 * @file The local copy of the content repository, kept in IndexedDB with Dexie. A `files` table holds
 * one row per file in the repository and a `meta` table holds what the device remembers about the
 * repository it follows. The schema is versioned so a later change can upgrade devices that already
 * hold data.
 */

import Dexie, { type EntityTable } from "dexie";

/** The name of the IndexedDB database. The device wipe removes it with every other database. */
export const DB_NAME = "mokaye";

/**
 * One file of the repository. `base` is the text as last seen on GitHub, which a later three-way
 * merge needs, and `content` is the text on this device. After a download they are the same text and
 * `dirty` is false.
 */
export type FileRecord = {
  path: string;
  content: string;
  base: string;
  dirty: boolean;
  /** The Git blob id the text came from, to tell later whether GitHub's copy changed. */
  blobId: string;
};

/** What the device remembers about the repository it follows. */
export type MetaValues = {
  repo: { owner: string; name: string };
  branch: string;
  /** The commit the local copy was last brought up to date with. */
  headOid: string;
  formatVersion: number;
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
