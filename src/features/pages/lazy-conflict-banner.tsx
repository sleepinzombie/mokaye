/**
 * @file Loads the conflict banner when a page first needs it. The service worker keeps every file of the build, so
 * it opens offline too.
 */

"use client";

import dynamic from "next/dynamic";

export const LazyConflictBanner = dynamic(
  () => import("@/features/pages/conflict-banner").then((module) => module.ConflictBanner),
  { ssr: false },
);
