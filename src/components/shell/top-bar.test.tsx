/**
 * @file Tests that the top bar makes the last breadcrumb the page's one heading and leaves out slots
 * that are empty.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TopBar } from "@/components/shell/top-bar";

describe("TopBar", () => {
  it("makes the last breadcrumb the heading and keeps the earlier ones as plain text", () => {
    const html = renderToStaticMarkup(<TopBar breadcrumb={["Library", "Notes"]} />);
    expect(html).toContain("<h1");
    expect(html).toMatch(/<h1[^>]*>Notes<\/h1>/);
    expect(html).toContain("Library");
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it("shows the status and the actions only when given", () => {
    const bare = renderToStaticMarkup(<TopBar breadcrumb={["Today"]} />);
    expect(bare).not.toContain("Saved");
    const full = renderToStaticMarkup(
      <TopBar breadcrumb={["Today"]} status="Saved on this device" actions={<span>Go</span>} />,
    );
    expect(full).toContain("Saved on this device");
    expect(full).toContain("<span>Go</span>");
  });

  it("links to the place above when its address is given, and still has one heading", () => {
    const html = renderToStaticMarkup(<TopBar breadcrumb={["Pages", "Trip"]} back="/" />);
    expect(html.match(/href="\/"/g)).toHaveLength(2);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});
