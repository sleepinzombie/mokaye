/**
 * @file Tests that a notice is announced the way its tone asks: something that went wrong at once, and
 * everything else politely.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Notice, type NoticeTone } from "@/components/ui/notice/notice";

/**
 * Renders a notice.
 * @param tone - Its tone.
 * @returns The HTML.
 */
const render = (tone: NoticeTone): string =>
  renderToStaticMarkup(<Notice tone={tone}>Could not reach GitHub.</Notice>);

describe("Notice", () => {
  it("announces a problem at once", () => {
    expect(render("danger")).toContain('role="alert"');
  });

  it("announces information and warnings politely", () => {
    expect(render("info")).toContain('role="status"');
    expect(render("warning")).toContain('role="status"');
  });

  it("keeps the words in the reading order and the icon out of it", () => {
    const html = render("danger");
    expect(html).toContain("Could not reach GitHub.");
    expect(html).toContain('aria-hidden="true"');
  });
});
