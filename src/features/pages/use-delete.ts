/**
 * @file The hook for deleting a page in the Trash for good: the question about it, and what happens on the answer. The
 * code that deletes is loaded when it is first asked for.
 */

"use client";

import { useState } from "react";

import { noteTrashed } from "@/features/pages/just-trashed";
import { readDeletion, type Deletion } from "@/lib/pages/deletion";
import { getDatabase } from "@/lib/store/db";
import { publishProblem, type PublishFailure } from "@/lib/sync/problem";

const CHANGED =
  "Another device changed this page, so it was not deleted. Look at it before you delete it.";

/**
 * Loads the code and deletes.
 * @param id - The page's id.
 * @returns What to tell the person, or an empty string when it was deleted.
 */
const run = async (id: string): Promise<string> => {
  let reason: PublishFailure | "changed" = "offline";
  try {
    const [{ deleteNow }, { browserGitHubClient }] = await Promise.all([
      import("@/lib/sync/delete-now"),
      import("@/lib/github/browser-client"),
    ]);
    const result = await deleteNow(browserGitHubClient(), getDatabase(), id);
    if (result.ok) return "";
    reason = result.reason;
  } catch {
    // The code itself could not be fetched.
  }
  return reason === "changed" ? CHANGED : publishProblem(reason);
};

/**
 * Asks about a page and deletes it.
 * @returns How to ask about a page, and the question while one is asked.
 */
export const useDelete = () => {
  const [asked, setAsked] = useState<(Deletion & { id: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  /**
   * Reads what deleting a page would take, and asks about it.
   * @param id - The page's id.
   */
  const ask = async (id: string): Promise<void> => {
    const deletion = await readDeletion(getDatabase(), id);
    setAsked(deletion && { ...deletion, id });
  };

  /**
   * Starts asking from a button.
   * @param id - The page's id.
   */
  const onAsk = (id: string): void => {
    setProblem("");
    void ask(id);
  };

  /**
   * Keeps the page.
   */
  const onClose = (): void => setAsked(null);

  /**
   * Deletes the page asked about, or says why it could not be.
   */
  const confirm = async (): Promise<void> => {
    setBusy(true);
    setProblem("");
    const failed = await run(asked!.id);
    setBusy(false);
    if (failed) {
      setProblem(failed);
      // What it would take may have changed.
      await ask(asked!.id);
    } else {
      noteTrashed(null);
      onClose();
    }
  };

  /**
   * Starts deleting from the button.
   */
  const onDelete = (): void => void confirm();

  return { onAsk, question: asked && { ...asked, busy, problem, onDelete, onClose } };
};
