/**
 * @file What can be done with a page from its menu: making a page under it, placing it in the tree and looking at
 * its file.
 */

import {
  ArrowDown,
  ArrowUp,
  CodeXml,
  FilePlus2,
  FolderInput,
  PenLine,
  SmilePlus,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button/button";

/** What the menu needs to know and can do. */
export type PageActions = {
  /** Whether the page is stored, so another can be put under it and it can be moved. */
  canAdd: boolean;
  /** Whether there is a sibling before it, and one after it. */
  canUp: boolean;
  canDown: boolean;
  /** Whether the details at the top of the file can be changed, which they cannot while they have a mistake. */
  readable: boolean;
  /** Whether the page is a favourite, or `null` when that cannot be changed. */
  favourite: boolean | null;
  onFavourite: () => void;
  /** Whether the page has an icon. */
  hasIcon: boolean;
  onIcon: () => void;
  onTrash: () => void;
  /** Whether the plain Markdown is on screen. */
  source: boolean;
  onAddSubpage: () => void;
  onMove: () => void;
  onUp: () => void;
  onDown: () => void;
  onToggleSource: () => void;
};

/**
 * Renders the list of actions.
 * @param props - What can be done.
 * @returns The buttons.
 */
export const PageMenu = (props: PageActions) => {
  const items = [
    {
      label: props.favourite ? "Remove from favourites" : "Add to favourites",
      icon: props.favourite ? StarOff : Star,
      press: props.onFavourite,
      off: props.favourite === null,
    },
    {
      label: props.hasIcon ? "Change icon" : "Add icon",
      icon: SmilePlus,
      press: props.onIcon,
      off: !props.readable,
    },
    { label: "Add subpage", icon: FilePlus2, press: props.onAddSubpage, off: !props.canAdd },
    {
      label: "Move to…",
      icon: FolderInput,
      press: props.onMove,
      off: !props.canAdd || !props.readable,
    },
    { label: "Move up", icon: ArrowUp, press: props.onUp, off: !props.canUp || !props.readable },
    {
      label: "Move down",
      icon: ArrowDown,
      press: props.onDown,
      off: !props.canDown || !props.readable,
    },
    {
      label: props.source ? "Show the editor" : "Show source",
      icon: props.source ? PenLine : CodeXml,
      press: props.onToggleSource,
    },
    {
      label: "Move to Trash",
      icon: Trash2,
      press: props.onTrash,
      off: !props.canAdd || !props.readable,
    },
  ];
  return (
    <div className="flex flex-col gap-1">
      {items.map(({ label, icon, press, off }) => (
        <Button
          key={label}
          variant="ghost"
          align="start"
          icon={icon}
          disabled={off}
          onClick={press}
        >
          {label}
        </Button>
      ))}
    </div>
  );
};
