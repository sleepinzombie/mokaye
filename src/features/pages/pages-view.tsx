/**
 * @file The list of pages: every page on this device, the one edited last first, and the button that starts a
 * new one. It only draws what it is given; `use-pages.ts` reads the pages.
 */

import { FileText, Plus } from "lucide-react";

import { TopBar } from "@/components/shell/top-bar";
import { Button } from "@/components/ui/button/button";
import { RowLink } from "@/components/ui/row/row-link";
import { isPlainClick, pageAddress } from "@/lib/pages/address";

/** A page as the list shows it. */
export type PageRow = {
  id: string;
  title: string;
  icon: string | null;
  /** When it was edited, in words, or an empty string when the page does not say. */
  edited: string;
};

/**
 * Renders the list of pages.
 * @param props - The component props.
 * @param props.pages - The pages, in the order to show them.
 * @param props.onNew - Called to start a new page.
 * @param props.onOpen - Called with a page's id to open it.
 * @returns The screen.
 */
export const PagesView = ({
  pages,
  onNew,
  onOpen,
}: {
  pages: readonly PageRow[];
  onNew: () => void;
  onOpen: (id: string) => void;
}) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar
      breadcrumb={["Pages"]}
      actions={
        <Button variant="primary" size="sm" icon={Plus} onClick={onNew}>
          New page
        </Button>
      }
    />
    <div className="min-h-0 flex-1 overflow-y-auto px-1 py-3 lg:py-8">
      {pages.length === 0 ? (
        <p className="text-muted-foreground px-3 py-10 text-center text-[15px]">
          No pages yet. Start one with New page.
        </p>
      ) : (
        <ul aria-label="Pages" className="mx-auto max-w-(--content-max)">
          {pages.map((page) => (
            <RowLink
              key={page.id}
              href={pageAddress(page.id)}
              icon={FileText}
              emoji={page.icon}
              label={page.title || "Untitled"}
              quiet={page.title === ""}
              trailing={page.edited}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                onOpen(page.id);
              }}
            />
          ))}
        </ul>
      )}
    </div>
  </div>
);
