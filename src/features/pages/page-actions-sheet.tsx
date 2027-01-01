/**
 * @file The page's menu, open in its sheet: its actions, the list to move it to or the choice of its icon, and what
 * each does. It is loaded when the menu is first opened.
 */

"use client";

import { useState } from "react";

import { Sheet } from "@/components/ui/sheet/sheet";
import { startDraft } from "@/features/pages/draft";
import { IconPicker } from "@/features/pages/icon-picker";
import { MovePicker } from "@/features/pages/move-picker";
import { choose, move, moveToTrash, step } from "@/features/pages/page-actions";
import { PageMenu } from "@/features/pages/page-menu";
import { usePagePlace } from "@/features/pages/use-page-place";
import { goTo, pageAddress } from "@/lib/pages/address";
import { readFrontMatter } from "@/lib/pages/front-matter";
import { sessionText, type PageSession } from "@/lib/pages/page-session";
import { saveFavourite } from "@/lib/pages/set-favourite";
import { getDatabase } from "@/lib/store/db";

const TITLES = { actions: "Page actions", move: "Move to", icon: "Page icon" };

/**
 * Renders the sheet.
 * @param props - The component props.
 * @param props.session - The open page.
 * @param props.start - What it shows first: the actions, or the choice of icon.
 * @param props.source - Whether the plain Markdown is on screen.
 * @param props.onToggleSource - Called to switch between the editor and the Markdown.
 * @param props.onClose - Called when the menu is done with.
 * @returns The sheet, with the page's place filled in once it is read.
 */
export const PageActionsSheet = ({
  session,
  start,
  source,
  onToggleSource,
  onClose,
}: {
  session: PageSession;
  start: "actions" | "icon";
  source: boolean;
  onToggleSource: () => void;
  onClose: () => void;
}) => {
  const { place, favourite } = usePagePlace(session);
  const [view, setView] = useState<keyof typeof TITLES>(start);
  const { readable, texts } = readFrontMatter(sessionText(session));
  const icon = texts.icon?.trim() || null;

  /**
   * Does something and closes the menu.
   * @param work - What to do.
   */
  const run = (work: () => unknown): void => {
    onClose();
    void work();
  };
  return (
    // Each view is a sheet of its own, so it takes focus when the button that asked for it is gone.
    <Sheet key={view} title={TITLES[view]} onClose={onClose}>
      {view === "icon" && (
        <IconPicker icon={icon} onPick={(next) => run(() => choose(session, next))} />
      )}
      {view === "move" && place && (
        <MovePicker
          atTop={place.parent === ""}
          targets={place.targets.map(({ page, depth }) => ({
            ...{ id: page.id, title: page.title, icon: page.icon, depth },
            current: page.id === place.parent,
          }))}
          onPick={(parent) => run(() => move(session, parent))}
        />
      )}
      {view === "actions" && (
        <PageMenu
          onTrash={() => run(() => moveToTrash(session, place!.id))}
          favourite={favourite}
          onFavourite={() => run(() => saveFavourite(getDatabase(), place!.id, !favourite))}
          readable={readable}
          hasIcon={icon !== null}
          onIcon={() => setView("icon")}
          canAdd={place !== null}
          canUp={place !== null && place.at > 0}
          canDown={place !== null && place.at < place.siblings.length - 1}
          source={source}
          onAddSubpage={() => run(() => goTo(pageAddress(startDraft(place?.id))))}
          onMove={() => setView("move")}
          onUp={() => run(() => step(session, place!, -1))}
          onDown={() => run(() => step(session, place!, 1))}
          onToggleSource={() => run(onToggleSource)}
        />
      )}
    </Sheet>
  );
};
