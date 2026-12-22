/**
 * @file Tests that the steps mark the current one for assistive technology and say which are done.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Steps } from "@/components/ui/steps/steps";

/**
 * Renders the three steps of a made-up sequence.
 * @param current - The index of the current step.
 * @returns The HTML.
 */
const render = (current: number): string =>
  renderToStaticMarkup(
    <Steps label="Setting up" steps={["Choose", "Set up", "Download"]} current={current} />,
  );

describe("Steps", () => {
  it("is a named list with the current step marked", () => {
    const html = render(1);
    expect(html).toContain('aria-label="Setting up"');
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="step"[^>]*>.*Set up/);
  });

  it("says which steps are done, and none on the first step", () => {
    expect(render(2).match(/\(done\)/g)).toHaveLength(2);
    expect(render(0)).not.toContain("(done)");
  });
});
