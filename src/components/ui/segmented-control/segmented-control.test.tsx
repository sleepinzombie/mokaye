/**
 * @file Tests that the segmented control is a named group of radio buttons with the chosen one checked.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SegmentedControl } from "@/components/ui/segmented-control/segmented-control";

const OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

describe("SegmentedControl", () => {
  const html = renderToStaticMarkup(
    <SegmentedControl label="Mode" value="light" options={OPTIONS} onChange={() => undefined} />,
  );

  it("is a group named by its label, with one radio button per option", () => {
    expect(html).toContain("<fieldset");
    expect(html).toContain("<legend");
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    for (const { label } of OPTIONS) expect(html).toContain(label);
  });

  it("checks only the chosen option and shares one name among them", () => {
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toMatch(/value="light"[^>]*checked=""|checked=""[^>]*value="light"/);
    expect(new Set(html.match(/name="[^"]+"/g)).size).toBe(1);
  });
});
