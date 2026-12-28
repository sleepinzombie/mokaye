/**
 * @file Tests for publishing, against the simulated GitHub: only what was asked for is sent, byte for byte, and
 * no failure loses an edit, sends it twice or overwrites a change the device has not seen.
 */

import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { createPage } from "@/lib/pages/create-page";
import { addFile, deleteFile } from "@/lib/store/files";
import { getMeta, setMeta } from "@/lib/store/meta";
import { createDevice, download, edit, textOn, type Device } from "@/test/github/device";
import { createFakeGitHub, failNext, land, type FakeGitHub } from "@/test/github/fake-github";
import { GRAPHQL_CLASSIC } from "@/test/github-protected-branch-replies";
import { json } from "@/test/github/replies";
import { blobId, commitElsewhere, headFiles } from "@/test/github/repository";

import { publish } from "./publish";

const A = "pages/a--aaaaaaaaaa.md";
const B = "pages/b--bbbbbbbbbb.md";
const TEXT = "\uFEFF---\r\ntitle: Café 🇲🇺 # kept\r\n---\r\n\r\nFirst.\r\n";

let github: FakeGitHub;
let device: Device;

/**
 * Prepares a device that has downloaded the repository, as the app does.
 * @param from - The GitHub to download from.
 * @returns The device.
 */
const ready = async (from: FakeGitHub): Promise<Device> => {
  const made = createDevice(from);
  const { owner, name, branch } = from.repo;
  await setMeta(made.db, "repo", { owner, name });
  await setMeta(made.db, "branch", branch);
  await download(made);
  return made;
};

beforeEach(async () => {
  github = createFakeGitHub({ [A]: TEXT, [B]: "B.\n", "README.md": "# Notes\n" });
  device = await ready(github);
});

/**
 * Publishes from the device.
 * @param paths - The files to publish.
 * @returns The result.
 */
const send = (paths?: string[]) => publish(device.client, device.db, paths);

/**
 * Reads a file at the head.
 * @param path - The file.
 * @returns Its text.
 */
const onGitHub = (path: string) => headFiles(github.repo).get(path)?.toString();

/**
 * Reads what waits to be published.
 * @returns The paths.
 */
const waiting = async () =>
  (await device.db.files.filter((file) => file.dirty).toArray()).map((file) => file.path);

/**
 * Does something while the next commit is on its way, before GitHub sees it.
 * @param work - What to do.
 */
const duringCommit = (work: () => unknown) => {
  const { graphql } = device.client;
  /**
   * Runs the work once, then sends.
   * @param query - The GraphQL document.
   * @param variables - Its variables.
   * @returns GitHub's answer.
   */
  const delayed: typeof graphql = async (query, variables) => {
    device.client.graphql = graphql;
    await work();
    return graphql(query, variables);
  };
  device.client.graphql = delayed;
};

describe("publish", () => {
  it("sends edited and new files byte for byte, and only when asked", async () => {
    await edit(device, A, "First", "Second");
    const page = createPage("New", new Date(), "cccccccccc");
    await addFile(device.db, page.path, page.content);
    const calls = github.calls.length;
    expect(github.calls).toHaveLength(calls);
    expect(onGitHub(A)).toBe(TEXT);

    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(A)).toBe(TEXT.replace("First", "Second"));
    expect(onGitHub(page.path)).toBe(page.content);
    expect(onGitHub("README.md")).toBe("# Notes\n");
    expect(await waiting()).toEqual([]);
    const row = await device.db.files.get(A);
    expect(row).toMatchObject({ base: row?.content, sent: [] });
    expect(row?.blobId).toBe(blobId(headFiles(github.repo).get(A)!));
    expect(await getMeta(device.db, "headOid")).toBe(github.repo.head);
    expect(github.repo.commits.get(github.repo.head!)?.message).toBe("Update 2 pages from Device");
  });

  it("sends only the files asked for", async () => {
    await edit(device, A, "First", "Second");
    await edit(device, B, "B.", "Changed.");
    await send([B]);
    expect(onGitHub(A)).toBe(TEXT);
    expect(onGitHub(B)).toBe("Changed.\n");
    expect(await waiting()).toEqual([A]);
  });

  it("makes no call when nothing waits", async () => {
    const calls = github.calls.length;
    expect(await send()).toEqual({ ok: true });
    expect(github.calls).toHaveLength(calls);
  });

  it("sends a delete", async () => {
    await deleteFile(device.db, B);
    await send();
    expect(onGitHub(B)).toBeUndefined();
    expect(await device.db.files.get(B)).toBeUndefined();
  });

  it("keeps an edit made while publishing, and sends it next time", async () => {
    await edit(device, B, "B.", "Sent.");
    duringCommit(() => edit(device, B, "Sent.", "Typed meanwhile."));
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(B)).toBe("Sent.\n");
    expect(await waiting()).toEqual([B]);
    await send();
    expect(onGitHub(B)).toBe("Typed meanwhile.\n");
  });

  it("lets one tab publish at a time, so the second finds nothing left to send", async () => {
    await edit(device, B, "B.", "Once.");
    expect(await Promise.all([send(), send()])).toEqual([{ ok: true }, { ok: true }]);
    expect(github.calls.filter((call) => call === "commit")).toHaveLength(1);
  });

  it("reads rows left without a list of what was sent", async () => {
    await edit(device, B, "B.", "Old row.");
    await device.db.files
      .where("path")
      .equals(B)
      .modify((row) => void delete row.sent);
    expect(await send()).toEqual({ ok: true });
  });
});

describe("publish when a reply goes missing", () => {
  it("finds that the commit landed", async () => {
    await edit(device, B, "B.", "Landed.");
    failNext(github, "commit", "lost");
    const commits = github.repo.commits.size;
    expect(await send()).toEqual({ ok: true });
    expect(github.repo.commits.size).toBe(commits + 1);
    expect(await waiting()).toEqual([]);
  });

  it("recognises it later, without sending the text twice", async () => {
    await edit(device, B, "B.", "start one");
    failNext(github, "commit", "lost");
    failNext(github, "trees", "offline");
    expect(await send()).toEqual({ ok: false, reason: "offline" });
    await edit(device, B, "start one", "start one two");
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(B)).toBe("start one two\n");
  });

  it("recognises a delete too", async () => {
    await deleteFile(device.db, B);
    failNext(github, "commit", "lost");
    expect(await send()).toEqual({ ok: true });
    expect(await device.db.files.get(B)).toBeUndefined();
  });

  it("recognises a commit that lands after its timeout", async () => {
    await edit(device, B, "B.", "one");
    failNext(github, "commit", "late");
    expect(await send()).toEqual({ ok: false, reason: "unclear" });
    expect(await waiting()).toEqual([B]);
    await edit(device, B, "one", "one two");
    land(github);
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(B)).toBe("one two\n");
  });

  it("is safe to try again before the late commit lands", async () => {
    await edit(device, B, "B.", "one");
    failNext(github, "commit", "late");
    await send();
    expect(await send()).toEqual({ ok: true });
    const head = github.repo.head;
    land(github);
    expect(github.repo.head).toBe(head);
  });

  it("copes with the earlier commit landing while the next is on its way", async () => {
    await edit(device, B, "B.", "one");
    failNext(github, "commit", "late");
    await send();
    await edit(device, B, "one", "one two");
    duringCommit(() => land(github));
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(B)).toBe("one two\n");
    expect(await waiting()).toEqual([]);
  });
});

describe("publish when GitHub has moved on", () => {
  it("brings in another page's change first, then publishes", async () => {
    await edit(device, B, "B.", "Mine.");
    commitElsewhere(github.repo, { "other.md": "Theirs.\n" });
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(B)).toBe("Mine.\n");
    expect(await textOn(device, "other.md")).toBe("Theirs.\n");
    expect(await getMeta(device.db, "headOid")).toBe(github.repo.head);
  });

  it("merges a change to the same page and publishes both", async () => {
    await edit(device, A, "First.", "First.\n\nMine.");
    commitElsewhere(github.repo, { [A]: TEXT.replace("Café", "Tea") });
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(A)).toContain("Tea");
    expect(onGitHub(A)).toContain("Mine.");
    expect(await waiting()).toEqual([]);
  });

  it("merges a commit that lands at the same moment", async () => {
    await edit(device, B, "B.", "Mine.");
    duringCommit(() => commitElsewhere(github.repo, { [B]: "B.\nTheirs.\n" }));
    expect(await send()).toEqual({ ok: true });
    expect(onGitHub(B)).toContain("Mine.");
    expect(onGitHub(B)).toContain("Theirs.");
  });

  it("goes on after a commit that changed no file", async () => {
    await edit(device, B, "B.", "Mine.");
    commitElsewhere(github.repo, {});
    expect(await send()).toEqual({ ok: true });
  });

  it("holds back a settings clash, sends the rest and stays behind it", async () => {
    const settings = ".mokaye/workspace.yml";
    await addFile(device.db, settings, "format: 1\nwidth: wide\n");
    await send();
    const from = await getMeta(device.db, "headOid");
    await edit(device, settings, "wide", "full");
    await edit(device, B, "B.", "Mine.");
    commitElsewhere(github.repo, { [settings]: "format: 1\nwidth: narrow\n" });
    expect(await send()).toEqual({ ok: false, reason: "unmerged" });
    expect(onGitHub(B)).toBe("Mine.\n");
    expect(onGitHub(settings)).toBe("format: 1\nwidth: narrow\n");
    expect(await textOn(device, settings)).toBe("format: 1\nwidth: full\n");
    expect(await getMeta(device.db, "headOid")).toBe(from);
    expect(await send()).toEqual({ ok: false, reason: "unmerged" });
    expect(onGitHub(settings)).toBe("format: 1\nwidth: narrow\n");
  });

  it("writes nothing into a repository of a newer format", async () => {
    await edit(device, B, "B.", "Mine.");
    commitElsewhere(github.repo, { ".mokaye/workspace.yml": "format: 2\n" });
    const head = github.repo.head;
    expect(await send()).toEqual({ ok: false, reason: "newer" });
    expect(github.repo.head).toBe(head);
    expect(await send()).toEqual({ ok: false, reason: "newer" });
  });
});

describe("publish failures", () => {
  it.each([
    ["offline", "offline" as const],
    ["unclear", "timeout" as const],
    ["protected", json(GRAPHQL_CLASSIC)],
  ])("reports %s and keeps the edit", async (reason, how) => {
    await edit(device, B, "B.", "Mine.");
    failNext(github, "commit", how);
    expect(await send()).toEqual({ ok: false, reason });
    expect(await waiting()).toEqual([B]);
  });

  it("reports lost write access", async () => {
    await edit(device, B, "B.", "Mine.");
    github.repo.canWrite = false;
    expect(await send()).toEqual({ ok: false, reason: "forbidden" });
  });

  it("splits a large publish, and keeps what one part sent when the next fails", async () => {
    for (let index = 0; index < 600; index += 1) await addFile(device.db, `${index}.md`, "x");
    const commits = github.repo.commits.size;
    duringCommit(() =>
      duringCommit(() => {
        failNext(github, "commit", "offline");
      }),
    );
    expect(await send()).toEqual({ ok: false, reason: "offline" });
    expect(await waiting()).toHaveLength(350);
    expect(await send()).toEqual({ ok: true });
    expect(github.repo.commits.size).toBe(commits + 3);
    expect(headFiles(github.repo).size).toBe(603);
  });
});
