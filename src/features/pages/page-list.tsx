/**
 * @file The list of pages, connected to the pages on this device.
 */

"use client";

import { useEffect } from "react";

import { startDraft } from "@/features/pages/draft";
import { useJustTrashed } from "@/features/pages/just-trashed";
import { useFolded } from "@/hooks/use-folded";
import { LazyTrashToast } from "@/features/pages/lazy-page-sheets";
import { loadPageScreen } from "@/features/pages/load-page-screen";
import { PagesView } from "@/features/pages/pages-view";
import { usePages } from "@/features/pages/use-pages";
import { usePublish } from "@/features/pages/use-publish";
import { goTo, pageAddress } from "@/lib/pages/address";

/**
 * Renders the list with the pages on this device.
 * @returns The screen, without rows until they are read.
 */
export const PageList = () => {
  const pages = usePages();
  const { folded, toggle } = useFolded();
  const { busy, problem, publish } = usePublish();
  const trashed = useJustTrashed();
  /**
   * Publishes everything that waits.
   */
  const onPublishAll = (): void => void publish();
  useEffect(() => {
    // Offline the code comes from the service worker; without it, opening a page tries again.
    loadPageScreen().catch(() => {});
  }, []);
  if (pages === null) return null;
  return (
    <PagesView
      pages={pages.items}
      favourites={pages.favourites}
      trashed={pages.trashed}
      toast={trashed && <LazyTrashToast trashed={trashed} />}
      folded={folded}
      onToggle={toggle}
      publish={{ count: pages.waiting, busy, onPublishAll }}
      problem={problem}
      onNew={() => goTo(pageAddress(startDraft()))}
      onOpen={(id) => goTo(pageAddress(id))}
    />
  );
};
