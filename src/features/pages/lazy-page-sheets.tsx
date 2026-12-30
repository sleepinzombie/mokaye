/**
 * @file The page's sheets, loaded when they are first shown. The service worker keeps every file of the build, so they
 * open offline too.
 */

"use client";

import dynamic from "next/dynamic";

export const LazyPageActionsSheet = dynamic(
  () => import("@/features/pages/page-actions-sheet").then((module) => module.PageActionsSheet),
  { ssr: false },
);

export const LazyParentPrompt = dynamic(
  () => import("@/features/pages/parent-prompt").then((module) => module.ParentPrompt),
  { ssr: false },
);
