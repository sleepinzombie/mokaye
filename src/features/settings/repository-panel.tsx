/**
 * @file The Repository section of Settings, as it looks: the facts about the followed repository and
 * the Disconnect button. Disconnecting asks for a second click first, because it removes the copy of
 * the notes from this device. It only draws; the repository section supplies the data and the actions.
 */

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { Section } from "@/components/ui/section/section";
import { RepoDetails } from "@/features/settings/repo-details";
import type { RepoSummary } from "@/lib/content-repo/summary";

/** Full width on a phone, where the buttons stack, and only as wide as the label beside each other. */
const LAYOUT = "w-full sm:w-auto";

/** What the panel needs: the facts, the state of the button, and what each button does. */
export type RepositoryPanelProps = {
  summary: RepoSummary | null;
  confirming: boolean;
  busy: boolean;
  error: string | null;
  onAskConfirm: () => void;
  onCancel: () => void;
  onDisconnect: () => void;
};

/**
 * Renders the repository section.
 * @param props - The component props.
 * @param props.summary - The followed repository, or `null` when there is none.
 * @param props.confirming - Whether the second click is being asked for.
 * @param props.busy - Whether disconnecting is under way.
 * @param props.error - Why disconnecting failed, if it did.
 * @param props.onAskConfirm - Asks for the second click.
 * @param props.onCancel - Takes the question back.
 * @param props.onDisconnect - Disconnects this device.
 * @returns The section.
 */
export const RepositoryPanel = ({
  summary,
  confirming,
  busy,
  error,
  onAskConfirm,
  onCancel,
  onDisconnect,
}: RepositoryPanelProps) => (
  <Section title="Repository">
    {summary ? (
      <>
        <RepoDetails summary={summary} />
        <div className="flex flex-col gap-2 sm:flex-row">
          {confirming ? (
            <>
              <Button
                variant="destructive"
                className={LAYOUT}
                disabled={busy || summary.unsentCount > 0}
                onClick={onDisconnect}
              >
                Confirm: disconnect this device
              </Button>
              <Button className={LAYOUT} disabled={busy} onClick={onCancel}>
                Cancel
              </Button>
            </>
          ) : (
            <Button className={LAYOUT} disabled={summary.unsentCount > 0} onClick={onAskConfirm}>
              Disconnect this device
            </Button>
          )}
        </div>
        <p className="text-muted-foreground text-[13px]">
          {summary.unsentCount > 0
            ? `${summary.unsentCount} ${summary.unsentCount === 1 ? "file has" : "files have"} changes that were not sent to GitHub, so this device cannot be disconnected yet.`
            : "This removes the copy of your notes from this device and lets you choose a repository again. Your notes on GitHub are not changed."}
        </p>
      </>
    ) : (
      <p className="text-muted-foreground text-[14px]">
        No repository is connected on this device.
      </p>
    )}
    {error && <Notice tone="danger">{error}</Notice>}
  </Section>
);
