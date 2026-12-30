/**
 * @file The sidebar's tree, loaded apart from the shell and only on a screen wide enough to have a sidebar, so a
 * phone never downloads it.
 */

"use client";

import dynamic from "next/dynamic";

import { useWide } from "@/hooks/use-wide";

const SidebarTree = dynamic(
  () => import("@/components/shell/sidebar-tree").then((module) => module.SidebarTree),
  { ssr: false },
);

/**
 * Renders the tree where there is a sidebar.
 * @returns The tree, or nothing.
 */
export const LazySidebarTree = () => (useWide() ? <SidebarTree /> : null);
