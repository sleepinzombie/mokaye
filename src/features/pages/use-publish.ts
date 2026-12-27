/**
 * @file The hook behind the Publish buttons: it starts a publish, says when one is under way and keeps why the
 * last one did not happen. The code that sends is loaded when it is first needed.
 */

"use client";

import { useState } from "react";

import { publishProblem } from "@/lib/sync/problem";
import { getDatabase } from "@/lib/store/db";

/**
 * Loads the code and publishes.
 * @param paths - The files to publish; everything that waits when left out.
 * @returns What to tell the person, or an empty string when it was published.
 */
const run = async (paths?: string[]): Promise<string> => {
  try {
    const [{ publish }, { browserGitHubClient }] = await Promise.all([
      import("@/lib/sync/publish"),
      import("@/lib/github/browser-client"),
    ]);
    const result = await publish(browserGitHubClient(), getDatabase(), paths);
    return result.ok ? "" : publishProblem(result.reason);
  } catch {
    // The code itself could not be fetched.
    return publishProblem("offline");
  }
};

/**
 * Tracks publishing from one screen.
 * @returns Whether it is under way, what went wrong last, and how to start it.
 */
export const usePublish = () => {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  /**
   * Publishes.
   * @param paths - The files to publish; everything that waits when left out.
   */
  const publish = async (paths?: string[]): Promise<void> => {
    setBusy(true);
    setProblem("");
    setProblem(await run(paths));
    setBusy(false);
  };

  return { busy, problem, publish };
};
