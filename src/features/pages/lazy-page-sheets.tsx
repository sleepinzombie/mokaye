/**
 * @file The page's sheets and Trash notice, and the list's message, loaded when they are first shown. The service worker keeps every file of the build, so they
 * show offline too.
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

export const LazyTrashToast = dynamic(
  () => import("@/features/pages/trash-toast").then((module) => module.TrashToast),
  { ssr: false },
);

export const LazyTrashBanner = dynamic(
  () => import("@/features/pages/trash-banner").then((module) => module.TrashBanner),
  { ssr: false },
);
