/**
 * @file Finds the emoji in what was typed, for a page's icon.
 */

/** A picture, a flag or a keycap, which is what a person means by an emoji. */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;

/**
 * Takes the last emoji of a text, whole: one made of several characters, such as a family or a flag, stays one.
 * @param text - What was typed or pasted.
 * @returns The emoji, or `null` when there is none.
 * @example
 * emojiIn("tent 🏕️"); // "🏕️"
 */
export const emojiIn = (text: string): string | null =>
  [...new Intl.Segmenter().segment(text)]
    .map(({ segment }) => segment)
    .findLast((segment) => EMOJI.test(segment)) ?? null;
