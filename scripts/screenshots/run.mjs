/**
 * @file Makes screenshots of the app's screens from made-up content, for a pull request. It renders
 * the app's own components with the content in `fixtures.ts`, opens the pages in headless Chrome in
 * Paper and Studio, each in light and dark, and saves each one as a PNG in a folder outside the repository. Nothing in the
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

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { connect, findChrome, launchChrome } from "../lib/chrome.mjs";
import { openShot, preparePages, removePages, SHOTS, VARIANTS } from "./pages.mjs";

/** The picture is taken at this scale, so it stays sharp on a high density screen. */
const SCALE = 2;

/**
 * Reads the command line: the views to make, and where to save them.
 * @param {string[]} args - The arguments after the script's name.
 * @returns {{ shots: import("./pages.mjs").Shot[], out: string }} The views, and the folder to save them in.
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
 * Takes one picture of one view in one theme and mode and saves it in the output folder.
 * @param {import("../lib/chrome.mjs").Connection} browser - The connection to Chrome.
 * @param {import("./pages.mjs").Shot} shot - The view.
 * @param {{ theme: string, mode: string }} variant - The theme and the mode.
 * @param {string} out - The folder to save in.
 * @returns {Promise<void>} Resolves when the picture is saved.
 */
const photograph = async (browser, shot, variant, out) => {
  const { targetId, sessionId } = await openShot(browser, shot, variant, SCALE);
  const { data } = await browser.send("Page.captureScreenshot", { format: "png" }, sessionId);
  writeFileSync(
    path.join(out, `${shot.name}-${variant.theme}-${variant.mode}.png`),
    Buffer.from(data, "base64"),
  );
  await browser.send("Target.closeTarget", { targetId });
};

const { shots, out } = readArguments(process.argv.slice(2));

mkdirSync(out, { recursive: true });
preparePages(shots);

const profile = mkdtempSync(path.join(os.tmpdir(), "mokaye-shots-"));
const { child, endpoint } = await launchChrome(findChrome(), profile);
try {
  const browser = await connect(endpoint);
  for (const shot of shots) {
    for (const variant of VARIANTS) {
      await photograph(browser, shot, variant, out);
    }
  }
  browser.close();
} finally {
  child.kill();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  removePages();
}
console.log(`Wrote ${shots.length * VARIANTS.length} images to ${out}.`);
