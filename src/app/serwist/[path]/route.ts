/**
 * @file Builds the service worker from `src/app/sw.ts` and serves it at `/serwist/sw.js`, with a list of
 * the build's files to precache. It is generated when the app is built, so each deployment has its own
 * worker. Only scripts, styles and fonts are precached: the build's other files are not needed to open
 * the app, and the font formats a browser never asks for are left out.
 */

import { createSerwistRoute } from "@serwist/turbopack";

import { OFFLINE_PAGE } from "@/lib/offline/rules";

// A new build changes this, so the offline page is fetched again with each deployment.
const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute(
  {
    swSrc: "src/app/sw.ts",
    useNativeEsbuild: true,
    globPatterns: [".next/static/**/*.{js,css,woff2}"],
    additionalPrecacheEntries: [{ url: OFFLINE_PAGE, revision }],
  },
);
