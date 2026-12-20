/**
 * @file The Repository section of Settings, as it looks: the facts about the followed repository and
 * the Disconnect button. Disconnecting asks for a second click first, because it removes the copy of
 * the notes from this device. It only draws; the repository section supplies the data and the actions.
 */

import { RepoDetails } from "@/features/settings/repo-details";
import type { RepoSummary } from "@/lib/content-repo/summary";

const BUTTON =
  "border-border hover:bg-accent flex h-11 w-full items-center justify-center rounded-md border px-4 text-[15px] disabled:opacity-50 sm:w-auto";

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
  <section aria-labelledby="repository-heading" className="flex flex-col gap-4">
    <h2 id="repository-heading" className="text-[15px] font-semibold">
      Repository
    </h2>
    {summary ? (
      <>
        <RepoDetails summary={summary} />
        <div className="flex flex-col gap-2 sm:flex-row">
          {confirming ? (
            <>
              <button
                type="button"
                className={`${BUTTON} text-destructive`}
                disabled={busy || summary.unsentCount > 0}
                onClick={onDisconnect}
              >
                Confirm: disconnect this device
              </button>
              <button type="button" className={BUTTON} disabled={busy} onClick={onCancel}>
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              className={BUTTON}
              disabled={summary.unsentCount > 0}
              onClick={onAskConfirm}
            >
              Disconnect this device
            </button>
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
    {error && (
      <p role="alert" className="text-destructive text-[13px]">
        {error}
      </p>
    )}
  </section>
);
