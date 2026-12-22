/**
 * @file The Repository section of Settings: what is known about the connected repository, as rows. While
 * the details are being read it shows placeholders of the same height, so nothing moves when they arrive.
 */

import { Row } from "@/components/ui/row/row";
import { Section } from "@/components/ui/section/section";
import { RepoDetails } from "@/features/settings/repo-details";
import { RepoSkeleton } from "@/features/settings/repo-skeleton";
import type { RepoSummary } from "@/lib/content-repo/summary";

/**
 * Renders the Repository section.
 * @param props - The component props.
 * @param props.loaded - Whether the details have been read from this device.
 * @param props.summary - The details, or null when no repository is connected.
 * @returns The section.
 */
export const RepositoryPanel = ({
  loaded,
  summary,
}: {
  loaded: boolean;
  summary: RepoSummary | null;
}) => (
  <Section title="Repository" card>
    <ul className="divide-border divide-y" aria-busy={!loaded}>
      {!loaded && <RepoSkeleton />}
      {loaded && summary && <RepoDetails summary={summary} />}
      {loaded && !summary && <Row label="No repository is connected on this device." />}
    </ul>
  </Section>
);
