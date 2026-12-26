/**
 * @file Tests for the time format of front matter, on both sides of UTC and across midnight.
 */

import { expect, it } from "vitest";

import { pageTimestamp } from "./timestamp";

it.each([
  [240, "2026-12-13T02:30:05+04:00"],
  [-210, "2026-12-12T19:00:05-03:30"],
  [0, "2026-12-12T22:30:05+00:00"],
])("writes local time with an offset of %i minutes", (offset, expected) => {
  const date = new Date("2026-12-12T22:30:05.900Z");
  expect(pageTimestamp(date, offset)).toBe(expected);
  expect(Date.parse(expected)).toBe(Date.parse("2026-12-12T22:30:05Z"));
});
