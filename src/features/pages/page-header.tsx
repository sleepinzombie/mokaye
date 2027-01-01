/**
 * @file What sits above an open page's text: its title, why the title cannot be changed, and any place where two
 * devices changed the same words.
 */

"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { TitleField } from "@/components/ui/title-field/title-field";

/**
 * Renders the header.
 * @param props - The component props.
 * @param props.title - The page's title.
 * @param props.icon - The page's icon, if it has one.
 * @param props.onIcon - Called when the icon is pressed, to change it.
 * @param props.readable - Whether the title can be changed.
 * @param props.isNew - Whether the page was just made, so the cursor starts in the title.
 * @param props.onRename - Called with the title after every edit.
 * @param props.onEnter - Called when Enter is pressed in the title.
 * @param props.children - What follows the title.
 * @returns The header.
 */
export const PageHeader = ({
  title,
  icon,
  onIcon,
  readable,
  isNew,
  onRename,
  onEnter,
  children,
}: {
  title: string;
  icon: string | null;
  onIcon: () => void;
  readable: boolean;
  isNew: boolean;
  onRename: (title: string) => void;
  onEnter: () => void;
  children?: ReactNode;
}) => (
  <>
    {icon && (
      <div className="-ml-1.5 flex">
        <Button
          variant="ghost"
          size="square"
          aria-label={`Change icon ${icon}`}
          aria-haspopup="dialog"
          disabled={!readable}
          onClick={onIcon}
        >
          <span aria-hidden className="text-[36px] leading-none">
            {icon}
          </span>
        </Button>
      </div>
    )}
    <TitleField
      value={title}
      placeholder="Untitled"
      startHere={isNew}
      readOnly={!readable}
      onChange={onRename}
      onEnter={onEnter}
    />
    {!readable && (
      <Notice>
        The details at the top of this file have a mistake, so the title cannot be changed here.
        Open Source to fix them.
      </Notice>
    )}
    {children}
  </>
);
