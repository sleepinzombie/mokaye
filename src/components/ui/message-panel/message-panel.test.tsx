/**
 * @file Tests that a message panel has one heading, hides its decorative icon, and shows what it is given.
 */

import { CloudOff } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MessagePanel } from "@/components/ui/message-panel/message-panel";

describe("MessagePanel", () => {
  it("has the title as its one heading and keeps the icon out of the reading order", () => {
    const html = renderToStaticMarkup(
      <MessagePanel icon={CloudOff} title="Could not reach GitHub" />,
    );
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Could not reach GitHub");
    expect(html).toContain('aria-hidden="true"');
  });

  it("shows the words, the actions and what comes before only when they are given", () => {
    const bare = renderToStaticMarkup(<MessagePanel icon={CloudOff} title="T" />);
    expect(bare).not.toContain("Try again");
    const full = renderToStaticMarkup(
      <MessagePanel icon={CloudOff} title="T" before={<i>Before</i>} actions={<b>Try again</b>}>
        <p>Words</p>
      </MessagePanel>,
    );
    for (const text of ["Before", "Words", "Try again"]) expect(full).toContain(text);
  });
});
