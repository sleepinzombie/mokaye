/**
 * @file The pages screen, which draws both the list and an open page. One component does both, so moving between them only
 * changes the address and waits for nothing.
 */

"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

import { PageList } from "@/features/pages/page-list";
import { loadPageScreen } from "@/features/pages/load-page-screen";

const PageScreen = dynamic(loadPageScreen, { ssr: false });

/**
 * Renders what the address asks for.
 * @returns The list, or the page whose id the address holds.
 */
export const PagesScreen = () => {
  const id = useSearchParams().get("id");
  return id ? <PageScreen key={id} id={id} /> : <PageList />;
};
