/**
 * @file The pages screen, which draws the list, an open page and the Trash. One component does all three, so moving
 * between them only changes the address and waits for nothing.
 */

"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";

import { PageList } from "@/features/pages/page-list";
import { loadPageScreen } from "@/features/pages/load-page-screen";
import { TRASH_ADDRESS } from "@/lib/pages/address";

const PageScreen = dynamic(loadPageScreen, { ssr: false });
const TrashScreen = dynamic(
  () => import("@/features/pages/trash-screen").then((module) => module.TrashScreen),
  { ssr: false },
);

/**
 * Renders what the address asks for.
 * @returns The list, the page whose id the address holds, or the Trash.
 */
export const PagesScreen = () => {
  const id = useSearchParams().get("id");
  if (usePathname() === TRASH_ADDRESS) return <TrashScreen />;
  return id ? <PageScreen key={id} id={id} /> : <PageList />;
};
