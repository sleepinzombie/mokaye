/**
 * @file Checks the app's screens for accessibility problems, so one cannot be merged unnoticed. It opens
 * every view the screenshot tool knows, rendered from the app's own components with made-up content, in
 * both themes (Paper and Studio) and both modes (light and dark), and for each one:
 *
 * - runs axe-core with the WCAG 2.0, 2.1 and 2.2 rules at levels A and AA;
 * - walks through the page with the Tab key and checks that every element that takes focus shows a
 *   focus ring (a field that takes typed text shows its caret instead) and is not hidden behind
 *   something, such as the bottom bar, when it is focused.
 *
 * Any problem fails the run. With `--out`, it also saves each view in light, in each theme, with forced colours (as in
 * Windows High Contrast) and with increased contrast, for a person to look over; those are not checked
 * automatically. Like the screenshots, it needs a built app and Chrome (`CHROME_PATH` when Chrome is not
 * in a usual place).
 *
 * ```sh
 * bun run build
 * bun run a11y                        # every view
 * bun run a11y settings sign-in       # some views
 * bun run a11y --out ../a11y-review   # and save the forced-colour and high-contrast pictures
 * bun run a11y --jobs 1                # one view at a time, when something needs to be followed
 * ```
 */

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { axeProblems, focusProblems, WCAG_TAGS } from "./a11y/report.mjs";
import { connect, evaluate, findChrome, launchChrome } from "./lib/chrome.mjs";
import { mapConcurrently } from "./lib/pool.mjs";
import { openShot, preparePages, removePages, SHOTS, VARIANTS } from "./screenshots/pages.mjs";

/** Exit code when no problem is found. */
export const EXIT_OK = 0;
/** Exit code when a problem is found or the run fails. */
export const EXIT_FAILED = 1;

/** axe-core's script, run in each page. */
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

/** How many views are checked at the same time, each in its own tab, unless `--jobs` says otherwise. */
const DEFAULT_JOBS = 4;

/** The most Tab presses for one page, well above what any screen has, so a loop cannot hang the run. */
const MAX_STOPS = 80;

/** The media features the pictures for review are taken with. */
const REVIEW_MEDIA = {
  "forced-colors": [{ name: "forced-colors", value: "active" }],
  "more-contrast": [{ name: "prefers-contrast", value: "more" }],
};

/**
 * Describes the element that has focus, or says the walk is over. It runs in the page after each Tab.
 * The walk is over when focus leaves the page's elements or comes back to one it already reached.
 */
const DESCRIBE_FOCUS = `(() => {
  const element = document.activeElement;
  if (!element || element === document.body || element === document.documentElement) return null;
  window.__a11yReached ??= new WeakSet();
  if (window.__a11yReached.has(element)) return null;
  window.__a11yReached.add(element);
  const style = getComputedStyle(element);
  const ring = (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
  const kinds = ["button", "checkbox", "radio", "submit", "reset", "range", "color", "file"];
  const textEntry = element.isContentEditable || element.tagName === "TEXTAREA" ||
    (element.tagName === "INPUT" && !kinds.includes(element.type));
  const box = element.getBoundingClientRect();
  let x = box.left + box.width / 2;
  let y = box.top + box.height / 2;
  // The focus indicator of a text field is its caret, so that is the point that must stay visible.
  if (element.isContentEditable) {
    const anchor = getSelection()?.anchorNode;
    const line = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
    if (line && element.contains(line)) {
      const at = line.getBoundingClientRect();
      x = at.left + Math.min(8, at.width / 2);
      y = at.top + at.height / 2;
    }
  }
  const hit = document.elementFromPoint(x, y);
  const obscured = box.width > 0 && box.height > 0 && hit !== null && !element.contains(hit) && !hit.contains(element);
  const name = (element.getAttribute("aria-label") || element.innerText || element.getAttribute("title") || "")
    .trim().replace(/\\s+/g, " ").slice(0, 40);
  return { element: element.tagName.toLowerCase() + " " + JSON.stringify(name), textEntry, ring, obscured };
})()`;

/**
 * Reads the command line: the views to check, and where to save the pictures for review.
 * @param {string[]} args - The arguments after the script's name.
 * @returns {{ shots: import("./screenshots/pages.mjs").Shot[], out: string | undefined, jobs: number }}
 * The views, the folder for the pictures if any, and how many views to check at once.
 */
const readArguments = (args) => {
  const names = [];
  let out;
  let jobs = DEFAULT_JOBS;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--out") {
      out = args[index + 1];
      index += 1;
    } else if (args[index] === "--jobs") {
      jobs = Number(args[index + 1]);
      index += 1;
      if (!Number.isInteger(jobs) || jobs < 1) {
        throw new Error("--jobs needs a whole number of at least 1.");
      }
    } else if (args[index].startsWith("--")) {
      throw new Error(`Unknown option ${args[index]}.`);
    } else {
      names.push(args[index]);
    }
  }
  const unknown = names.filter((name) => !SHOTS.some((shot) => shot.name === name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown view ${unknown.join(", ")}. Views: ${SHOTS.map((shot) => shot.name).join(", ")}.`,
    );
  }
  return {
    shots: names.length === 0 ? SHOTS : SHOTS.filter((shot) => names.includes(shot.name)),
    out,
    jobs,
  };
};

/**
 * Runs axe-core on the page and returns the rules it found broken.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<import("./a11y/report.mjs").Violation[]>} The broken rules.
 */
const runAxe = async (browser, sessionId) => {
  await evaluate(browser, sessionId, `${AXE};true`);
  return evaluate(
    browser,
    sessionId,
    `axe.run(document, { runOnly: { type: "tag", values: ${JSON.stringify(WCAG_TAGS)} }, resultTypes: ["violations"] })
      .then((result) => result.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        help: violation.help,
        nodes: violation.nodes.map((node) => ({ target: node.target })),
      })))`,
  );
};

/**
 * Presses one key in the page.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<void>} Resolves when the key is up again.
 */
const pressTab = async (browser, sessionId) => {
  const key = { key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 };
  await browser.send("Input.dispatchKeyEvent", { type: "keyDown", ...key }, sessionId);
  await browser.send("Input.dispatchKeyEvent", { type: "keyUp", ...key }, sessionId);
};

/**
 * Walks through the page with the Tab key from the top and describes each element that takes focus.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<import("./a11y/report.mjs").FocusStop[]>} The elements, in order.
 */
const walkFocus = async (browser, sessionId) => {
  // Focusing the body moves the point the next Tab starts from to the top of the page. Only blurring
  // would leave it on the element that had focus, such as the editor, and the walk would start after it.
  await evaluate(
    browser,
    sessionId,
    `(() => {
      document.body.tabIndex = -1;
      document.body.focus();
      document.body.removeAttribute("tabindex");
      window.scrollTo(0, 0);
      return true;
    })()`,
  );
  const stops = [];
  for (let press = 0; press < MAX_STOPS; press += 1) {
    await pressTab(browser, sessionId);
    const stop = await evaluate(browser, sessionId, DESCRIBE_FOCUS);
    if (!stop) break;
    stops.push(stop);
  }
  return stops;
};

/**
 * Saves the page with forced colours and with increased contrast, for a person to look over.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {string} name - The view's name, the start of each file name.
 * @param {string} out - The folder to save in.
 * @returns {Promise<void>} Resolves when both pictures are saved.
 */
const saveReviewPictures = async (browser, sessionId, name, out) => {
  for (const [label, features] of Object.entries(REVIEW_MEDIA)) {
    await browser.send("Emulation.setEmulatedMedia", { features }, sessionId);
    const { data } = await browser.send("Page.captureScreenshot", { format: "png" }, sessionId);
    writeFileSync(path.join(out, `${name}-${label}.png`), Buffer.from(data, "base64"));
  }
  await browser.send("Emulation.setEmulatedMedia", { features: [] }, sessionId);
};

/**
 * Checks one view in one colour scheme.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {import("./screenshots/pages.mjs").Shot} shot - The view.
 * @param {{ theme: string, mode: string }} variant - The theme and the mode.
 * @param {string | undefined} out - The folder for the pictures for review, if any.
 * @returns {Promise<string[]>} The problems found.
 */
const checkView = async (browser, shot, variant, out) => {
  const view = `${shot.name} (${variant.theme}, ${variant.mode})`;
  const { targetId, sessionId } = await openShot(browser, shot, variant, 1);
  try {
    // A tab that is not in front would otherwise report that it has no focus, and the walk with the
    // Tab key would behave differently from one in a tab the person is looking at.
    await browser.send("Emulation.setFocusEmulationEnabled", { enabled: true }, sessionId);
    const violations = await runAxe(browser, sessionId);
    const stops = await walkFocus(browser, sessionId);
    const problems = [...axeProblems(view, violations), ...focusProblems(view, stops)];
    if (out && variant.mode === "light") {
      await saveReviewPictures(browser, sessionId, `${shot.name}-${variant.theme}`, out);
    }
    const reached = `${stops.length} ${stops.length === 1 ? "element" : "elements"} reached with Tab`;
    console.log(`${problems.length === 0 ? "ok  " : "FAIL"} ${view}: ${reached}`);
    return problems;
  } finally {
    await browser.send("Target.closeTarget", { targetId });
  }
};

/**
 * Checks every view asked for, in both themes and both modes, a few at a time.
 * @param {{ shots: import("./screenshots/pages.mjs").Shot[], out: string | undefined, jobs: number }} options - What
 * `readArguments` returned: the views, the folder for the pictures and how many views to check at once.
 * @returns {Promise<number>} The exit code.
 */
export const runA11y = async ({ shots, out, jobs }) => {
  if (out) mkdirSync(out, { recursive: true });
  preparePages(shots);
  const profile = mkdtempSync(path.join(os.tmpdir(), "mokaye-a11y-"));
  let problems = [];
  let chrome;
  try {
    chrome = await launchChrome(findChrome(), profile);
    const browser = await connect(chrome.endpoint);
    const views = shots.flatMap((shot) => VARIANTS.map((variant) => ({ shot, variant })));
    const found = await mapConcurrently(views, jobs, ({ shot, variant }) =>
      checkView(browser, shot, variant, out).catch((error) => {
        const view = `${shot.name} (${variant.theme}, ${variant.mode})`;
        throw new Error(`${view}: ${error.message}`, { cause: error });
      }),
    );
    problems = found.flat();
    browser.close();
  } finally {
    chrome?.child.kill();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    removePages();
  }
  for (const problem of problems) console.error(problem);
  console.log(
    problems.length === 0
      ? `\nNo accessibility problems in ${shots.length * VARIANTS.length} views.`
      : `\n${problems.length} accessibility problem(s).`,
  );
  return problems.length === 0 ? EXIT_OK : EXIT_FAILED;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await runA11y(readArguments(process.argv.slice(2))).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    return EXIT_FAILED;
  });
}
