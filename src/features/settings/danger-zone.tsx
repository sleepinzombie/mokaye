/**
 * @file The danger zone of Settings: the two actions that remove things from this device, each of which
 * asks before it does anything.
 */

import { Notice } from "@/components/ui/notice/notice";
import { Section } from "@/components/ui/section/section";
import { DangerAction } from "@/features/settings/danger-action";
import type { Confirmable } from "@/features/settings/settings-state";
import type { RepoSummary } from "@/lib/content-repo/summary";

/**
 * Says what disconnecting does now, or why it cannot be done yet.
 * @param summary - What is known about the repository, or null.
 * @returns The sentence.
 */
const disconnectText = (summary: RepoSummary | null): string =>
  summary && summary.unsentCount > 0
    ? `${summary.unsentCount} ${summary.unsentCount === 1 ? "file has" : "files have"} changes that are not published, so this device cannot be disconnected yet.`
    : "Removes the copy of your notes from this device and lets you choose a repository again. Your notes on GitHub are not changed.";

/**
 * Says what signing out and wiping removes, with how much of it exists nowhere else.
 * @param summary - The followed repository, when known.
 * @returns The sentences.
 */
const wipeText = (summary: RepoSummary | null): string => {
  const count = summary?.unsentCount ?? 0;
  const lost =
    count > 0
      ? `${count} ${count === 1 ? "file has" : "files have"} changes that were not published and will be lost. `
      : "";
  return `${lost}Removes everything Mokaye keeps on this device, including your appearance choices, and signs you out. What is already in the repository is not touched.`;
};

/**
 * Renders the danger zone.
 * @param props - The component props.
 * @param props.loaded - Whether the repository details have been read. Until then the Disconnect row is
 * shown switched off, so the rows below it do not move when it would otherwise appear.
 * @param props.summary - What is known about the repository, or null when none is connected.
 * @param props.disconnect - The state of disconnecting this device.
 * @param props.wipe - The state of signing out and wiping this device.
 * @returns The section.
 */
export const DangerZone = ({
  loaded,
  summary,
  disconnect,
  wipe,
}: {
  loaded: boolean;
  summary: RepoSummary | null;
  disconnect: Confirmable;
  wipe: Confirmable;
}) => (
  <Section title="Danger zone" card danger>
    <ul className="divide-border divide-y">
      {(summary || !loaded) && (
        <DangerAction
          title="Disconnect this device"
          description={disconnectText(summary)}
          ask="Disconnect"
          confirm="Confirm: disconnect"
          state={disconnect}
          disabled={!loaded || (summary?.unsentCount ?? 0) > 0}
        />
      )}
      <DangerAction
        title="Sign out and wipe this device"
        description={wipeText(summary)}
        ask="Sign out and wipe"
        confirm="Confirm: sign out and wipe"
        state={wipe}
      />
    </ul>
    {(disconnect.error ?? wipe.error) && (
      <div className="mt-3">
        <Notice tone="danger">{disconnect.error ?? wipe.error}</Notice>
      </div>
    )}
  </Section>
);
