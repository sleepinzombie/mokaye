/**
 * @file Remembers how publishing and looking for changes went, so the app can say so, in any tab and after a
 * restart. A failure to publish is kept apart from a failure to look, because looking successfully says
 * nothing about whether writing is allowed.
 */

import type { MokayeDatabase } from "@/lib/store/db";
import { setMeta } from "@/lib/store/meta";

import type { PublishFailure } from "./problem";

/** The failures that are over once GitHub has been reached again. */
const PASSING: readonly (PublishFailure | null)[] = ["offline", "unclear", "busy", "signed-out"];

/**
 * Records a look for changes.
 * @param db - The database.
 * @param problem - Why it failed, or `null` when it worked.
 */
export const recordCheck = async (
  db: MokayeDatabase,
  problem: PublishFailure | null,
): Promise<void> => {
  await setMeta(db, "checkProblem", problem);
  if (problem !== null) return;
  await setMeta(db, "checkedAt", Date.now());
  const last = (await db.meta.get("publishProblem"))?.value as PublishFailure | null | undefined;
  if (PASSING.includes(last ?? null)) await setMeta(db, "publishProblem", null);
};

/**
 * Records how a publish ended.
 * @param db - The database.
 * @param problem - Why it failed, or `null` when it worked.
 */
export const recordPublish = (db: MokayeDatabase, problem: PublishFailure | null): Promise<void> =>
  setMeta(db, "publishProblem", problem);
