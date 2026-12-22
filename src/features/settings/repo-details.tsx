/**
 * @file The rows that describe the connected repository: where it is, which branch, what was last
 * downloaded, how many files are on this device and the format, then a link to manage access.
 */

import { GitHubLink } from "@/features/settings/github-link";
import { Row } from "@/components/ui/row/row";
import { INSTALLED_APPS } from "@/lib/content-repo/install-url";
import type { RepoSummary } from "@/lib/content-repo/summary";

/**
 * Renders the rows for a connected repository.
 * @param props - The component props.
 * @param props.summary - What is known about the repository on this device.
 * @returns The rows, to sit inside a list.
 */
export const RepoDetails = ({ summary }: { summary: RepoSummary }) => {
  const base = `https://github.com/${encodeURIComponent(summary.owner)}/${encodeURIComponent(summary.name)}`;
  return (
    <>
      <Row
        label="Repository"
        trailing={
          <GitHubLink href={base}>
            {summary.owner}/{summary.name}
          </GitHubLink>
        }
      />
      <Row label="Branch" trailing={summary.branch ?? "Not known"} />
      <Row
        label="Last downloaded"
        trailing={
          summary.headOid ? (
            <GitHubLink
              href={`${base}/commit/${encodeURIComponent(summary.headOid)}`}
              className="font-mono"
            >
              {summary.headOid.slice(0, 7)}
            </GitHubLink>
          ) : (
            "Not finished yet"
          )
        }
      />
      <Row
        label="On this device"
        trailing={`${summary.fileCount} ${summary.fileCount === 1 ? "file" : "files"}`}
      />
      <Row
        label="Format"
        trailing={summary.formatVersion === null ? "Not known" : `Version ${summary.formatVersion}`}
      />
      <Row
        label="Access"
        trailing={
          <GitHubLink href={summary.installationUrl ?? INSTALLED_APPS}>Manage on GitHub</GitHubLink>
        }
      />
    </>
  );
};
