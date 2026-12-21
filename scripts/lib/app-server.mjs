/**
 * @file Starts and stops the built app for the scripts that test it in a browser. The server gets
 * made-up settings, so it starts without any secret and nothing it is given is real.
 */

import { spawn } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import path from "node:path";

import { TIMEOUT } from "./chrome.mjs";

/** Made-up settings, so the server starts and nothing here is a secret. */
export const SERVER_ENV = {
  NEXT_TELEMETRY_DISABLED: "1",
  GITHUB_APP_CLIENT_ID: "check-client-id",
  GITHUB_APP_CLIENT_SECRET: "check-client-secret",
  SESSION_SECRET: "check-session-secret-with-at-least-32-characters",
  OWNER_GITHUB_LOGIN: "check-owner",
};

/**
 * Finds a free port.
 * @returns {Promise<number>} The port.
 */
export const freePort = () =>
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
export const waitUntil = async (origin, up) => {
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
export const startServer = (port) =>
  spawn(
    process.execPath,
    [path.join("node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port)],
    {
      env: { ...process.env, ...SERVER_ENV, APP_ORIGIN: `http://localhost:${port}` },
      stdio: "ignore",
    },
  );

/**
 * Stops a server and waits until its address stops answering.
 * @param {import("node:child_process").ChildProcess} server - The server process.
 * @param {string} origin - Its address.
 * @returns {Promise<void>} Resolves when nothing answers.
 */
export const stopServer = async (server, origin) => {
  server.kill();
  await once(server, "exit");
  await waitUntil(origin, false);
};
