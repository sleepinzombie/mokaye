/**
 * @file Tests for what a link that looks like a button does: a link to another site opens in a new tab
 * without giving that page access to this one, and says so to a screen reader.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ButtonLink, type ButtonLinkProps } from "@/components/ui/button/button-link";

/**
 * Renders a link.
 * @param props - The props to give it.
 * @returns The HTML.
 */
const render = (props: ButtonLinkProps): string =>
  renderToStaticMarkup(createElement(ButtonLink, props, "Manage access"));

describe("ButtonLink", () => {
  it("opens an external address in a new tab that cannot reach this one, and says so", () => {
    const html = render({ href: "https://github.com", external: true });
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("(opens in a new tab)");
  });

  it("is a plain link otherwise, so it loads the page from the server", () => {
    const html = render({ href: "/auth/login" });
    expect(html).toContain('href="/auth/login"');
    expect(html).not.toContain("target=");
    expect(html).not.toContain("opens in a new tab");
  });
});
