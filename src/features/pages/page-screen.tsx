/**
 * @file The screen of the page an address asks for, once it is found, or a message when this device does not have it.
 */

"use client";

import { MissingPage } from "@/features/pages/missing-page";
import { OpenPage } from "@/features/pages/open-page";
import { useFoundPage } from "@/features/pages/use-found-page";

/**
 * Renders the page with an id.
 * @param props - The component props.
 * @param props.id - The page's id. Another id needs another `key`.
 * @returns The screen, empty for the moment it takes to look the page up.
 */
export const PageScreen = ({ id }: { id: string }) => {
  const page = useFoundPage(id);
  if (page === undefined) return null;
  if (page) return <OpenPage page={page} />;
  return <MissingPage />;
};
