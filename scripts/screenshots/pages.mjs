/**
 * @file The screens the screenshot tool and the accessibility run open, and how they are prepared and
 * opened. The pages are rendered from the app's own components with the made-up content in
 * `fixtures.ts`, written into the build's chunk folder so they use the built stylesheet and fonts, and
 * opened in headless Chrome at the size each view asks for.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { evaluate, TIMEOUT } from "../lib/chrome.mjs";

/** Where the build keeps its scripts and stylesheets, and where the pages are written. */
export const CHUNKS = path.join(".next", "static", "chunks");

/** The colour modes every view is rendered in. */
export const MODES = ["light", "dark"];

/** The themes every view is rendered in. */
export const THEMES = ["paper", "studio"];

/** Every theme and mode, which together give the four variants of a view. */
export const VARIANTS = THEMES.flatMap((theme) => MODES.map((mode) => ({ theme, mode })));

/**
 * What shows that the editor has started and has focus. The toolbar is rendered only once the editor
 * exists, and it is shown only while the editor has focus.
 */
const EDITOR_READY = "[role=toolbar]:not(.hidden)";

/**
 * One view: the page to open, how large the window is, and what to call the result.
 * @typedef {object} Shot
 * @property {string} name - The view's name, which is also the start of the file name.
 * @property {string} [file] - The rendered page to open, when it is not the one with the same name.
 * @property {number} width - The viewport's width in CSS pixels.
 * @property {number} height - The viewport's height in CSS pixels.
 * @property {string} [focus] - A selector for the element to focus once the page has loaded.
 * @property {string} [ready] - A selector that must match before the page is used, for a page that
 * builds itself in the browser. Opening fails with a message when it never does, so a picture or a
 * check of a loading screen never passes for the real one.
 * @property {string} [click] - A selector for an element to click once the editor is ready, such as the
 * code block's language button, to open what it opens.
 * @property {string} [type] - Text to type at the end of the editor once it is ready, such as `/` to open
 * the block menu. Opening fails when the menu never appears.
 * @property {boolean} [modal] - Whether to open the page's dialog over the rest, as the app does.
 */

/** What a view of a page with a conflict needs: the editor, with the banner loaded above its text. */
const CONFLICT = { focus: ".ProseMirror", ready: EDITOR_READY };
/** The button that opens the conflict cards. */
const CHOOSE = '.editor-header [aria-haspopup="dialog"]';

/** @type {Shot[]} */
export const SHOTS = [
  { name: "sign-in", width: 1440, height: 900 },
  { name: "choose", width: 1440, height: 900 },
  { name: "install", width: 1440, height: 900 },
  { name: "setup", width: 1440, height: 900 },
  { name: "setup-readonly", width: 1440, height: 900 },
  { name: "setup-protected", width: 1440, height: 900 },
  { name: "setup-failed", width: 1440, height: 900 },
  { name: "pull", width: 1440, height: 900 },
  { name: "pull-failed", width: 1440, height: 900 },
  { name: "problem", width: 1440, height: 900 },
  { name: "error", width: 1440, height: 900 },
  { name: "settings", width: 1440, height: 1800 },
  { name: "settings-confirm", width: 1440, height: 1800 },
  { name: "update-notice", width: 1440, height: 900 },
  { name: "offline", width: 1440, height: 900 },
  { name: "settings-unsent", width: 1440, height: 1800 },
  { name: "components", width: 1440, height: 2350 },
  { name: "pages", width: 1440, height: 900 },
  { name: "pages-empty", width: 1440, height: 900 },
  { name: "pages-phone", file: "pages", width: 390, height: 844 },
  { name: "today-past-phone", file: "today-past", width: 390, height: 844, ready: ".ProseMirror" },
  { name: "today", width: 1440, height: 900, ready: ".ProseMirror" },
  { name: "today-phone", file: "today", width: 390, height: 844, ready: ".ProseMirror" },
  {
    name: "today-empty-phone",
    file: "today-empty",
    width: 390,
    height: 844,
    ready: ".ProseMirror",
  },
  { name: "page", width: 1440, height: 900, focus: ".ProseMirror", ready: EDITOR_READY },
  {
    name: "page-phone",
    file: "page",
    width: 390,
    height: 844,
    focus: ".ProseMirror",
    ready: EDITOR_READY,
  },
  { name: "pages-unpublished", width: 1440, height: 900 },
  { name: "pages-unpublished-phone", file: "pages-unpublished", width: 390, height: 844 },
  { name: "pages-tree", width: 1440, height: 900 },
  { name: "pages-tree-phone", file: "pages-tree", width: 390, height: 844 },
  { name: "pages-favourites", width: 1440, height: 900 },
  { name: "pages-trashed", width: 1440, height: 900 },
  { name: "pages-trashed-phone", file: "pages-trashed", width: 390, height: 844 },
  { name: "page-trashed", width: 1440, height: 900 },
  { name: "page-trashed-phone", file: "page-trashed", width: 390, height: 844 },
  { name: "capture", width: 1440, height: 900, modal: true },
  { name: "capture-phone", file: "capture", width: 390, height: 844, modal: true },
  { name: "captured-phone", file: "captured", width: 390, height: 844 },
  { name: "note-phone", file: "note", width: 390, height: 844, ready: ".ProseMirror" },
  { name: "inbox", width: 1440, height: 900 },
  { name: "inbox-phone", file: "inbox", width: 390, height: 844 },
  { name: "inbox-empty-phone", file: "inbox-empty", width: 390, height: 844 },
  { name: "trash", width: 1440, height: 900 },
  { name: "trash-phone", file: "trash", width: 390, height: 844 },
  { name: "trash-delete", width: 1440, height: 900, modal: true },
  { name: "trash-delete-phone", file: "trash-delete", width: 390, height: 844, modal: true },
  { name: "pages-favourites-phone", file: "pages-favourites", width: 390, height: 844 },
  { name: "pages-conflict", width: 1440, height: 900 },
  { name: "pages-conflict-phone", file: "pages-conflict", width: 390, height: 844 },
  { name: "pages-unmerged-phone", file: "pages-unmerged", width: 390, height: 844 },
  { name: "page-unpublished-phone", file: "page-unpublished", width: 390, height: 844 },
  ...[
    "waiting",
    "done",
    "publishing",
    "offline",
    "busy",
    "signed-out",
    "protected",
    "forbidden",
    "missing",
    "newer",
    "unreadable",
  ].map((state) => ({
    name: `sync-${state}-phone`,
    file: `sync-${state}`,
    width: 390,
    height: 844,
    modal: true,
  })),
  { name: "sync-panel", file: "sync-waiting", width: 1440, height: 900, modal: true },
  { name: "sync-list", width: 1440, height: 900 },
  { name: "sync-list-phone", file: "sync-list", width: 390, height: 844 },
  { name: "sync-page-phone", file: "sync-page", width: 390, height: 844 },
  { name: "sync-stale-phone", file: "sync-stale", width: 390, height: 844 },
  { name: "sync-device-phone", file: "sync-device", width: 390, height: 1900 },
  { name: "page-conflict", file: "page-conflict", width: 1440, height: 900, ...CONFLICT },
  { name: "page-conflict-phone", file: "page-conflict", width: 390, height: 844, ...CONFLICT },
  {
    name: "page-conflict-choose",
    file: "page-conflict",
    width: 1440,
    height: 900,
    ...CONFLICT,
    click: CHOOSE,
  },
  {
    name: "page-conflict-choose-phone",
    file: "page-conflict",
    width: 390,
    height: 844,
    ...CONFLICT,
    click: CHOOSE,
  },
  ...["menu", "move", "parent", "icon"].flatMap((name) => [
    { name: `page-${name}`, width: 1440, height: 900, modal: true },
    {
      name: `page-${name}-phone`,
      file: `page-${name}`,
      width: 390,
      height: 844,
      modal: true,
    },
  ]),
  { name: "page-missing", width: 1440, height: 900 },
  { name: "page-source", width: 1440, height: 900 },
  { name: "page-source-phone", file: "page-source", width: 390, height: 844 },
  { name: "editor", width: 1440, height: 1500, focus: ".ProseMirror", ready: EDITOR_READY },
  { name: "editor-wide", width: 1920, height: 1100, focus: ".ProseMirror", ready: EDITOR_READY },
  { name: "editor-full", width: 1920, height: 1100, focus: ".ProseMirror", ready: EDITOR_READY },
  {
    name: "editor-menu",
    file: "editor-menu",
    width: 1440,
    height: 800,
    focus: ".ProseMirror",
    ready: EDITOR_READY,
    type: "/",
  },
  {
    name: "editor-menu-filtered",
    file: "editor-menu",
    width: 1440,
    height: 800,
    focus: ".ProseMirror",
    ready: EDITOR_READY,
    type: "/he",
  },
  {
    name: "editor-menu-phone",
    file: "editor-menu",
    width: 390,
    height: 560,
    focus: ".ProseMirror",
    ready: EDITOR_READY,
    type: "/",
  },
  {
    name: "editor-language-picker",
    file: "editor",
    width: 1440,
    height: 1500,
    focus: ".ProseMirror",
    ready: EDITOR_READY,
    click: ".milkdown-code-block .language-button",
  },
  { name: "settings-wide", width: 1920, height: 1800 },
  { name: "settings-full", width: 1920, height: 1800 },
  { name: "sign-in-phone", file: "sign-in", width: 390, height: 844 },
  { name: "choose-phone", file: "choose", width: 390, height: 844 },
  { name: "setup-phone", file: "setup", width: 390, height: 844 },
  { name: "update-notice-phone", file: "update-notice", width: 390, height: 844 },
  { name: "offline-phone", file: "offline", width: 390, height: 844 },
  { name: "pull-phone", file: "pull", width: 390, height: 844 },
  { name: "settings-phone", file: "settings", width: 390, height: 2300 },
  { name: "components-phone", file: "components", width: 390, height: 3150 },
  {
    name: "editor-phone",
    file: "editor",
    width: 390,
    height: 2000,
    focus: ".ProseMirror",
    ready: EDITOR_READY,
  },
];

/**
 * Renders the pages for some views into the build's chunk folder, and bundles the editor when one of
 * them shows it. Needs a built app.
 * @param {Shot[]} shots - The views that will be opened.
 * @returns {void}
 */
export const preparePages = (shots) => {
  if (!existsSync(CHUNKS)) {
    throw new Error("Build the app first with `bun run build`.");
  }
  const rendered = spawnSync(
    process.execPath,
    [
      path.join("node_modules", "vitest", "vitest.mjs"),
      "run",
      "-c",
      "vitest.screenshots.config.mts",
    ],
    { encoding: "utf8" },
  );
  if (rendered.status !== 0) {
    throw new Error(`Rendering the pages failed:\n${rendered.stdout}\n${rendered.stderr}`);
  }
  if (!shots.some((shot) => shot.ready)) return;
  const bundled = spawnSync(
    "bun",
    [
      "build",
      path.join("scripts", "screenshots", "editor-entry.tsx"),
      "--target",
      "browser",
      "--format",
      "iife",
      "--outdir",
      CHUNKS,
      "--entry-naming",
      "shot-editor.[ext]",
      "--asset-naming",
      "shot-[name].[ext]",
      "--define",
      'process.env.NODE_ENV="production"',
    ],
    { encoding: "utf8" },
  );
  if (bundled.status !== 0) {
    throw new Error(`Bundling the editor failed:\n${bundled.stdout}\n${bundled.stderr}`);
  }
};

/**
 * Removes the rendered pages and the editor bundle from the build's chunk folder.
 * @returns {void}
 */
export const removePages = () => {
  for (const name of readdirSync(CHUNKS)) {
    if (name.startsWith("shot-")) rmSync(path.join(CHUNKS, name));
  }
};

/**
 * Waits until a page is ready to be used: its fonts have loaded, and for a page that builds itself in
 * the browser, the element that shows it has finished. Fails with a message when that never happens.
 * @param {import("../lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {Shot} shot - The view.
 * @returns {Promise<void>} Resolves when the page is ready.
 */
const settle = async (browser, sessionId, shot) => {
  const focus = JSON.stringify(shot.focus ?? null);
  const ready = JSON.stringify(shot.ready ?? null);
  const expression = `new Promise((resolve, reject) => {
    const end = Date.now() + ${TIMEOUT};
    const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const tick = async () => {
      if (${focus}) document.querySelector(${focus})?.focus();
      if (!${ready} || document.querySelector(${ready})) {
        await document.fonts.ready;
        await frame();
        resolve(true);
      } else if (Date.now() > end) {
        reject(new Error(${JSON.stringify(`${shot.name}: nothing matched ${shot.ready} in time, so the page did not finish loading.`)}));
      } else {
        setTimeout(tick, 100);
      }
    };
    tick();
  })`;
  const result = await browser.send(
    "Runtime.evaluate",
    { expression, awaitPromise: true },
    sessionId,
  );
  if (result.exceptionDetails) {
    const description = result.exceptionDetails.exception?.description ?? "";
    throw new Error(
      description.split("\n")[0].replace(/^Error: /, "") ||
        `${shot.name}: the page did not finish.`,
    );
  }
};

/**
 * Clicks an element in the page and waits a moment for what it opens to draw.
 * @param {import("../lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {Shot} shot - The view, with the selector to click.
 * @returns {Promise<void>} Resolves once the click has been made and the page has drawn.
 */
const clickIn = async (browser, sessionId, shot) => {
  const result = await browser.send(
    "Runtime.evaluate",
    {
      expression: `(async () => {
        const target = document.querySelector(${JSON.stringify(shot.click)});
        if (!target) throw new Error(${JSON.stringify(`${shot.name}: nothing matched ${shot.click} to click.`)});
        target.click();
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      })()`,
      awaitPromise: true,
    },
    sessionId,
  );
  if (result.exceptionDetails) {
    throw new Error(`${shot.name}: nothing matched ${shot.click} to click.`);
  }
};

/**
 * Starts a new line at the end of the editor, types some text on it and waits for the block menu it opens, so a picture or a
 * check of the menu is of the real thing. The text goes in as the browser's own text input, as a
 * keyboard would send it.
 * @param {import("../lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page, showing the editor.
 * @param {Shot} shot - The view, with the text to type.
 * @returns {Promise<void>} Resolves when the menu is showing.
 */
const typeInEditor = async (browser, sessionId, shot) => {
  await browser.send(
    "Runtime.evaluate",
    {
      expression: `(() => {
        const editor = document.querySelector(".ProseMirror");
        editor.focus();
        const range = document.createRange();
        range.selectNodeContents(editor.lastElementChild);
        range.collapse(false);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      })()`,
    },
    sessionId,
  );
  const enter = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" };
  await browser.send("Input.dispatchKeyEvent", { type: "keyDown", ...enter }, sessionId);
  await browser.send("Input.dispatchKeyEvent", { type: "keyUp", ...enter }, sessionId);
  await browser.send("Input.insertText", { text: shot.type }, sessionId);
  const result = await browser.send(
    "Runtime.evaluate",
    {
      expression: `new Promise((resolve, reject) => {
        const end = Date.now() + ${TIMEOUT};
        const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const tick = async () => {
          if (document.querySelector('.milkdown-slash-menu[data-show="true"] [role=option]')) {
            await frame();
            resolve(true);
          } else if (Date.now() > end) reject(new Error(${JSON.stringify(`${shot.name}: the block menu did not open.`)}));
          else setTimeout(tick, 100);
        };
        tick();
      })`,
      awaitPromise: true,
    },
    sessionId,
  );
  if (result.exceptionDetails) {
    throw new Error(`${shot.name}: the block menu did not open after typing ${shot.type}.`);
  }
};

/**
 * Opens one view in one theme and mode in a new tab, at the view's size, and waits until it is ready.
 * @param {import("../lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {Shot} shot - The view.
 * @param {{ theme: string, mode: string }} variant - The theme (`paper` or `studio`) and the mode
 * (`light` or `dark`).
 * @param {number} scale - The device pixel ratio.
 * @returns {Promise<{ targetId: string, sessionId: string }>} The tab, which the caller closes.
 */
export const openShot = async (browser, shot, { theme, mode }, scale) => {
  // A window of its own, because Chrome draws no frame for a tab hidden behind another, and a view
  // waits for frames. With several views open at once, one in a shared window would wait for ever.
  const target = { url: "about:blank", newWindow: true };
  const { targetId } = await browser.send("Target.createTarget", target);
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  await browser.send("Page.enable", {}, sessionId);
  await browser.send(
    "Emulation.setDeviceMetricsOverride",
    { width: shot.width, height: shot.height, deviceScaleFactor: scale, mobile: false },
    sessionId,
  );
  const loaded = browser.waitFor("Page.loadEventFired", sessionId);
  const page = path.resolve(CHUNKS, `shot-${shot.file ?? shot.name}-${theme}-${mode}.html`);
  await browser.send("Page.navigate", { url: pathToFileURL(page).href }, sessionId);
  await loaded;
  await settle(browser, sessionId, shot);
  if (shot.click) await clickIn(browser, sessionId, shot);
  if (shot.type) await typeInEditor(browser, sessionId, shot);
  if (shot.modal) {
    await evaluate(
      browser,
      sessionId,
      `const dialog = document.querySelector("dialog"); dialog.showModal(); dialog.focus();`,
    );
  }
  return { targetId, sessionId };
};
