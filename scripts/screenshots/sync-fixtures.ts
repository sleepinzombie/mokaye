/**
 * @file Made-up sync states for the pictures of the pill and its panel.
 */

import type { SyncStatus } from "@/lib/sync/status";

/** Two pages wait, and all is well. */
const WAITING: SyncStatus = {
  waiting: [
    { path: "a", name: "Weekend in the hills", href: "/page?id=a1b2c3d4e5" },
    { path: "b", name: "Reading list", href: "/page?id=b1b2c3d4e5" },
  ],
  busy: false,
  online: true,
  problem: null,
  left: [],
  publishedAt: "Yesterday",
  checkedAt: "14:05",
  device: "iPhone",
};

/** Every state the pill and the panel have to show, by the name of its view. */
export const SYNC_STATES: Record<string, SyncStatus> = {
  "sync-waiting": WAITING,
  "sync-done": { ...WAITING, waiting: [], publishedAt: "14:02" },
  "sync-publishing": { ...WAITING, busy: true },
  "sync-offline": { ...WAITING, online: false },
  "sync-busy": { ...WAITING, problem: "busy" },
  "sync-signed-out": { ...WAITING, problem: "signed-out" },
  "sync-protected": { ...WAITING, problem: "protected" },
  "sync-forbidden": { ...WAITING, problem: "forbidden" },
  "sync-missing": { ...WAITING, problem: "missing" },
  "sync-newer": { ...WAITING, problem: "newer" },
  "sync-unreadable": { ...WAITING, left: ["Recipes to try this winter"] },
};
