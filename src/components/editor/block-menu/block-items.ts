/**
 * @file What the block menu shows for each block Crepe offers: an icon, a one-line description and the
 * Markdown shortcut, and which section it sits in. Crepe supplies the blocks, their order within a group
 * and what happens when one is chosen; this file only decides how each is presented, and groups them in
 * the sections the menu uses, so Quote and Divider sit with the other advanced blocks.
 */

import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Plus,
  Quote,
  SquareCode,
  Table,
  Type,
  type LucideIcon,
} from "lucide-react";

import type { SlashMenuState } from "@milkdown/crepe/feature/block-edit";

/** One block as Crepe describes it: its key, its name and what to run when it is chosen. */
export type SlashItem = SlashMenuState["groups"][number]["items"][number];

/** The sections of the menu, in the order they are shown. */
export const SECTIONS = [
  { key: "text", label: "Text" },
  { key: "lists", label: "Lists" },
  { key: "advanced", label: "Advanced" },
] as const;

/** The key of a section. */
export type SectionKey = (typeof SECTIONS)[number]["key"];

type Presentation = {
  section: SectionKey;
  icon: LucideIcon;
  description: string;
  shortcut: string;
};

/** How each block Crepe offers is shown, by its key. */
const PRESENTATION: Record<string, Presentation> = {
  text: { section: "text", icon: Type, description: "Plain paragraph", shortcut: "" },
  h1: { section: "text", icon: Heading1, description: "Big section heading", shortcut: "#" },
  h2: { section: "text", icon: Heading2, description: "Medium section heading", shortcut: "##" },
  h3: { section: "text", icon: Heading3, description: "Small section heading", shortcut: "###" },
  "bullet-list": {
    section: "lists",
    icon: List,
    description: "A simple list of points",
    shortcut: "-",
  },
  "ordered-list": {
    section: "lists",
    icon: ListOrdered,
    description: "Steps in order",
    shortcut: "1.",
  },
  "task-list": {
    section: "lists",
    icon: ListChecks,
    description: "Things to tick off",
    shortcut: "[ ]",
  },
  code: {
    section: "advanced",
    icon: SquareCode,
    description: "Code with colours",
    shortcut: "```",
  },
  table: { section: "advanced", icon: Table, description: "Rows and columns", shortcut: "" },
  quote: { section: "advanced", icon: Quote, description: "Set a passage apart", shortcut: ">" },
  divider: {
    section: "advanced",
    icon: Minus,
    description: "A line between sections",
    shortcut: "---",
  },
};

/** What a block Crepe adds in a later version is shown as, until it is given a place above. */
const FALLBACK: Presentation = {
  section: "advanced",
  icon: Plus,
  description: "",
  shortcut: "",
};

/** One row of the menu. */
export type MenuRow = {
  key: string;
  label: string;
  description: string;
  shortcut: string;
  icon: LucideIcon;
  item: SlashItem;
  /** Its place in the menu from the top, which is what the arrow keys move through. */
  position: number;
};

/** A titled run of rows. */
export type MenuSection = { key: SectionKey; label: string; rows: MenuRow[] };

/**
 * Arranges the blocks Crepe offers into the menu's sections. Only the blocks that match what was typed
 * after the slash are offered, so a section with none is left out.
 * @param groups - Crepe's groups of blocks, already narrowed by the typed filter.
 * @returns The sections with their rows numbered from the top.
 * @example
 * arrangeBlocks(state.groups).map((section) => section.label); // ["Text", "Lists"]
 */
export const arrangeBlocks = (groups: SlashMenuState["groups"]): MenuSection[] => {
  const items = groups.flatMap((group) => group.items);
  let position = 0;
  return SECTIONS.map(({ key, label }) => ({
    key,
    label,
    rows: items
      .filter((item) => (PRESENTATION[item.key] ?? FALLBACK).section === key)
      .map((item) => ({
        ...(PRESENTATION[item.key] ?? FALLBACK),
        key: item.key,
        label: item.label,
        item,
        position: position++,
      })),
  })).filter((section) => section.rows.length > 0);
};
