/**
 * @file The page's menu, loaded when it is first shown. The service worker keeps every file of the build, so it
 * opens offline too.
 */

"use client";

import dynamic from "next/dynamic";

export const LazyPageActionsSheet = dynamic(
  () => import("@/features/pages/page-actions-sheet").then((module) => module.PageActionsSheet),
  { ssr: false },
);
