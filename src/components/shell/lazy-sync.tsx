/**
 * @file The parts of sync's screens that are only downloaded when they are first shown. The service worker
 * keeps every file of the build, so they open offline too.
 */

"use client";

import dynamic from "next/dynamic";

export const LazySyncSheet = dynamic(
  () => import("@/components/shell/sync-sheet").then((module) => module.SyncSheet),
  { ssr: false },
);

export const LazyStaleNotice = dynamic(
  () => import("@/components/shell/stale-notice").then((module) => module.StaleNotice),
  { ssr: false },
);
