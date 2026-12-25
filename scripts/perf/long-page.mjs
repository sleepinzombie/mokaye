/**
 * @file A long, made-up page for measuring how fast typing is on a page of realistic size. It is the
 * same text on every run, so runs can be compared, and it holds the kinds of block a real page holds:
 * headings, paragraphs with bold and italic words, bullet lists and checklists. It has no code, so the
 * monospace font is not part of what the page downloads.
 */

/** Made-up words the paragraphs are built from. */
const WORDS = (
  "garden morning river letter window kettle lantern harbour meadow pencil orchard cabin ribbon " +
  "market bridge island candle compass journal saddle quarry thimble violin walnut basket blanket " +
  "copper falcon gravel hollow juniper ladder marble nectar pebble quiet saffron timber velvet " +
  "willow yonder amber biscuit clover dune ember fennel glacier hazel ivory jasmine"
).split(" ");

/** How many sections the page has. Each is about eight lines of Markdown. */
const SECTIONS = 150;

/**
 * Makes a small, repeatable stream of numbers, so the page is the same every time.
 * @param {number} seed - Where the stream starts.
 * @returns {() => number} The next number, from 0 up to but not including 1.
 */
const numbers = (seed) => {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
};

/**
 * Builds a sentence of made-up words, with the odd word in bold or italic.
 * @param {() => number} next - The stream of numbers.
 * @param {number} length - How many words.
 * @returns {string} The sentence, capitalised and ending in a full stop.
 */
const sentence = (next, length) => {
  const words = Array.from({ length }, () => {
    const word = WORDS[Math.floor(next() * WORDS.length)];
    const style = next();
    if (style < 0.04) return `**${word}**`;
    if (style < 0.08) return `*${word}*`;
    return word;
  });
  const text = words.join(" ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
};

/**
 * Builds the long page.
 * @returns {string} The Markdown, ending with an empty paragraph to type into.
 */
export const longPage = () => {
  const next = numbers(42);
  const blocks = ["# A long page", ""];
  for (let section = 1; section <= SECTIONS; section += 1) {
    blocks.push(
      `## Section ${section}`,
      "",
      `${sentence(next, 14)} ${sentence(next, 18)} ${sentence(next, 11)}`,
      "",
      `- ${sentence(next, 6)}`,
      `- ${sentence(next, 8)}`,
      `- [ ] ${sentence(next, 5)}`,
      "",
    );
  }
  blocks.push("The end.", "");
  return blocks.join("\n");
};
