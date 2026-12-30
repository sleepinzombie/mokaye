/**
 * @file The hook for the folded branches of the tree, shared by the sidebar and the list.
 */

"use client";

import { useSyncExternalStore } from "react";

import { foldedPages, onFolded, toggleFolded } from "@/lib/pages/folded";

const NONE: ReadonlySet<string> = new Set();

/**
 * Stands for the answer where there is no browser to ask.
 * @returns No folded pages.
 */
const assumeNone = (): ReadonlySet<string> => NONE;

/**
 * Follows the folded branches.
 * @returns The folded ids and how to fold or unfold one.
 */
export const useFolded = () => ({
  folded: useSyncExternalStore(onFolded, foldedPages, assumeNone),
  toggle: toggleFolded,
});
