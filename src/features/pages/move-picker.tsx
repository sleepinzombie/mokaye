/**
 * @file The list to pick a page's new place from: the top level, or any page it can sit under, found by typing.
 */

"use client";

import { FileText, Library } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button/button";
import { TextField } from "@/components/ui/text-field/text-field";

/** A page that another can be moved under. */
export type MoveTarget = {
  id: string;
  title: string;
  icon: string | null;
  /** How far down the tree it is, from 0 at the top. */
  depth: number;
  /** Whether the page sits under it now. */
  current: boolean;
};

/**
 * Renders the picker.
 * @param props - The component props.
 * @param props.targets - The pages it can sit under, in the order of the tree.
 * @param props.atTop - Whether it is at the top level now.
 * @param props.onPick - Called with a page's id, or an empty string for the top level.
 * @returns The field and the list.
 */
export const MovePicker = ({
  targets,
  atTop,
  onPick,
}: {
  targets: readonly MoveTarget[];
  atTop: boolean;
  onPick: (id: string) => void;
}) => {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLocaleLowerCase();
  const found = targets.filter(({ title }) =>
    (title || "Untitled").toLocaleLowerCase().includes(wanted),
  );
  return (
    <>
      <TextField label="Find a page" value={query} onChange={setQuery} />
      <ul aria-label="Places" className="flex flex-col gap-1">
        {!wanted && (
          <li>
            <Button
              variant="ghost"
              align="start"
              icon={Library}
              disabled={atTop}
              onClick={() => onPick("")}
            >
              Top level{atTop && " (it is here)"}
            </Button>
          </li>
        )}
        {found.map(({ id, title, icon, depth, current }) => (
          // The indent says how deep a page is; a search shows them flat.
          <li key={id} style={{ paddingLeft: wanted ? 0 : `${depth}rem` }}>
            <Button
              variant="ghost"
              align="start"
              icon={icon ? undefined : FileText}
              disabled={current}
              onClick={() => onPick(id)}
            >
              {icon && <span aria-hidden>{icon}</span>}
              <span className="truncate">{title || "Untitled"}</span>
              {current && " (it is here)"}
            </Button>
          </li>
        ))}
      </ul>
      {wanted && found.length === 0 && (
        <p className="text-muted-foreground text-[14px]">No page has that in its title.</p>
      )}
    </>
  );
};
