/**
 * @file The screen of one page: its title and text in the editor, or the whole file as plain Markdown. It only
 * draws what it is given; `use-page.ts` loads the page and saves its edits.
 */

import { Ellipsis } from "lucide-react";

import { TopBar } from "@/components/shell/top-bar";
import { Button } from "@/components/ui/button/button";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { PublishProblem } from "@/features/pages/publish-problem";
import { LIST_ADDRESS } from "@/lib/pages/address";

/**
 * Renders the frame of a page around its editor.
 * @param props - The component props.
 * @param props.title - The page's title.
 * @param props.status - Where the page is saved.
 * @param props.onMenu - Called to open the page's menu.
 * @param props.publish - Given when the page has changes GitHub does not have.
 * @param props.publish.busy - Whether they are being published.
 * @param props.publish.onPublish - Called to publish them.
 * @param props.problem - Why the last publish did not happen.
 * @param props.children - The editor.
 * @returns The screen.
 */
export const PageView = ({
  title,
  status,
  onMenu,
  publish,
  problem,
  children,
}: {
  title: string;
  status: string;
  onMenu: () => void;
  publish?: { busy: boolean; onPublish: () => void };
  problem?: string;
  children: React.ReactNode;
}) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar
      breadcrumb={["Library", title || "Untitled"]}
      back={LIST_ADDRESS}
      status={status}
      wideStatus={status === "Not published"}
      actions={
        <>
          {publish && (
            <Button variant="primary" size="sm" busy={publish.busy} onClick={publish.onPublish}>
              Publish
            </Button>
          )}
          <IconButton
            icon={Ellipsis}
            label="Page actions"
            compact
            aria-haspopup="dialog"
            onClick={onMenu}
          />
        </>
      }
    />
    {problem && <PublishProblem problem={problem} />}
    {children}
  </div>
);
