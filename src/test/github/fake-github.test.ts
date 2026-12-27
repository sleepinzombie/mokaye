/**
 * @file Tests that the simulated GitHub answers as the real one did, through the app's own client, that
 * calls fail the way a test asks, and that two devices can work against it.
 */

import "fake-indexeddb/auto";

import { describe, expect, it } from "vitest";

import { toBase64 } from "@/lib/github/base64";

import { createDevice, download, edit, textOn } from "./device";
import { clientFor, createFakeGitHub, failNext, land, type FakeGitHub } from "./fake-github";
import { blobId, commitElsewhere, headFiles } from "./repository";

const MUTATION = "mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch }";
const BRANCH = "/repos/example-user/notes/branches/main";

type Change = {
  add?: Record<string, string>;
  remove?: string[];
  head?: string;
  repo?: string;
  branch?: string;
};

/**
 * Commits through the client, by default one new file on the head.
 * @param github - The GitHub.
 * @param change - What to do differently.
 * @param client - The client to use.
 * @returns The mutation's promise.
 */
const commit = (github: FakeGitHub, change: Change = {}, client = clientFor(github)) =>
  client.graphql(MUTATION, {
    input: {
      branch: {
        repositoryNameWithOwner: change.repo ?? "example-user/notes",
        branchName: change.branch ?? "main",
      },
      message: { headline: "Test" },
      expectedHeadOid: change.head ?? github.repo.head,
      fileChanges: {
        additions: Object.entries(change.add ?? { "b.md": "b" }).map(([path, text]) => ({
          path,
          contents: toBase64(text),
        })),
        deletions: (change.remove ?? []).map((path) => ({ path })),
      },
    },
  });

/**
 * Reads the text of a file at the head.
 * @param github - The GitHub.
 * @param path - The file.
 * @returns The text, or `undefined` when there is no such file.
 */
const onGitHub = (github: FakeGitHub, path: string) => headFiles(github.repo).get(path)?.toString();

describe("refused commits", () => {
  it.each([
    ["an earlier head", "graphql", "Pull and try again", (old: string) => ({ head: old })],
    ["an unknown head", "not-found", "No commit exists", () => ({ head: "1".repeat(40) })],
    ["a missing repository", "not-found", "resolve to a Repository", () => ({ repo: "a/b" })],
    ["a missing branch", "not-found", "Branch not found", () => ({ branch: "gone" })],
    ["a missing file to delete", "not-found", "does not exist", () => ({ remove: ["x.md"] })],
    ["a repeated path", "graphql", "unique", () => ({ remove: ["b.md"] })],
  ])("answers %s as GitHub does and changes nothing", async (_name, kind, message, change) => {
    const github = createFakeGitHub({ "a.md": "one" });
    const old = github.repo.head!;
    const head = commitElsewhere(github.repo, { "a.md": "two" });
    await expect(commit(github, change(old))).rejects.toMatchObject({
      kind,
      message: expect.stringContaining(message),
    });
    expect(github.repo.head).toBe(head);
  });

  it("refuses without write access", async () => {
    const github = createFakeGitHub({ "a.md": "one" });
    github.repo.canWrite = false;
    await expect(commit(github)).rejects.toMatchObject({ kind: "forbidden" });
  });

  it("lets one of two commits sent together win, and calls the other forbidden", async () => {
    const github = createFakeGitHub({ "a.md": "one" });
    const results = await Promise.allSettled([commit(github), commit(github)]);
    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(results.find((result) => result.status === "rejected")).toMatchObject({
      reason: { kind: "forbidden", message: expect.stringContaining("but expected") },
    });
    expect(github.repo.commits.size).toBe(2);
  });

  it("makes a commit that changes nothing", async () => {
    const github = createFakeGitHub({ "a.md": "one" });
    const head = github.repo.head;
    await commit(github, { add: { "a.md": "one" } });
    expect(github.repo.head).not.toBe(head);
  });
});

describe("failures", () => {
  it.each([
    ["offline", "network", undefined],
    ["lost", "network", "b"],
    ["timeout", "server", undefined],
  ] as const)("fails a commit that is %s", async (how, kind, stored) => {
    const github = createFakeGitHub({ "a.md": "one" });
    failNext(github, "commit", how);
    await expect(commit(github)).rejects.toMatchObject({ kind });
    expect(onGitHub(github, "b.md")).toBe(stored);
    // Only the next call fails.
    await commit(github, { add: { "c.md": "c" } });
  });

  it("times out on a commit of too many files and saves none of them", async () => {
    const github = createFakeGitHub({ "a.md": "one" });
    const add = Object.fromEntries(Array.from({ length: 1001 }, (_, i) => [`${i}.md`, "x"]));
    await expect(commit(github, { add })).rejects.toMatchObject({ kind: "server" });
    expect(headFiles(github.repo).size).toBe(1);
  });

  it("lands a late commit after the timeout, unless the head has moved since", async () => {
    const github = createFakeGitHub({ "a.md": "one" });
    failNext(github, "commit", "late");
    await expect(commit(github)).rejects.toMatchObject({ kind: "server" });
    expect(onGitHub(github, "b.md")).toBeUndefined();
    land(github);
    expect(onGitHub(github, "b.md")).toBe("b");

    failNext(github, "commit", "late");
    await expect(commit(github, { add: { "c.md": "c" } })).rejects.toThrow();
    commitElsewhere(github.repo, { "d.md": "d" });
    land(github);
    expect(onGitHub(github, "c.md")).toBeUndefined();
  });
});

describe("reading", () => {
  it("gives a browser the old head for a minute unless it asks for a fresh one", async () => {
    const github = createFakeGitHub({ "a.md": "one" });
    const client = clientFor(github);
    /**
     * Reads the head.
     * @param init - The request's options.
     * @returns The commit id.
     */
    const head = async (init?: RequestInit) =>
      (await client.rest<{ commit: { sha: string } }>(BRANCH, init)).commit.sha;
    const old = await head();
    const moved = commitElsewhere(github.repo, { "a.md": "two" });
    expect(await head()).toBe(old);
    expect(await head({ cache: "no-cache" })).toBe(moved);
    commitElsewhere(github.repo, { "a.md": "three" });
    github.now += 60_000;
    expect(await head()).toBe(github.repo.head);
  });

  it("gives files the ids Git would", () => {
    // What `echo hello | git hash-object --stdin` prints.
    expect(blobId(Buffer.from("hello\n"))).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
  });
});

describe("two devices", () => {
  const PAGE = "pages/plan--k3f9x2a7qd.md";

  it("each hold their own copy, and take what was committed elsewhere when they download again", async () => {
    const github = createFakeGitHub({ [PAGE]: "First.\n\nSecond.\n", "a.md": "a" });
    const [phone, laptop] = [createDevice(github), createDevice(github)];
    await download(laptop);
    await download(phone);
    await edit(phone, PAGE, "First", "From the phone");
    expect(await textOn(laptop, PAGE)).toBe("First.\n\nSecond.\n");
    expect(onGitHub(github, PAGE)).toBe("First.\n\nSecond.\n");

    commitElsewhere(github.repo, { "a.md": null, "b.md": "b" });
    github.now += 60_000;
    await download(laptop);
    await download(phone);
    for (const device of [phone, laptop]) {
      expect(await textOn(device, "a.md")).toBeUndefined();
      expect(await textOn(device, "b.md")).toBe("b");
    }
    expect(await textOn(phone, PAGE)).toBe("From the phone.\n\nSecond.\n");
  });
});
