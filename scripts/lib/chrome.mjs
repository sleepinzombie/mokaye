/**
 * @file Starts headless Chrome and talks to it over its remote debugging port with Node's built-in
 * WebSocket, so the scripts that need a browser (the screenshots and the offline check) need no package
 * and run the same on macOS, Linux and Windows. Set `CHROME_PATH` when Chrome is not in a usual place.
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

/** How long to wait for Chrome to start or a page to load, in milliseconds. */
export const TIMEOUT = 20_000;

/** How long Chrome may take to answer a command, which is longer than any wait a page does itself. */
export const COMMAND_TIMEOUT = 60_000;

/**
 * Finds Chrome.
 * @returns {string} The path to the program.
 */
export const findChrome = () => {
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
export const launchChrome = (program, profile) =>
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
 * @property {(handler: (message: { method?: string, params?: Record<string, unknown>, sessionId?: string }) => void) => () => void} listen
 * - Calls a function for every event the browser sends, until the function it returns is called.
 * @property {() => void} close - Closes the connection.
 */

/**
 * Opens a connection to the browser.
 * @param {string} endpoint - The browser's WebSocket address.
 * @returns {Promise<Connection>} The connection.
 */
export const connect = async (endpoint) => {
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
      // The answer to a command that was given up on.
      if (!wait) return;
      pending.delete(message.id);
      clearTimeout(wait.timer);
      if (message.error) wait.reject(new Error(`${wait.method}: ${message.error.message}`));
      else wait.resolve(message.result);
    }
    for (const listener of listeners) listener(message);
  });

  /**
   * Sends one command and resolves with its result. It fails when Chrome does not answer in time, so a
   * script never waits for ever.
   * @param {string} method - The protocol method, such as `Page.navigate`.
   * @param {object} [params] - Its parameters.
   * @param {string} [sessionId] - The page the command is for, when it is not for the browser.
   * @returns {Promise<unknown>} The result.
   */
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      nextId += 1;
      const id = nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method}: Chrome did not answer in ${COMMAND_TIMEOUT / 1000} seconds.`));
      }, COMMAND_TIMEOUT);
      pending.set(id, { resolve, reject, method, timer });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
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

  /**
   * Calls a function for every message from the browser.
   * @param {(message: object) => void} handler - What to call.
   * @returns {() => void} A function that stops the calls.
   */
  const listen = (handler) => {
    listeners.add(handler);
    return () => listeners.delete(handler);
  };

  return { send, waitFor, listen, close };
};

/**
 * Runs an expression in a page and returns its value.
 * @param {Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {string} expression - The expression, which may be a promise.
 * @returns {Promise<unknown>} Its value.
 */
export const evaluate = async (browser, sessionId, expression) => {
  const result = await browser.send(
    "Runtime.evaluate",
    { expression, awaitPromise: true, returnByValue: true },
    sessionId,
  );
  if (result.exceptionDetails) {
    const description = result.exceptionDetails.exception?.description ?? "";
    throw new Error(description.split("\n")[0].replace(/^Error: /, "") || "The page failed.");
  }
  return result.result.value;
};
