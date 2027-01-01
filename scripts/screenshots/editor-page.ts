/**
 * @file A made-up page for the editor screenshots, with every kind of block the editor styles: headings,
 * emphasis, lists, checklists, a quote, code and a table.
 */

/** The Markdown that the editor views open. */
export const EDITOR_PAGE = `# Weekend in the hills

A short plan for the trip, with the things still to sort out. Some words are **bold**, some are *italic*, one is ~~crossed out~~, and a [link to the map](https://example.com/map) sits in the middle.

## Before we leave

- [x] Book the cabin
- [x] Check the weather for Saturday
- [ ] Buy food for two days
- [ ] Charge the \`camera\` and the spare battery

## Route

1. Drive to the lake car park
2. Walk the ridge path
   1. Stop at the first viewpoint
   2. Eat lunch by the stream
3. Come back down before dark

### Things to bring

- Waterproof jacket
- A paper map
  - Folded, in a plastic bag
- Warm hat

> Start early. The path is easy, but the light goes by six.

\`\`\`ts
const water = 2; // litres each
const hours = 6;
console.log(water * hours);
\`\`\`

| Day | Plan | Done |
| --- | --- | --- |
| Saturday | Ridge walk | No |
| Sunday | Lake and home | No |
`;

/** A short page for the block menu views, which end on a line the menu can open from. */
export const EDITOR_MENU_PAGE = `# Weekend in the hills

A short plan for the trip, with the things still to sort out.

`;

/** A page where two devices changed the same words, in a paragraph and in a checklist. */
export const CONFLICT_PAGE = `A short plan for the trip, with the things still to sort out.

<!-- mokaye:conflict device="Laptop" at="2026-12-28T18:40:00+04:00" -->
We leave on Saturday at seven, before the car park fills up.
<!-- mokaye:conflict-other device="iPhone" at="2026-12-29T09:12:00+04:00" -->
We leave on Sunday at eight, after the rain.
<!-- mokaye:conflict-end -->

## Before we leave

- [x] Book the cabin
<!-- mokaye:conflict device="Laptop" at="2026-12-28T18:41:00+04:00" -->
- [ ] Buy food for two days
<!-- mokaye:conflict-other device="iPhone" at="2026-12-29T09:13:00+04:00" -->
- [ ] Buy food for three days
<!-- mokaye:conflict-end -->
- [ ] Charge the camera
`;

/** A made-up journal day. */
export const DAY_BODY = `- Slept well, walked to the bakery before it rained.
- Call the garage about the bike.

## Notes

The library books are due on Tuesday.
`;
