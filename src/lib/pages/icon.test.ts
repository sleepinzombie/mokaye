/**
 * @file Tests for finding the emoji in what was typed for a page's icon.
 */

import { describe, expect, it } from "vitest";

import { emojiIn } from "./icon";

describe("emojiIn", () => {
  it("keeps an emoji made of several characters whole", () => {
    for (const emoji of ["🏕️", "👨‍👩‍👧", "🇲🇺", "👍🏽", "1️⃣"]) expect(emojiIn(emoji)).toBe(emoji);
  });

  it("takes the last one, and ignores text around it", () => {
    expect(emojiIn("trip 📌 then ✈️ ")).toBe("✈️");
  });

  it("gives nothing for text, digits and punctuation", () => {
    expect(emojiIn("Trip 2: #1 *")).toBeNull();
  });
});
