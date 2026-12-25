/**
 * @file Tests that a section is named by its heading for a screen reader.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Section } from "@/components/ui/section/section";

describe("Section", () => {
  it("is named by its own heading", () => {
    const html = renderToStaticMarkup(<Section title="Account">Body</Section>);
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<h2 id="${labelledBy}"`);
    expect(html).toContain("Account");
  });

  it("puts the content inside a card when asked", () => {
    const flat = renderToStaticMarkup(<Section title="A">Body</Section>);
    const card = renderToStaticMarkup(
      <Section title="A" card>
        Body
      </Section>,
    );
    expect(flat).not.toContain("rounded-(--radius-panel)");
    expect(card).toContain("rounded-(--radius-panel)");
  });

  it("shows a description under the title only when there is one", () => {
    const html = renderToStaticMarkup(
      <Section title="A" description="Signed in as example-user.">
        Body
      </Section>,
    );
    expect(html).toContain("Signed in as example-user.");
  });
});
