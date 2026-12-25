/**
 * @file Tests that a swatch is a radio button with a spoken name, which is its own accent and marks
 * the chosen colour.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Swatch } from "@/components/ui/swatch/swatch";

/**
 * Renders a swatch.
 * @param checked - Whether it is the chosen one.
 * @returns The HTML.
 */
const render = (checked: boolean): string =>
  renderToStaticMarkup(
    <Swatch
      name="accent"
      accent="emerald"
      label="Emerald"
      checked={checked}
      onChange={() => undefined}
    />,
  );

describe("Swatch", () => {
  it("is a radio button named in words, not only by its colour", () => {
    const html = render(false);
    expect(html).toContain('type="radio"');
    expect(html).toContain('aria-label="Emerald"');
    expect(html).toContain('value="emerald"');
  });

  it("draws its own accent, and shows a tick only when it is chosen", () => {
    expect(render(false)).toContain('data-accent="emerald"');
    expect(render(false)).not.toContain("lucide-check");
    expect(render(true)).toContain("lucide-check");
    expect(render(true)).toContain('checked=""');
  });
});
