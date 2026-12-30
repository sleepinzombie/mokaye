/**
 * @file The screen of one page: its title and text in the editor, or the whole file as plain Markdown. It only
 * draws what it is given; `use-page.ts` loads the page and saves its edits.
 */

import { TopBar } from "@/components/shell/top-bar";
import { Button } from "@/components/ui/button/button";
import { PublishProblem } from "@/features/pages/publish-problem";
import { LIST_ADDRESS } from "@/lib/pages/address";

/**
 * Renders the frame of a page around its editor.
 * @param props - The component props.
 * @param props.title - The page's title.
 * @param props.status - Where the page is saved.
 * @param props.source - Whether the plain Markdown is shown instead of the editor.
 * @param props.onToggleSource - Called to switch between the two.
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
  source,
  onToggleSource,
  publish,
  problem,
  children,
}: {
  title: string;
  status: string;
  source: boolean;
  onToggleSource: () => void;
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
          <Button variant="ghost" size="sm" onClick={onToggleSource}>
            {source ? "Rich editor" : "Source"}
          </Button>
          {publish && (
            <Button variant="primary" size="sm" busy={publish.busy} onClick={publish.onPublish}>
              Publish
            </Button>
          )}
        </>
      }
    />
    {problem && <PublishProblem problem={problem} />}
    {children}
  </div>
);
