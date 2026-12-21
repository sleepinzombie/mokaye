/**
 * @file What the accessibility run concludes from what it saw, kept apart from the browser so it can be
 * tested: the problems in axe's findings and in the walk through a page with the Tab key, written as
 * sentences that say which view, which element and what is wrong.
 */

/** The axe rule sets the run applies: WCAG 2.0, 2.1 and 2.2 at levels A and AA. */
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

/**
 * One rule axe found broken, in the shape axe reports it, cut down to what the run uses.
 * @typedef {object} Violation
 * @property {string} id - The rule.
 * @property {string} impact - How much it matters: `minor`, `moderate`, `serious` or `critical`.
 * @property {string} help - What the rule asks for.
 * @property {{ target: string[] }[]} nodes - The elements that break it.
 */

/**
 * One stop of the walk with the Tab key.
 * @typedef {object} FocusStop
 * @property {string} element - A short description of the focused element.
 * @property {boolean} textEntry - Whether it takes typed text, where the caret shows the focus.
 * @property {boolean} ring - Whether a focus ring (an outline or a shadow) is drawn around it.
 * @property {boolean} obscured - Whether something else covers its middle, such as a bar.
 */

/**
 * Turns axe's findings for a view into one sentence per broken rule.
 * @param {string} view - The view and colour scheme, such as `settings (dark)`.
 * @param {Violation[]} violations - What axe found.
 * @returns {string[]} The problems, empty when there are none.
 * @example
 * axeProblems("sign-in (light)", [{ id: "color-contrast", impact: "serious", help: "Elements must meet minimum color contrast ratio thresholds", nodes: [{ target: ["a"] }] }]);
 * // ["sign-in (light): color-contrast (serious), Elements must meet minimum color contrast ratio thresholds, at a"]
 */
export const axeProblems = (view, violations) =>
  violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(" ")).slice(0, 3);
    const more = violation.nodes.length > 3 ? ` and ${violation.nodes.length - 3} more` : "";
    return `${view}: ${violation.id} (${violation.impact}), ${violation.help}, at ${targets.join("; ")}${more}`;
  });

/**
 * Turns the walk with the Tab key into problems: an element that shows no focus ring, unless it takes
 * typed text and the caret shows where focus is, and an element hidden behind something when focused.
 * @param {string} view - The view and colour scheme.
 * @param {FocusStop[]} stops - The focused elements, in the order the Tab key reached them.
 * @returns {string[]} The problems, empty when there are none.
 * @example
 * focusProblems("settings (light)", [{ element: "button Sign out", textEntry: false, ring: false, obscured: false }]);
 * // ["settings (light): button Sign out shows no focus ring."]
 */
export const focusProblems = (view, stops) =>
  stops.flatMap((stop) => [
    ...(!stop.ring && !stop.textEntry ? [`${view}: ${stop.element} shows no focus ring.`] : []),
    ...(stop.obscured ? [`${view}: ${stop.element} is hidden behind something when focused.`] : []),
  ]);
