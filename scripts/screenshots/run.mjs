/**
 * @file Makes screenshots of the app's screens from made-up content, for a pull request. It renders
 * the app's own components with the content in `fixtures.ts`, opens the pages in headless Chrome in
 * light and dark, and saves each one as a PNG in a folder outside the repository. Nothing in the
 * images comes from a signed-in session or from a real repository, so they are safe to attach to
 * a public pull request. They are attached, never committed.
 *
 * Chrome is driven over its remote debugging port with Node's built-in WebSocket, so no package is
 * needed and the same code runs on macOS, Linux and Windows. Setting the viewport through the
 * protocol gives the exact size of a phone, which a plain headless window cannot. It needs a built
 * app, because the pages link the build's stylesheet and fonts, and Chrome (set `CHROME_PATH` when
 * it is not in a usual place).
 *
 * ```sh
 * bun run build
 * bun run screenshots settings choose --out ../pr-shots
 * gh pr edit --attach ../pr-shots/settings-light.png --attach ../pr-shots/settings-dark.png
 * ```
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CHUNKS = path.join(".next", "static", "chunks");
const THEMES = ["light", "dark"];

/** The picture is taken at this scale, so it stays sharp on a high density screen. */
const SCALE = 2;

/** How long to wait for Chrome to start or a page to load, in milliseconds. */
const TIMEOUT = 20_000;

/**
 * One image: the page to open, how large the window is, and what to call the result.
 * @typedef {object} Shot
 * @property {string} name - The view's name, which is also the start of the file name.
 * @property {string} [file] - The rendered page to open, when it is not the one with the same name.
 * @property {number} width - The viewport's width in CSS pixels.
 * @property {number} height - The viewport's height in CSS pixels.
 */

/** @type {Shot[]} */
const SHOTS = [
  { name: "sign-in", width: 1440, height: 900 },
  { name: "choose", width: 1440, height: 900 },
  { name: "install", width: 1440, height: 900 },
  { name: "problem", width: 1440, height: 900 },
  { name: "error", width: 1440, height: 900 },
  { name: "settings", width: 1440, height: 900 },
  { name: "sign-in-phone", file: "sign-in", width: 390, height: 844 },
  { name: "choose-phone", file: "choose", width: 390, height: 844 },
  { name: "settings-phone", file: "settings", width: 390, height: 844 },
];

/**
 * Reads the command line: the views to make, and where to save them.
 * @param {string[]} args - The arguments after the script's name.
 * @returns {{ shots: Shot[], out: string }} The views, and the folder to save them in.
 */
const readArguments = (args) => {
  const names = [];
  let out;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--out") {
      out = args[index + 1];
      index += 1;
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown option ${arg}.`);
    } else {
      names.push(arg);
    }
  }
  if (!out) {
    throw new Error("--out <folder> is needed. Use a folder outside the repository.");
  }
  const unknown = names.filter((name) => !SHOTS.some((shot) => shot.name === name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown view ${unknown.join(", ")}. Views: ${SHOTS.map((shot) => shot.name).join(", ")}.`,
    );
  }
  const shots = names.length === 0 ? SHOTS : SHOTS.filter((shot) => names.includes(shot.name));
  return { shots, out };
};

/**
 * Finds Chrome.
 * @returns {string} The path to the program.
 */
const chrome = () => {
  const roots = [
    process.env.PROGRAMFILES,
    process.env["PROGRAMFILES(X86)"],
    process.env.LOCALAPPDATA,
  ];
  const found = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    ...roots.map(
      (root) => root && path.join(root, "Google", "Chrome", "Application", "chrome.exe"),
    ),
  ].find((candidate) => candidate && existsSync(candidate));
  if (!found) {
    throw new Error("Chrome was not found. Set CHROME_PATH to the browser's program.");
  }
  return found;
};

/**
 * Starts headless Chrome on a free debugging port and waits until it says where it listens.
 * @param {string} program - The path to Chrome.
 * @param {string} profile - An empty folder for the browser's own files.
 * @returns {Promise<{ child: import("node:child_process").ChildProcess, endpoint: string }>} The
 * process, and the WebSocket address of the browser.
 */
const launch = (program, profile) =>
  new Promise((resolve, reject) => {
    const child = spawn(
      program,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--remote-debugging-port=0",
        `--user-data-dir=${profile}`,
        "about:blank",
      ],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    const timer = setTimeout(() => reject(new Error("Chrome did not start.")), TIMEOUT);
    let output = "";
    child.stderr.on("data", (chunk) => {
      output += chunk;
      const endpoint = /DevTools listening on (ws:\/\/\S+)/.exec(output)?.[1];
      if (endpoint) {
        clearTimeout(timer);
        resolve({ child, endpoint });
      }
    });
    child.on("error", reject);
  });

/**
 * What a script needs from a connection to the browser.
 * @typedef {object} Connection
 * @property {(method: string, params?: object, sessionId?: string) => Promise<unknown>} send - Sends
 * a command and resolves with its result.
 * @property {(method: string, sessionId: string) => Promise<void>} waitFor - Waits for one event of
 * a page.
 * @property {() => void} close - Closes the connection.
 */

/**
 * Opens a connection to the browser.
 * @param {string} endpoint - The browser's WebSocket address.
 * @returns {Promise<Connection>} The connection.
 */
const connect = async (endpoint) => {
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", () => reject(new Error("Could not reach Chrome.")), {
      once: true,
    });
  });
  const pending = new Map();
  const listeners = new Set();
  let nextId = 0;
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined) {
      const wait = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) wait.reject(new Error(`${wait.method}: ${message.error.message}`));
      else wait.resolve(message.result);
    }
    for (const listener of listeners) listener(message);
  });

  /**
   * Sends one command and resolves with its result.
   * @param {string} method - The protocol method, such as `Page.navigate`.
   * @param {object} [params] - Its parameters.
   * @param {string} [sessionId] - The page the command is for, when it is not for the browser.
   * @returns {Promise<unknown>} The result.
   */
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      nextId += 1;
      pending.set(nextId, { resolve, reject, method });
      socket.send(JSON.stringify({ id: nextId, method, params, sessionId }));
    });

  /**
   * Waits for one event of a page.
   * @param {string} method - The event's name, such as `Page.loadEventFired`.
   * @param {string} sessionId - The page.
   * @returns {Promise<void>} Resolves when the event arrives.
   */
  const waitFor = (method, sessionId) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`Timed out waiting for ${method}.`)),
        TIMEOUT,
      );
      /**
       * Settles the wait when the event it is for arrives.
       * @param {{ method?: string, sessionId?: string }} message - A message from the browser.
       */
      const listener = (message) => {
        if (message.method === method && message.sessionId === sessionId) {
          clearTimeout(timer);
          listeners.delete(listener);
          resolve();
        }
      };
      listeners.add(listener);
    });

  /**
   * Closes the connection.
   * @returns {void}
   */
  const close = () => socket.close();

  return { send, waitFor, close };
};

/**
 * Takes one picture of one view in one colour scheme and saves it in the output folder.
 * @param {Connection} browser - The connection to Chrome.
 * @param {Shot} shot - The view.
 * @param {string} theme - `light` or `dark`.
 * @param {string} out - The folder to save in.
 * @returns {Promise<void>} Resolves when the picture is saved.
 */
const photograph = async (browser, shot, theme, out) => {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  await browser.send("Page.enable", {}, sessionId);
  await browser.send(
    "Emulation.setDeviceMetricsOverride",
    { width: shot.width, height: shot.height, deviceScaleFactor: SCALE, mobile: false },
    sessionId,
  );
  const loaded = browser.waitFor("Page.loadEventFired", sessionId);
  const page = path.resolve(CHUNKS, `shot-${shot.file ?? shot.name}-${theme}.html`);
  await browser.send("Page.navigate", { url: pathToFileURL(page).href }, sessionId);
  await loaded;
  // Fonts load after the page does, and a picture taken before then shows the fallback typeface.
  await browser.send(
    "Runtime.evaluate",
    { expression: "document.fonts.ready.then(() => true)", awaitPromise: true },
    sessionId,
  );
  const { data } = await browser.send("Page.captureScreenshot", { format: "png" }, sessionId);
  writeFileSync(path.join(out, `${shot.name}-${theme}.png`), Buffer.from(data, "base64"));
  await browser.send("Target.closeTarget", { targetId });
};

const { shots, out } = readArguments(process.argv.slice(2));

if (!existsSync(CHUNKS)) {
  throw new Error("Build the app first with `bun run build`.");
}
mkdirSync(out, { recursive: true });
const rendered = spawnSync(
  process.execPath,
  [path.join("node_modules", "vitest", "vitest.mjs"), "run", "-c", "vitest.screenshots.config.mts"],
  { encoding: "utf8" },
);
if (rendered.status !== 0) {
  throw new Error(`Rendering the pages failed:\n${rendered.stdout}\n${rendered.stderr}`);
}

const profile = mkdtempSync(path.join(os.tmpdir(), "mokaye-shots-"));
const { child, endpoint } = await launch(chrome(), profile);
try {
  const browser = await connect(endpoint);
  for (const shot of shots) {
    for (const theme of THEMES) {
      await photograph(browser, shot, theme, out);
    }
  }
  browser.close();
} finally {
  child.kill();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  for (const name of readdirSync(CHUNKS)) {
    if (name.startsWith("shot-")) {
      rmSync(path.join(CHUNKS, name));
    }
  }
}
console.log(`Wrote ${shots.length * THEMES.length} images to ${out}.`);
