/**
 * @file Checks that the app opens with the network gone. It starts the built app, opens it in headless
 * Chrome as a signed-in user, waits for the service worker to take over, stops the server and reloads. The
 * pages that were opened, and the offline page for one that never was, must still appear. Then it removes
 * the worker and reloads once more, and the page must fail to load. That last step is what shows the check
 * can fail, so a check that passes only because something else answers is caught.
 *
 * Sign-in is faked in the browser, not in the app: the token refresh and GitHub's API are answered from
 * here, so nothing real is reached and no secret is needed. A check that took away only GitHub would still
 * pass while the page itself failed to load, so the whole origin is taken away.
 *
 * Run it from the repository root after `bun run build`. Set `CHROME_PATH` when Chrome is not in a usual
 * place.
 *
 * ```sh
 * bun run build
 * bun run offline-check
 * ```
 */

import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { connect, findChrome, launchChrome, TIMEOUT } from "./lib/chrome.mjs";

/** Exit code when every check passes. */
export const EXIT_OK = 0;
/** Exit code when a check fails. */
export const EXIT_FAILED = 1;

/** The title every page of the app has. */
const APP_TITLE = "Mokaye";

/** What the page for an address that was never opened on this device says. */
const OFFLINE_HEADING = "This page is not available offline";

/** How long to wait for the app to settle after a page loads, in milliseconds. */
const SETTLE = 10_000;

/** Made-up settings, so the server starts and nothing here is a secret. */
const SERVER_ENV = {
  NEXT_TELEMETRY_DISABLED: "1",
  GITHUB_APP_CLIENT_ID: "check-client-id",
  GITHUB_APP_CLIENT_SECRET: "check-client-secret",
  SESSION_SECRET: "check-session-secret-with-at-least-32-characters",
  OWNER_GITHUB_LOGIN: "check-owner",
};

/**
 * What a page load came to, as seen from the browser.
 * @typedef {object} Observation
 * @property {string | undefined} errorText - The browser's reason the navigation failed, if it did.
 * @property {string} url - The address the page ended up on.
 * @property {string} title - The page's title.
 * @property {string} text - The text on the page, as the app has drawn it.
 * @property {string} html - The document the browser received, before the app drew anything. The
 * app's own screens can replace the page on show, so what the worker served is read from here.
 */

/**
 * Says what kind of page a load produced.
 * @param {Observation} seen - What the browser saw.
 * @param {string} origin - The address of the app.
 * @returns {"app" | "offline-page" | "browser-error" | "unknown"} The kind of page.
 * @example
 * classifyLoad({ errorText: "net::ERR_CONNECTION_REFUSED", url: "", title: "", text: "", html: "" }, "http://localhost:3000");
 * // "browser-error"
 */
export const classifyLoad = (seen, origin) => {
  if (seen.errorText || !seen.url.startsWith(origin)) return "browser-error";
  if (seen.html.includes(OFFLINE_HEADING) || seen.text.includes(OFFLINE_HEADING)) {
    return "offline-page";
  }
  return seen.title === APP_TITLE ? "app" : "unknown";
};

/**
 * Builds the answer the fake network gives to a request the app makes.
 * @param {string} url - The address requested.
 * @param {string} method - The HTTP method.
 * @param {Record<string, string>} requestHeaders - The request's headers.
 * @returns {{ status: number, headers: Record<string, string>, body: string } | null} The answer, or
 * `null` for a request that is not faked.
 * @example
 * fakeReply("http://localhost:3000/auth/refresh", "POST", {})?.status; // 200
 */
export const fakeReply = (url, method, requestHeaders) => {
  const { host, pathname } = new URL(url);
  const json = { "content-type": "application/json" };
  if (host === "api.github.com") {
    const headers = {
      ...json,
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": requestHeaders["Access-Control-Request-Headers"] ?? "*",
    };
    if (method === "OPTIONS") return { status: 204, headers, body: "" };
    return { status: 200, headers, body: JSON.stringify({ installations: [] }) };
  }
  if (pathname === "/auth/refresh") {
    const token = {
      accessToken: "fake-token",
      expiresAt: Date.now() + 3_600_000,
      login: "check-user",
    };
    return { status: 200, headers: json, body: JSON.stringify(token) };
  }
  return null;
};

/**
 * Finds a free port.
 * @returns {Promise<number>} The port.
 */
const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

/**
 * Tells whether the app answers at an address.
 * @param {string} origin - The address.
 * @returns {Promise<boolean>} Whether a request got any answer.
 */
const answers = async (origin) => {
  try {
    await fetch(origin, { signal: AbortSignal.timeout(2_000) });
    return true;
  } catch {
    return false;
  }
};

/**
 * Waits until the app does or does not answer.
 * @param {string} origin - The address.
 * @param {boolean} up - Whether to wait for it to answer or to stop answering.
 * @returns {Promise<void>} Resolves when it does.
 */
const waitUntil = async (origin, up) => {
  const end = Date.now() + TIMEOUT * 3;
  while ((await answers(origin)) !== up) {
    if (Date.now() > end) throw new Error(`The app did not ${up ? "start" : "stop"} in time.`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
};

/**
 * Starts the built app on a port.
 * @param {number} port - The port.
 * @returns {import("node:child_process").ChildProcess} The server process.
 */
const startServer = (port) =>
  spawn(
    process.execPath,
    [path.join("node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port)],
    {
      env: { ...process.env, ...SERVER_ENV, APP_ORIGIN: `http://localhost:${port}` },
      stdio: "ignore",
    },
  );

/**
 * Answers the app's token refresh and GitHub's API from here, so the page believes it is signed in.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<void>} Resolves when the answers are in place.
 */
const fakeSignIn = async (browser, sessionId) => {
  const patterns = [{ urlPattern: "*/auth/refresh*" }, { urlPattern: "https://api.github.com/*" }];
  await browser.send("Fetch.enable", { patterns }, sessionId);
  browser.listen((message) => {
    if (message.method !== "Fetch.requestPaused" || message.sessionId !== sessionId) return;
    const { requestId, request } = message.params;
    const reply = fakeReply(request.url, request.method, request.headers);
    const command = reply
      ? [
          "Fetch.fulfillRequest",
          {
            requestId,
            responseCode: reply.status,
            responseHeaders: Object.entries(reply.headers).map(([name, value]) => ({
              name,
              value,
            })),
            body: Buffer.from(reply.body).toString("base64"),
          },
        ]
      : ["Fetch.continueRequest", { requestId }];
    browser.send(command[0], command[1], sessionId).catch(() => {});
  });
};

/**
 * Runs an expression in the page and returns its value.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {string} expression - The expression, which may be a promise.
 * @returns {Promise<unknown>} Its value.
 */
const evaluate = async (browser, sessionId, expression) => {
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

/**
 * Reads the body of a response the browser received.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {string | null} requestId - The request, or `null` when there was none.
 * @returns {Promise<string>} The body, empty when it is not there.
 */
const bodyOf = async (browser, sessionId, requestId) => {
  if (!requestId) return "";
  try {
    const { body, base64Encoded } = await browser.send(
      "Network.getResponseBody",
      { requestId },
      sessionId,
    );
    return base64Encoded ? Buffer.from(body, "base64").toString() : body;
  } catch {
    return "";
  }
};

/**
 * Opens an address and reports what came of it.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @param {string} url - The address.
 * @returns {Promise<Observation>} What the browser saw.
 */
const visit = async (browser, sessionId, url) => {
  let document = null;
  const stop = browser.listen((message) => {
    if (message.method === "Network.responseReceived" && message.sessionId === sessionId) {
      if (message.params.type === "Document") document = message.params.requestId;
    }
  });
  const loaded = browser.waitFor("Page.loadEventFired", sessionId);
  const { errorText } = await browser.send("Page.navigate", { url }, sessionId);
  if (errorText) {
    loaded.catch(() => {});
  } else {
    await loaded;
  }
  stop();
  const seen = await evaluate(
    browser,
    sessionId,
    `new Promise((resolve) => {
      const end = Date.now() + ${SETTLE};
      const read = () => {
        const text = document.body ? document.body.innerText.trim() : "";
        if (text || Date.now() > end) resolve({ url: location.href, title: document.title, text });
        else setTimeout(read, 100);
      };
      read();
    })`,
  );
  return { errorText, ...seen, html: await bodyOf(browser, sessionId, document) };
};

/**
 * Waits until the service worker controls the page and has kept the pages it warms at install.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<void>} Resolves when the worker is ready, and fails when it never is.
 */
const waitForWorker = (browser, sessionId) =>
  evaluate(
    browser,
    sessionId,
    `(async () => {
      const giveUp = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("The service worker never took control of the page.")), ${TIMEOUT}));
      const ready = (async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
          await new Promise((resolve) =>
            navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
        }
        for (;;) {
          const kept = (await (await caches.open("pages")).keys()).map((r) => new URL(r.url).pathname);
          if (kept.includes("/") && kept.includes("/settings")) return true;
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      })();
      return Promise.race([ready, giveUp]);
    })()`,
  );

/**
 * Removes the service worker and everything it cached, as if the app never had one.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<void>} Resolves when it is gone.
 */
const removeWorker = (browser, sessionId) =>
  evaluate(
    browser,
    sessionId,
    `(async () => {
      for (const registration of await navigator.serviceWorker.getRegistrations()) await registration.unregister();
      for (const name of await caches.keys()) await caches.delete(name);
      return true;
    })()`,
  );

/**
 * Stops a server and waits until its address stops answering.
 * @param {import("node:child_process").ChildProcess} server - The server process.
 * @param {string} origin - Its address.
 * @returns {Promise<void>} Resolves when nothing answers.
 */
const stopServer = async (server, origin) => {
  server.kill();
  await once(server, "exit");
  await waitUntil(origin, false);
};

/**
 * Runs the check and collects what failed.
 * @param {import("./lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {import("node:child_process").ChildProcess} server - The server process.
 * @param {string} origin - The app's address.
 * @returns {Promise<string[]>} What went wrong, empty when everything passed.
 */
const check = async (browser, server, origin) => {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  await browser.send("Page.enable", {}, sessionId);
  await browser.send("Network.enable", {}, sessionId);
  await fakeSignIn(browser, sessionId);
  const problems = [];
  /**
   * Opens an address and records a problem unless it is the kind of page expected.
   * @param {string} route - The path to open.
   * @param {string} expected - The kind of page that should appear.
   * @param {string} why - What the page showing proves.
   * @returns {Promise<void>} Resolves when it has been checked.
   */
  const expectPage = async (route, expected, why) => {
    const seen = await visit(browser, sessionId, `${origin}${route}`);
    const kind = classifyLoad(seen, origin);
    console.log(`${kind === expected ? "ok  " : "FAIL"} ${route}: ${kind}. ${why}`);
    if (kind !== expected) {
      const shown = JSON.stringify(seen.text.slice(0, 80));
      problems.push(`${route} showed ${kind}, not ${expected} (${shown}). ${why}`);
      console.error(`     at ${seen.url}, title ${JSON.stringify(seen.title)}, text ${shown}`);
    }
  };

  await visit(browser, sessionId, `${origin}/`);
  await waitForWorker(browser, sessionId);
  await stopServer(server, origin);
  await expectPage("/", "app", "A page that was opened opens with no network.");
  await expectPage("/settings", "app", "A page the worker kept at install opens too.");
  await expectPage(
    "/never-opened",
    "offline-page",
    "A page that was never opened shows the offline page.",
  );
  await removeWorker(browser, sessionId);
  await expectPage(
    "/",
    "browser-error",
    "Without the worker the page cannot load, so this check can fail.",
  );
  return problems;
};

/**
 * Runs the whole check: starts the app and Chrome, runs it and cleans up.
 * @returns {Promise<number>} The exit code.
 */
export const runOfflineCheck = async () => {
  if (!existsSync(path.join(".next", "BUILD_ID"))) {
    throw new Error("Build the app first with `bun run build`.");
  }
  const port = await freePort();
  const origin = `http://localhost:${port}`;
  const server = startServer(port);
  const profile = mkdtempSync(path.join(os.tmpdir(), "mokaye-offline-"));
  let chrome;
  try {
    await waitUntil(origin, true);
    chrome = await launchChrome(findChrome(), profile);
    const browser = await connect(chrome.endpoint);
    const problems = await check(browser, server, origin);
    browser.close();
    if (problems.length > 0) {
      console.error(`\n${problems.length} check(s) failed.`);
      return EXIT_FAILED;
    }
    console.log("\nThe app opens offline, and the check fails without the worker.");
    return EXIT_OK;
  } finally {
    chrome?.child.kill();
    server.kill();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await runOfflineCheck().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    return EXIT_FAILED;
  });
}
