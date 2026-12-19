/**
 * @file Tests for the install link.
 */

import { describe, expect, it } from "vitest";

import { installUrl } from "./install-url";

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
