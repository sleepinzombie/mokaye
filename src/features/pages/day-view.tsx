/**
 * @file The screen of one journal day or note of the Inbox: its date and text in the editor, or the whole file as plain Markdown. It only
 * draws what it is given.
 */

import { CodeXml, PenLine } from "lucide-react";

import { TopBar } from "@/components/shell/top-bar";
import { Button } from "@/components/ui/button/button";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { PublishProblem } from "@/features/pages/publish-problem";

/**
 * Renders the frame of a day or a note around its editor.
 * @param props - The component props.
 * @param props.title - "Today", or what another day or a note is called.
 * @param props.parent - The place above it, which makes the bar lead back there.
 * @param props.parent.label - What the place is called.
 * @param props.parent.href - Its address.
 * @param props.actions - More buttons for what can be done with it.
 * @param props.status - Where the day is saved.
 * @param props.source - Whether the plain Markdown is on screen.
 * @param props.onToggleSource - Called to switch between the editor and the Markdown.
 * @param props.publish - Given when the day has changes GitHub does not have.
 * @param props.publish.busy - Whether they are being published.
 * @param props.publish.onPublish - Called to publish them.
 * @param props.problem - Why the last publish did not happen.
 * @param props.children - The editor.
 * @returns The screen.
 */
export const DayView = ({
  title = "Today",
  parent,
  actions,
  status,
  source,
  onToggleSource,
  publish,
  problem,
  children,
}: {
  title?: string;
  parent?: { label: string; href: string };
  actions?: React.ReactNode;
  status: string;
  source: boolean;
  onToggleSource: () => void;
  publish?: { busy: boolean; onPublish: () => void };
  problem?: string;
  children: React.ReactNode;
}) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar
      breadcrumb={parent ? [parent.label, title] : [title]}
      back={parent?.href}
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
            icon={source ? PenLine : CodeXml}
            label={source ? "Show the editor" : "Show source"}
            compact
            onClick={onToggleSource}
          />
          {actions}
        </>
      }
    />
    {problem && <PublishProblem problem={problem} />}
    {children}
  </div>
);
