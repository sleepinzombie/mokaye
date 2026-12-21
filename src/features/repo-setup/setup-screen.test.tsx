/**
 * @file Tests that the setup screen warns before setup when the app cannot write to the repository,
 * and offers the setup button when it can.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SetupScreen } from "@/features/repo-setup/setup-screen";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/** Stands in for a handler nobody calls in a static render. */
const NOOP = (): void => {};

const REPO: RepoRef = {
  owner: "me",
  name: "notes",
  defaultBranch: "main",
  installationId: 7,
  installationUrl: "https://github.com/settings/installations/7",
  isPrivate: true,
  canWrite: true,
};

/**
 * Renders the setup screen for a repository.
 * @param repo - The repository to set up.
 * @returns The HTML.
 */
const render = (repo: RepoRef): string =>
  renderToStaticMarkup(
    createElement(SetupScreen, {
      repo,
      state: "empty",
      failure: null,
      canChoose: true,
      onSetUp: NOOP,
      onRetry: NOOP,
      onBack: NOOP,
    }),
  );

describe("SetupScreen", () => {
  it("offers setup when the app can write", () => {
    const html = render(REPO);
    expect(html).toContain(">Set up this repo<");
    expect(html).not.toContain("can only read");
  });

  it("warns, links to the installation and offers no setup when the app cannot write", () => {
    const html = render({ ...REPO, canWrite: false });
    expect(html).toContain("can only read this repository");
    expect(html).toContain('href="https://github.com/settings/installations/7"');
    expect(html).toContain("Check again");
    expect(html).not.toContain(">Set up this repo<");
  });

  it("links to GitHub's list of installed apps when the installation has no address", () => {
    const html = render({ ...REPO, canWrite: false, installationUrl: null });
    expect(html).toContain('href="https://github.com/settings/installations"');
  });
});
