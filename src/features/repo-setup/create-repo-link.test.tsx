/**
 * @file Tests that the first-run screens offer a link to create the repository, with the next step.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChooseScreen } from "@/features/repo-setup/choose-screen";
import { CreateRepoLink } from "@/features/repo-setup/create-repo-link";
import { InstallScreen } from "@/features/repo-setup/install-screen";
import { NEW_REPO_URL } from "@/lib/content-repo/install-url";

/** Stands in for a handler nobody calls in a static render. */
const NOOP = (): void => {};

// The rendered HTML escapes the ampersands of the address.
const LINK = `href="${NEW_REPO_URL.replaceAll("&", "&amp;")}"`;

describe("CreateRepoLink", () => {
  it("opens the new repository page in a new tab and says what comes next", () => {
    const html = renderToStaticMarkup(createElement(CreateRepoLink, { next: "do the next thing" }));
    expect(html).toContain(LINK);
    expect(html).toContain('target="_blank"');
    expect(html).toContain("then do the next thing.");
  });

  it("is on the install screen", () => {
    const html = renderToStaticMarkup(
      createElement(InstallScreen, { appSlug: undefined, onRetry: NOOP }),
    );
    expect(html).toContain(LINK);
  });

  it("is on the repository picker", () => {
    const html = renderToStaticMarkup(createElement(ChooseScreen, { repos: [], onPick: NOOP }));
    expect(html).toContain(LINK);
  });
});
