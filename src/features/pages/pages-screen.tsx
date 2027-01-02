/**
 * @file The pages screen, which draws the list, an open page, today's journal, the Inbox and the Trash. One component does them
 * all, so moving between them only changes the address and waits for nothing.
 */

"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";

import { PageList } from "@/features/pages/page-list";
import { loadPageScreen } from "@/features/pages/load-page-screen";
import { INBOX_ADDRESS, LIST_ADDRESS, TRASH_ADDRESS } from "@/lib/pages/address";

const PageScreen = dynamic(loadPageScreen, { ssr: false });
const DayScreen = dynamic(
  () => import("@/features/pages/day-screen").then((module) => module.DayScreen),
  { ssr: false },
);
const InboxScreen = dynamic(
  () => import("@/features/pages/inbox-screen").then((module) => module.InboxScreen),
  { ssr: false },
);
const TrashScreen = dynamic(
  () => import("@/features/pages/trash-screen").then((module) => module.TrashScreen),
  { ssr: false },
);

/**
 * Renders what the address asks for.
 * @returns The list, the page whose id the address holds, today's journal, the Inbox or the Trash.
 */
export const PagesScreen = () => {
  const id = useSearchParams().get("id");
  const pathname = usePathname();
  if (pathname === TRASH_ADDRESS) return <TrashScreen />;
  if (pathname === INBOX_ADDRESS) return <InboxScreen />;
  if (id) return <PageScreen key={id} id={id} />;
  return pathname === LIST_ADDRESS ? <PageList /> : <DayScreen />;
};
