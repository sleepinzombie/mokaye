/**
 * @file The hook for publishing the open page: whether it has changes GitHub does not have, and how to send them.
 */

"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import { usePublish } from "@/features/pages/use-publish";
import { locateFile } from "@/lib/pages/find-page";
import { flushSession, type PageSession } from "@/lib/pages/page-session";
import { getDatabase } from "@/lib/store/db";

/**
 * Follows the stored page and publishes it.
 * @param session - The open page.
 * @param path - The path the page was opened by.
 * @returns What the top bar says about the page, and what its Publish button needs.
 */
export const usePagePublish = (session: PageSession, path: string) => {
  const [state, setState] = useState<"new" | "waiting" | "published">("new");
  const { busy, problem, publish } = usePublish();
  // The pages above this one that would have to go with it, while the owner is asked.
  const [parents, setParents] = useState<string[] | null>(null);

  useEffect(() => {
    /**
     * Takes the stored page as it is now.
     * @param file - The row, when the page is stored.
     */
    const next = (file: { dirty: boolean } | undefined): void => {
      setState(!file ? "new" : file.dirty ? "waiting" : "published");
    };
    const stored = liveQuery(() => locateFile(getDatabase(), path)).subscribe({ next });
    return () => stored.unsubscribe();
  }, [path]);

  /**
   * Stores what is on screen, then publishes this page, asking first when the page above it was never published.
   */
  const onPublish = async (): Promise<void> => {
    await flushSession(session);
    const { unpublishedParents } = await import("@/lib/pages/arrange");
    const above = await unpublishedParents(getDatabase(), session.path);
    if (above.length > 0) setParents(above);
    else await publish([session.path]);
  };

  /**
   * Publishes once the owner has chosen what goes with the page.
   * @param above - The pages above it to publish too.
   */
  const send = (above: readonly string[]): void => {
    setParents(null);
    void publish([session.path, ...above]);
  };

  /**
   * Publishes nothing.
   */
  const dismiss = (): void => setParents(null);

  /**
   * Starts publishing from the button.
   */
  const press = (): void => void onPublish();

  return {
    status: { new: "", waiting: "Not published", published: "Published" }[state],
    publish: state === "waiting" || busy ? { busy, onPublish: press } : undefined,
    problem,
    ask: parents && { parents, onSend: send, onClose: dismiss },
  };
};
