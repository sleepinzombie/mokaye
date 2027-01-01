/**
 * @file Makes a browser page believe it is signed in and that this device already holds a
 * repository, without reaching GitHub or needing a secret. The scripts that test the built app in a
 * browser use it: the offline check, the performance run and the accessibility run.
 *
 * Sign-in is faked in the browser, not in the app: the token refresh and GitHub's API are answered from
 * here. The followed repository is written straight into the browser's storage, in the shape the app's
 * local store (`src/lib/store/db.ts`, schema version 2) keeps it, so the app opens on its first screen
 * instead of the repository setup. If that shape changes, the page stops reaching the editor and the
 * scripts that need it say so.
 */

import { evaluate } from "./chrome.mjs";

/** The IndexedDB database the app keeps its copy in, and the version Dexie gives schema version 2. */
const DATABASE = { name: "mokaye", version: 20 };

/** The made-up repository the device follows. */
const FOLLOWED = [
  { key: "repo", value: { owner: "example-user", name: "notes" } },
  { key: "branch", value: "main" },
  { key: "formatVersion", value: 1 },
  { key: "headOid", value: "3f9c2ab41d0e7c5a8b6e2f1d9a4c7b0e5d3a1f28" },
];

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
 * Answers the app's token refresh and GitHub's API from here, so the page believes it is signed in.
 * @param {import("./chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page.
 * @returns {Promise<void>} Resolves when the answers are in place.
 */
export const fakeSignIn = async (browser, sessionId) => {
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
 * Writes a followed repository whose first download has finished into the page's storage, with the files
 * given, so the app opens on its first screen. The page must already
 * be on the app's origin; a document that runs none of the app's code, such as the web app manifest,
 * keeps the visit from registering the service worker or warming any cache.
 * @param {import("./chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {string} sessionId - The page, on the app's origin.
 * @param {{ path: string, text: string }[]} [files] - The files the repository holds.
 * @returns {Promise<void>} Resolves when the storage is written.
 */
export const seedDevice = async (browser, sessionId, files = []) => {
  const rows = files.map(({ path, text }) => ({
    path,
    content: text,
    base: text,
    dirty: false,
    blobId: "0",
    sent: [],
  }));
  await evaluate(
    browser,
    sessionId,
    `new Promise((resolve, reject) => {
      const request = indexedDB.open(${JSON.stringify(DATABASE.name)}, ${DATABASE.version});
      request.onupgradeneeded = () => {
        request.result.createObjectStore("files", { keyPath: "path" });
        request.result.createObjectStore("meta", { keyPath: "key" });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(["meta", "files"], "readwrite");
        for (const row of ${JSON.stringify(FOLLOWED)}) transaction.objectStore("meta").put(row);
        for (const row of ${JSON.stringify(rows)}) transaction.objectStore("files").put(row);
        transaction.oncomplete = () => { db.close(); resolve(true); };
        transaction.onerror = () => reject(transaction.error);
      };
    })`,
  );
};
