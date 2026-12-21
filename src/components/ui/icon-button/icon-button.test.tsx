/**
 * @file Tests that an icon button has a name: it is the button's accessible name for assistive technology
 * and its tooltip, because an icon alone says nothing to a screen reader.
 */

import { Plus } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IconButton } from "@/components/ui/icon-button/icon-button";

describe("IconButton", () => {
  it("names itself for assistive technology and shows the name as a tooltip", () => {
    const html = renderToStaticMarkup(createElement(IconButton, { icon: Plus, label: "Capture" }));
    expect(html).toContain('aria-label="Capture"');
    expect(html).toContain('title="Capture"');
  });

  it("can be a toggle, and keeps the icon out of the reading order", () => {
    const html = renderToStaticMarkup(
      createElement(IconButton, { icon: Plus, label: "Bold", pressed: true }),
    );
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-hidden="true"');
  });
});
