/**
 * @file Sends a request of the simulated GitHub to the part that answers it.
 */

import type { CommitInput } from "./commit-route";
import {
  putContents,
  readBlob,
  readBranch,
  readCommit,
  readHistory,
  readInstallations,
  readTree,
  runQuery,
} from "./read-routes";
import { restError } from "./replies";
import type { FakeRepository } from "./repository";

/** The kinds of call, named after what they ask for. */
export type CallName =
  | "branches"
  | "trees"
  | "commits"
  | "blobs"
  | "history"
  | "contents"
  | "installations"
  | "repositories"
  | "classify"
  | "commit";

export type Call = {
  name: CallName;
  url: URL;
  body: string;
  /** The input of a commit. */
  commit: CommitInput | undefined;
  /** The variables of a GraphQL query. */
  variables: Record<string, string> | undefined;
};

/**
 * Answers every call but a commit.
 * @param repo - The repository.
 * @param call - The call.
 * @returns The reply.
 */
export const route = (repo: FakeRepository, call: Call): Response => {
  if (call.variables) return runQuery(repo, call.variables);
  const path = decodeURIComponent(call.url.pathname);
  if (path.startsWith("/user/installations")) {
    return readInstallations(repo, path.slice("/user/installations".length));
  }
  const prefix = `/repos/${repo.owner}/${repo.name}/`;
  if (!path.startsWith(prefix)) return restError(404, "Not Found");
  const rest = path.slice(prefix.length);
  if (rest === "commits") {
    const { searchParams } = call.url;
    return readHistory(repo, searchParams.get("sha") ?? "", searchParams.get("path") ?? "");
  }
  const [, kind, value = ""] =
    /^(branches|git\/commits|git\/trees|git\/blobs|contents)\/(.*)$/.exec(rest) ?? [];
  if (kind === "branches") return readBranch(repo, value);
  if (kind === "git/commits") return readCommit(repo, value);
  if (kind === "git/trees") return readTree(repo, value, call.url.searchParams.has("recursive"));
  if (kind === "git/blobs") return readBlob(repo, value);
  if (kind === "contents") return putContents(repo, value, call.body);
  return restError(404, "Not Found");
};
