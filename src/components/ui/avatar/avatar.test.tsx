/**
 * @file Tests that the avatar shows the right letter and stays out of the reading order.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Avatar } from "@/components/ui/avatar/avatar";

describe("Avatar", () => {
  it("shows the first letter of the name and hides itself from screen readers", () => {
    const html = renderToStaticMarkup(<Avatar name="example-user" />);
    expect(html).toContain(">e<");
    expect(html).toContain('aria-hidden="true"');
  });

  it("falls back to a question mark for an empty name", () => {
    expect(renderToStaticMarkup(<Avatar name="  " />)).toContain(">?<");
  });
});
