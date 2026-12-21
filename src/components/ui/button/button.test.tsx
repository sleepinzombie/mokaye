/**
 * @file Tests for what a button does beyond how it looks: it never submits a form by accident, a busy
 * button cannot be pressed and says so, and a toggle says whether it is on.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button, type ButtonProps } from "@/components/ui/button/button";

/**
 * Renders a button.
 * @param props - The props to give it.
 * @returns The HTML.
 */
const render = (props: ButtonProps = {}): string =>
  renderToStaticMarkup(createElement(Button, props, "Save"));

describe("Button", () => {
  it("is a plain button, so it never submits a form by accident", () => {
    expect(render()).toContain('type="button"');
    expect(render({ type: "submit" })).toContain('type="submit"');
  });

  it("cannot be pressed while busy, says so, and keeps its label for a screen reader", () => {
    const html = render({ busy: true });
    expect(html).toContain("disabled");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Save");
    expect(render()).not.toContain("aria-busy");
  });

  it("says whether a toggle is on, and says nothing for a button that is not a toggle", () => {
    expect(render({ pressed: true })).toContain('aria-pressed="true"');
    expect(render({ pressed: false })).toContain('aria-pressed="false"');
    expect(render()).not.toContain("aria-pressed");
  });

  it("passes other attributes on, such as a name", () => {
    expect(render({ "aria-label": "Close", name: "close" })).toContain('aria-label="Close"');
  });
});
