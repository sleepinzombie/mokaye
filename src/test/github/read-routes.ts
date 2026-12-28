/**
 * @file What the app reads from the simulated GitHub: the branch, trees and blobs over REST, the two
 * GraphQL queries, the repositories the app is installed on, and the Contents API's first commit.
 */

import { json, restError } from "./replies";
import {
  addCommit,
  blobId,
  headFiles,
  treeOf,
  type FakeRepository,
  type Files,
} from "./repository";

/**
 * Reads bytes as the text GitHub's GraphQL gives, which keeps a byte order mark.
 * @param bytes - A file's bytes.
 * @returns The text, or `null` when the bytes are not UTF-8.
 */
const textOf = (bytes: Buffer): string | null => {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
};

/**
 * Answers the branch call.
 * @param repo - The repository.
 * @param branch - The branch asked for.
 * @returns The head and its tree.
 */
export const readBranch = (repo: FakeRepository, branch: string): Response => {
  const head = repo.commits.get(repo.head ?? "");
  if (branch !== repo.branch || !head) return restError(404, "Branch not found");
  const committer = { date: head.date };
  const commit = { message: head.message, committer, tree: { sha: head.tree } };
  return json({ name: branch, commit: { sha: head.oid, commit } });
};

/**
 * Answers the call for one commit.
 * @param repo - The repository.
 * @param sha - The commit's id.
 * @returns The commit and its tree.
 */
export const readCommit = (repo: FakeRepository, sha: string): Response => {
  const commit = repo.commits.get(sha);
  if (!commit) return restError(404, "Not Found");
  return json({ sha, message: commit.message, tree: { sha: commit.tree } });
};

/**
 * Lists the commits that changed a file, newest first.
 * @param repo - The repository.
 * @param from - The commit to start from.
 * @param path - The file.
 * @returns The ids.
 */
export const readHistory = (repo: FakeRepository, from: string, path: string): Response => {
  const found: { sha: string }[] = [];
  for (let at = repo.commits.get(from); at; at = repo.commits.get(at.parent ?? "")) {
    const before = repo.commits.get(at.parent ?? "")?.files.get(path);
    const after = at.files.get(path);
    if ((before && blobId(before)) !== (after && blobId(after))) found.push({ sha: at.oid });
  }
  return json(found);
};

/**
 * Lists a tree.
 * @param repo - The repository.
 * @param sha - The tree's id.
 * @param recursive - Whether to list everything below it.
 * @returns The entries.
 */
export const readTree = (repo: FakeRepository, sha: string, recursive: boolean): Response => {
  const files = repo.trees.get(sha);
  if (!files) return restError(404, "Not Found");
  const folders = new Map<string, Map<string, Buffer>>();
  const blobs: object[] = [];
  for (const [path, bytes] of files) {
    const parts = path.split("/");
    for (let depth = 1; depth < parts.length; depth += 1) {
      const folder = parts.slice(0, depth).join("/");
      const inside = folders.get(folder) ?? new Map<string, Buffer>();
      folders.set(folder, inside.set(parts.slice(depth).join("/"), bytes));
    }
    blobs.push({ path, type: "blob", sha: blobId(bytes), size: bytes.length });
  }
  const trees = [...folders].map(([path, inside]) => ({
    path,
    type: "tree",
    sha: treeOf(repo, inside),
  }));
  const all = [...trees, ...blobs] as { path: string }[];
  const tree = recursive ? all : all.filter((entry) => !entry.path.includes("/"));
  return json({ sha, tree, truncated: false });
};

/**
 * Answers the blob call.
 * @param repo - The repository.
 * @param sha - The blob's id.
 * @returns Its content in base64, wrapped in lines as GitHub does.
 */
export const readBlob = (repo: FakeRepository, sha: string): Response => {
  const bytes = repo.blobs.get(sha);
  if (!bytes) return restError(404, "Not Found");
  const content = bytes.toString("base64").replace(/.{60}/g, "$&\n");
  return json({ sha, content, encoding: "base64", size: bytes.length });
};

/**
 * Finds what the classification query asks for at an expression.
 * @param files - The files at the head.
 * @returns The marker and the names at the root.
 */
const rootOf = (files: Files) => {
  const marker = files.get(".mokaye/workspace.yml");
  const names = new Set([...files.keys()].map((path) => path.split("/")[0]));
  return {
    marker: marker ? { text: textOf(marker) } : null,
    root: files.size > 0 ? { entries: [...names].map((name) => ({ name })) } : null,
  };
};

/**
 * Answers the two queries: the classification of a repository, and a batch of blobs by id.
 * @param repo - The repository.
 * @param variables - The query's variables.
 * @returns The `data` GitHub would give.
 */
export const runQuery = (repo: FakeRepository, variables: Record<string, string>): Response => {
  const { owner, name, ...ids } = variables;
  if (owner !== repo.owner || name !== repo.name) {
    const message = `Could not resolve to a Repository with the name '${owner}/${name}'.`;
    return json({ data: { repository: null }, errors: [{ type: "NOT_FOUND", message }] });
  }
  if ("e0" in ids) {
    const objects = Object.entries(ids).map(([key, expression]) => {
      const [commit, ...path] = expression.split(":");
      const bytes = repo.commits.get(commit!)?.files.get(path.join(":"));
      return [`h${key.slice(1)}`, bytes ? { oid: blobId(bytes) } : null];
    });
    return json({ data: { repository: Object.fromEntries(objects) } });
  }
  if (Object.keys(ids).length > 0) {
    const blobs = Object.entries(ids).map(([key, sha]) => {
      const bytes = repo.blobs.get(sha);
      const text = bytes ? textOf(bytes) : null;
      const blob = bytes ? { text, isBinary: text === null, isTruncated: false } : null;
      return [`b${key.slice(1)}`, blob];
    });
    return json({ data: { repository: Object.fromEntries(blobs) } });
  }
  const head = repo.head;
  const defaultBranchRef = head ? { name: repo.branch, target: { oid: head } } : null;
  return json({ data: { repository: { defaultBranchRef, ...rootOf(headFiles(repo)) } } });
};

/**
 * Answers the calls that list where the app is installed.
 * @param repo - The repository.
 * @param path - The path after `/user/installations`.
 * @returns One installation holding the repository.
 */
export const readInstallations = (repo: FakeRepository, path: string): Response => {
  if (path === "") {
    const permissions = { contents: repo.canWrite ? "write" : "read" };
    const installation = { id: 1, html_url: "https://github.com/settings/installations/1" };
    return json({ installations: [{ ...installation, permissions }] });
  }
  const found = { name: repo.name, owner: { login: repo.owner }, default_branch: repo.branch };
  return json({ repositories: [{ ...found, private: true, archived: false }] });
};

/**
 * Writes one file with the Contents API, which also makes the first commit of an empty repository.
 * @param repo - The repository.
 * @param path - The file's path.
 * @param body - The request's body.
 * @returns The new commit.
 */
export const putContents = (repo: FakeRepository, path: string, body: string): Response => {
  if (!repo.canWrite) return restError(403, "Resource not accessible by integration");
  if (headFiles(repo).has(path)) return restError(422, `"sha" wasn't supplied.`);
  const { message, content } = JSON.parse(body) as { message: string; content: string };
  const files = new Map(headFiles(repo)).set(path, Buffer.from(content, "base64"));
  const sha = addCommit(repo, files, message);
  return json({ content: { path }, commit: { sha } }, 201);
};
