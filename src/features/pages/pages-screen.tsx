/**
 * @file The pages screen, which draws the list, an open page, today's journal and the Trash. One component does them
 * all, so moving between them only changes the address and waits for nothing.
 */

"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";

import { PageList } from "@/features/pages/page-list";
import { loadPageScreen } from "@/features/pages/load-page-screen";
import { TODAY_ADDRESS, TRASH_ADDRESS } from "@/lib/pages/address";

const PageScreen = dynamic(loadPageScreen, { ssr: false });
const DayScreen = dynamic(
  () => import("@/features/pages/day-screen").then((module) => module.DayScreen),
  { ssr: false },
);
const TrashScreen = dynamic(
  () => import("@/features/pages/trash-screen").then((module) => module.TrashScreen),
  { ssr: false },
);

/**
 * Renders what the address asks for.
 * @returns The list, the page whose id the address holds, today's journal or the Trash.
 */
export const PagesScreen = () => {
  const id = useSearchParams().get("id");
  const pathname = usePathname();
  if (pathname === TODAY_ADDRESS) return <DayScreen />;
  if (pathname === TRASH_ADDRESS) return <TrashScreen />;
  return id ? <PageScreen key={id} id={id} /> : <PageList />;
};
