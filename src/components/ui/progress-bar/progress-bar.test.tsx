/**
 * @file Tests that the progress bar reports its value when it is known and says nothing when it is not.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProgressBar } from "@/components/ui/progress-bar/progress-bar";

describe("ProgressBar", () => {
  it("is a named progress bar with its value and maximum when they are known", () => {
    const html = renderToStaticMarkup(
      <ProgressBar label="Download progress" value={142} max={214} />,
    );
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="Download progress"');
    expect(html).toContain('aria-valuenow="142"');
    expect(html).toContain('aria-valuemax="214"');
    expect(html).toContain("width:66%");
  });

  it("gives no value while how far it has got is not known", () => {
    const html = renderToStaticMarkup(<ProgressBar label="Download progress" />);
    expect(html).not.toContain("aria-valuenow");
    expect(html).not.toContain("aria-valuemax");
  });
});
