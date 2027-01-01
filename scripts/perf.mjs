/**
 * @file Measures how heavy and how fast the built app is, so a change that makes it slower shows in the
 * pull request that makes it. For the sign-in screen, the editor and Settings it opens the app in
 * headless Chrome as a first visit (a fresh profile with nothing cached), with the processor slowed
 * four times and a slow mobile network, and records:
 *
 * - the bytes it downloads, by kind: JavaScript and CSS gzipped here, so the number does not depend on
 *   how the server compresses, and fonts as served;
 * - when the largest content was painted (LCP), how much the layout shifted (CLS), and the tasks that
 *   blocked the page for longer than 50 ms;
 * - on the editor, how long each key takes to reach the screen while typing at the end of a long page.
 *
 * Each page is measured three times and the median kept. The sizes are compared with the budgets in
 * `scripts/perf/budgets.json` and the run fails when one is over; the times vary from run to run and
 * machine to machine, so they are only reported, beside the last recorded baseline in
 * `scripts/perf/baseline.json`. In CI the table also goes into the job's summary.
 *
 * The signed-in pages are reached without GitHub or a secret: sign-in is faked in the browser and the
 * device is given a followed repository, as `scripts/lib/fake-session.mjs` describes.
 *
 * ```sh
 * bun run build
 * bun run perf                     # measure and compare
 * bun run perf --write-baseline    # measure and record the numbers as the new baseline
 * bun run perf --runs 5            # more runs per page, for steadier times
 * ```
 */

import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { freePort, startServer, waitUntil } from "./lib/app-server.mjs";
import { connect, evaluate, findChrome, launchChrome, TIMEOUT } from "./lib/chrome.mjs";
import { fakeSignIn, seedDevice } from "./lib/fake-session.mjs";
import { longPage } from "./perf/long-page.mjs";
import { combineRuns, formatTable, overBudget, percentile } from "./perf/report.mjs";

/** Exit code when every size is within its budget. */
export const EXIT_OK = 0;
/** Exit code when a size is over its budget or the run fails. */
export const EXIT_FAILED = 1;

const BASELINE = path.join("scripts", "perf", "baseline.json");
const BUDGETS = path.join("scripts", "perf", "budgets.json");

/**
 * One page to measure.
 * @typedef {object} Page
 * @property {string} name - What the results call it.
 * @property {string} route - The path to open.
 * @property {boolean} signedIn - Whether to open it as a signed-in user with a followed repository.
 * @property {string} ready - A selector that matches once the page has drawn its content.
 * @property {boolean} [typing] - Whether to measure typing on it.
 */

/** The id of the long page. */
const LONG_PAGE_ID = "longpage00";

/** @type {Page[]} */
const PAGES = [
  { name: "sign-in", route: "/", signedIn: false, ready: "a[href^='/auth/login']" },
  { name: "today", route: "/", signedIn: true, ready: ".ProseMirror" },
  { name: "pages", route: "/library", signedIn: true, ready: "ul[aria-label='Pages'] a" },
  {
    name: "editor",
    route: `/page?id=${LONG_PAGE_ID}`,
    signedIn: true,
    ready: ".ProseMirror",
    typing: true,
  },
  { name: "settings", route: "/settings", signedIn: true, ready: "section h2" },
];

/** The files on the device: the long page the editor opens, and enough others to fill the list. */
const FILES = [
  {
    path: `pages/long--${LONG_PAGE_ID}.md`,
    text: `---\nid: ${LONG_PAGE_ID}\ntitle: Long page\n---\n\n${longPage()}`,
  },
  ...Array.from({ length: 200 }, (_, index) => {
    const id = `filler${String(index).padStart(4, "0")}`;
    return {
      path: `pages/filler--${id}.md`,
      text: `---\nid: ${id}\ntitle: Made-up page ${index}\nupdated: 2026-01-01T09:00:00+00:00\n---\n\nA line of text.\n`,
    };
  }),
];

/** How much slower than this machine the processor is made, like a mid-range phone. */
const CPU_SLOWDOWN = 4;

/** A slow mobile network: 150 ms round trips, 1.6 Mbit/s down and 750 kbit/s up. */
const SLOW_NETWORK = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

/** How long the network must stay idle before the page counts as loaded, in milliseconds. */
const QUIET = 1_500;

/** What is typed into the editor, one key at a time. */
const TYPED = "the quick brown fox jumps over the lazy dog ";

/** The pause between two keys, about the pace of quick typing, in milliseconds. */
const KEY_GAP = 60;

/** The resource types Chrome reports, and the kind each is counted as. */
const KIND_OF_TYPE = { Script: "js", Stylesheet: "css", Font: "font" };

/**
 * Watches the timings from the moment the page starts. It runs in the page before any of the app's
 * code, through the debugging protocol, so the page's content security policy does not apply to it.
 */
const OBSERVERS = `(() => {
  const perf = { lcp: 0, cls: 0, tasks: [] };
  window.__mokayePerf = perf;
  const watch = (type, take) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(take)).observe({ type, buffered: true });
    } catch {}
  };
  watch("largest-contentful-paint", (entry) => { perf.lcp = entry.startTime; });
  watch("layout-shift", (entry) => { if (!entry.hadRecentInput) perf.cls += entry.value; });
  watch("longtask", (entry) => { perf.tasks.push(entry.duration); });
})();`;

/**
 * Reads the command line.
 * @param {string[]} args - The arguments after the script's name.
 * @returns {{ runs: number, writeBaseline: boolean }} How many runs per page, and whether to record
 * the results as the new baseline.
 */
const readArguments = (args) => {
  const options = { runs: 3, writeBaseline: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--write-baseline") {
      options.writeBaseline = true;
    } else if (args[index] === "--runs") {
      options.runs = Number(args[index + 1]);
      index += 1;
      if (!Number.isInteger(options.runs) || options.runs < 1) {
        throw new Error("--runs needs a whole number of at least 1.");
      }
    } else {
      throw new Error(`Unknown option ${args[index]}.`);
    }
  }
  return options;
};

/**
 * Records the page's requests from now on, and when the network was last busy.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {{ finished: Map<string, { url: string, type: string }>, inflight: Map<string, string>, last: () => number, stop: () => void }}
 * The finished responses by request, the addresses of the requests still under way, when the last one
 * started or ended, and a function that stops recording.
 */
const recordNetwork = (browser, sessionId) => {
  const seen = new Map();
  const finished = new Map();
  const inflight = new Map();
  let last = Date.now();
  const stop = browser.listen((message) => {
    if (message.sessionId !== sessionId) return;
    const { requestId } = message.params ?? {};
    if (message.method === "Network.requestWillBeSent") {
      inflight.set(requestId, message.params.request.url);
      last = Date.now();
    } else if (message.method === "Network.responseReceived") {
      seen.set(requestId, { url: message.params.response.url, type: message.params.type });
      // Only scripts, stylesheets and fonts are weighed, so only they are waited on to the last
      // byte. Any other request counts as settled once its answer arrives, because the app does not
      // read the body of some answers (a refused token refresh), and Chrome then never reports
      // them finished.
      if (!KIND_OF_TYPE[message.params.type]) inflight.delete(requestId);
    } else if (message.method === "Network.loadingFinished") {
      inflight.delete(requestId);
      if (seen.has(requestId)) finished.set(requestId, seen.get(requestId));
      last = Date.now();
    } else if (message.method === "Network.loadingFailed") {
      inflight.delete(requestId);
      last = Date.now();
    }
  });
  /**
   * Says when the network was last busy.
   * @returns {number} The time, in milliseconds since 1970.
   */
  const lastBusy = () => last;
  return { finished, inflight, last: lastBusy, stop };
};

/**
 * Waits until no request has started or ended for a while.
 * @param {{ inflight: Map<string, string>, last: () => number }} network - What `recordNetwork` returned.
 * @returns {Promise<void>} Resolves when the network is idle.
 */
const waitForQuiet = async (network) => {
  const end = Date.now() + TIMEOUT * 3;
  while (network.inflight.size > 0 || Date.now() - network.last() < QUIET) {
    if (Date.now() > end) {
      const waiting = [...network.inflight.values()].map((url) => url.slice(0, 100)).join(", ");
      throw new Error(
        `The page never stopped loading. Still waiting for: ${waiting || "nothing"}.`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
};

/**
 * Adds up what the page downloaded, by kind, counting each address once.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {Map<string, { url: string, type: string }>} finished - The finished responses by request.
 * @returns {Promise<Record<string, number>>} Bytes by kind.
 */
const measureBytes = async (browser, sessionId, finished) => {
  const bytes = { js: 0, css: 0, font: 0 };
  const counted = new Set();
  for (const [requestId, { url, type }] of finished) {
    const kind = KIND_OF_TYPE[type];
    if (!kind || counted.has(url)) continue;
    counted.add(url);
    const { body, base64Encoded } = await browser.send(
      "Network.getResponseBody",
      { requestId },
      sessionId,
    );
    const raw = Buffer.from(body, base64Encoded ? "base64" : "utf8");
    bytes[kind] += kind === "font" ? raw.length : gzipSync(raw, { level: 9 }).length;
  }
  return bytes;
};

/**
 * Waits until an element matches, and says what the page showed instead when none ever does.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {Page} page - The page, with the selector to wait for.
 * @returns {Promise<void>} Resolves once it matches.
 */
const waitForReady = (browser, sessionId, page) =>
  evaluate(
    browser,
    sessionId,
    `new Promise((resolve, reject) => {
      const end = Date.now() + ${TIMEOUT * 3};
      const tick = () => {
        if (document.querySelector(${JSON.stringify(page.ready)})) resolve(true);
        else if (Date.now() > end) reject(new Error(${JSON.stringify(`${page.name}: nothing matched ${page.ready}. The page showed: `)} + (document.body?.innerText ?? "").slice(0, 120)));
        else setTimeout(tick, 100);
      };
      tick();
    })`,
  );

/**
 * Types into the end of the editor one key at a time, and measures how long each key takes to reach
 * the screen: from the key event to just after the next frame is drawn.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page, showing the editor.
 * @returns {Promise<{ p50: number, p95: number, max: number }>} The latencies.
 */
const measureTyping = async (browser, sessionId) => {
  await evaluate(
    browser,
    sessionId,
    `(() => {
      const editor = document.querySelector(".ProseMirror");
      editor.focus();
      const range = document.createRange();
      range.selectNodeContents(editor.lastElementChild);
      range.collapse(false);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      window.__mokayeTyping = [];
      document.addEventListener("keydown", (event) => {
        const start = event.timeStamp;
        requestAnimationFrame(() => setTimeout(() => window.__mokayeTyping.push(performance.now() - start)));
      }, true);
      return true;
    })()`,
  );
  for (const char of TYPED) {
    const key =
      char === " "
        ? { key: " ", code: "Space", windowsVirtualKeyCode: 32 }
        : {
            key: char,
            code: `Key${char.toUpperCase()}`,
            windowsVirtualKeyCode: char.toUpperCase().charCodeAt(0),
          };
    await browser.send(
      "Input.dispatchKeyEvent",
      { type: "keyDown", text: char, ...key },
      sessionId,
    );
    await browser.send("Input.dispatchKeyEvent", { type: "keyUp", ...key }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, KEY_GAP));
  }
  const { latencies, landed } = await evaluate(
    browser,
    sessionId,
    `new Promise((resolve) => setTimeout(() => resolve({
      latencies: window.__mokayeTyping,
      landed: document.querySelector(".ProseMirror").innerText.includes(${JSON.stringify(TYPED.trim())}),
    }), 500))`,
  );
  if (!landed || latencies.length < TYPED.length) {
    throw new Error("The typed text did not reach the editor, so typing could not be measured.");
  }
  return {
    p50: percentile(latencies, 50),
    p95: percentile(latencies, 95),
    max: Math.max(...latencies),
  };
};

/**
 * Prepares a fresh page: a new browser profile, the device given its repository when the page needs
 * one, and the observers, the slow processor and the slow network in place.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} origin - The app's address.
 * @param {Page} page - The page about to be measured.
 * @returns {Promise<{ contextId: string, sessionId: string }>} The profile and the page.
 */
const freshPage = async (browser, origin, page) => {
  const { browserContextId: contextId } = await browser.send("Target.createBrowserContext", {});
  const { targetId } = await browser.send("Target.createTarget", {
    url: "about:blank",
    browserContextId: contextId,
  });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  await browser.send("Page.enable", {}, sessionId);
  await browser.send("Network.enable", {}, sessionId);
  await browser.send(
    "Emulation.setDeviceMetricsOverride",
    { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
    sessionId,
  );
  if (page.signedIn) {
    const loaded = browser.waitFor("Page.loadEventFired", sessionId);
    await browser.send("Page.navigate", { url: `${origin}/manifest.webmanifest` }, sessionId);
    await loaded;
    await seedDevice(browser, sessionId, FILES);
    await fakeSignIn(browser, sessionId);
  }
  await browser.send("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVERS }, sessionId);
  await browser.send("Network.setBypassServiceWorker", { bypass: true }, sessionId);
  await browser.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN }, sessionId);
  await browser.send("Network.emulateNetworkConditions", SLOW_NETWORK, sessionId);
  return { contextId, sessionId };
};

/**
 * Measures one page once, as a first visit.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} origin - The app's address.
 * @param {Page} page - The page.
 * @returns {Promise<import("./perf/report.mjs").PageResult>} What it came to.
 */
const measurePage = async (browser, origin, page) => {
  const { contextId, sessionId } = await freshPage(browser, origin, page);
  const network = recordNetwork(browser, sessionId);
  try {
    const loaded = browser.waitFor("Page.loadEventFired", sessionId);
    await browser.send("Page.navigate", { url: `${origin}${page.route}` }, sessionId);
    await loaded;
    await waitForReady(browser, sessionId, page);
    await waitForQuiet(network);
    const bytes = await measureBytes(browser, sessionId, network.finished);
    const perf = await evaluate(browser, sessionId, "window.__mokayePerf");
    const typing = page.typing ? await measureTyping(browser, sessionId) : null;
    return {
      bytes,
      lcp: perf.lcp,
      cls: perf.cls,
      longTasks: perf.tasks.length,
      blocking: perf.tasks.reduce((sum, duration) => sum + Math.max(0, duration - 50), 0),
      typing,
    };
  } finally {
    network.stop();
    await browser.send("Target.disposeBrowserContext", { browserContextId: contextId });
  }
};

/**
 * Reads a JSON file of the run, or a default when it is not there.
 * @param {string} file - The file.
 * @param {unknown} fallback - What to use when it is missing.
 * @returns {unknown} Its contents.
 */
const readJson = (file, fallback) =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;

/**
 * Measures every page, prints the table, and compares the sizes with their budgets.
 * @param {{ runs: number, writeBaseline: boolean }} options - What `readArguments` returned.
 * @returns {Promise<number>} The exit code.
 */
export const runPerf = async (options) => {
  if (!existsSync(path.join(".next", "BUILD_ID"))) {
    throw new Error("Build the app first with `bun run build`.");
  }
  const port = await freePort();
  const origin = `http://localhost:${port}`;
  const server = startServer(port);
  const profile = mkdtempSync(path.join(os.tmpdir(), "mokaye-perf-"));
  let chrome;
  try {
    await waitUntil(origin, true);
    chrome = await launchChrome(findChrome(), profile);
    const browser = await connect(chrome.endpoint);
    const results = {};
    for (const page of PAGES) {
      const runs = [];
      const started = Date.now();
      for (let run = 0; run < options.runs; run += 1)
        runs.push(await measurePage(browser, origin, page));
      results[page.name] = combineRuns(runs);
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`Measured ${page.name} (${options.runs} runs, ${seconds} s).`);
    }
    browser.close();
    const budgets = /** @type {Record<string, Record<string, number>>} */ (readJson(BUDGETS, {}));
    const baseline =
      /** @type {{ pages: Record<string, import("./perf/report.mjs").PageResult> }} */ (
        readJson(BASELINE, { pages: {} })
      );
    const table = formatTable(results, baseline.pages, budgets);
    console.log(`\n${table}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Performance\n\n${table}\n\n`);
    }
    if (options.writeBaseline) {
      const recorded = {
        runs: options.runs,
        cpuSlowdown: CPU_SLOWDOWN,
        network: "Slow 4G",
        pages: results,
      };
      writeFileSync(BASELINE, `${JSON.stringify(recorded, null, 2)}\n`);
      console.log(`Recorded the baseline in ${BASELINE}.`);
    }
    const problems = overBudget(results, budgets);
    for (const problem of problems) console.error(problem);
    return problems.length > 0 ? EXIT_FAILED : EXIT_OK;
  } finally {
    chrome?.child.kill();
    server.kill();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await runPerf(readArguments(process.argv.slice(2))).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    return EXIT_FAILED;
  });
}
