/**
 * @file Tests for the install link.
 */

import { describe, expect, it } from "vitest";

import { installUrl, NEW_REPO_URL } from "./install-url";

describe("installUrl", () => {
  it("opens the app's own install page when the slug is set", () => {
    expect(installUrl("my-app")).toBe("https://github.com/apps/my-app/installations/new");
  });

  it.each([undefined, "", "a/b", "../x", "a b", "-x"])(
    "falls back to GitHub's installed apps for %j",
    (slug) => {
      expect(installUrl(slug)).toBe("https://github.com/settings/installations");
    },
  );
});

describe("NEW_REPO_URL", () => {
  it("opens GitHub's new repository page for a private repository owned by the signed-in account", () => {
    const url = new URL(NEW_REPO_URL);
    expect(url.origin + url.pathname).toBe("https://github.com/new");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: "notes",
      visibility: "private",
      owner: "@me",
    });
  });
});
