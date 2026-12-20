/**
 * @file The facts about the followed repository, as a list: where it is, which branch, the commit the
 * copy was last downloaded at, how many files this device holds, and the format version, with a link to
 * manage the app's access on GitHub.
 */

import type { ReactNode } from "react";

import type { RepoSummary } from "@/lib/content-repo/summary";

const LINK = "text-primary underline-offset-2 hover:underline";
const INSTALLED_APPS = "https://github.com/settings/installations";

/**
 * Builds the rows of the list.
 * @param summary - The followed repository.
 * @returns The labels and values to show.
 */
const rowsFor = (summary: RepoSummary): { label: string; value: ReactNode }[] => {
  const base = `https://github.com/${encodeURIComponent(summary.owner)}/${encodeURIComponent(summary.name)}`;
  const files = `${summary.fileCount} ${summary.fileCount === 1 ? "file" : "files"}`;
  return [
    {
      label: "Repository",
      value: (
        <a href={base} target="_blank" rel="noopener noreferrer" className={LINK}>
          {summary.owner}/{summary.name}
        </a>
      ),
    },
    { label: "Branch", value: summary.branch ?? "Not known" },
    {
      label: "Last downloaded",
      value: summary.headOid ? (
        <a
          href={`${base}/commit/${encodeURIComponent(summary.headOid)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${LINK} font-mono`}
        >
          {summary.headOid.slice(0, 7)}
        </a>
      ) : (
        "The first download has not finished"
      ),
    },
    { label: "On this device", value: files },
    {
      label: "Format",
      value: summary.formatVersion === null ? "Not known" : `Version ${summary.formatVersion}`,
    },
  ];
};

/**
 * Renders the list of facts and the link to manage the app's access.
 * @param props - The component props.
 * @param props.summary - The followed repository and its local copy.
 * @returns The list.
 */
export const RepoDetails = ({ summary }: { summary: RepoSummary }) => (
  <>
    <dl className="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-2 text-[14px]">
      {rowsFor(summary).map((row) => (
        <div key={row.label} className="contents">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className="min-w-0 break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
    <a
      href={summary.installationUrl ?? INSTALLED_APPS}
      target="_blank"
      rel="noopener noreferrer"
      className={`${LINK} text-[14px]`}
    >
      Manage access on GitHub
    </a>
  </>
);
