/**
 * @file Why the last publish did not happen, under the top bar.
 */

import { Notice } from "@/components/ui/notice/notice";

/**
 * Renders the message.
 * @param props - The component props.
 * @param props.problem - What happened and what is safe.
 * @returns The notice.
 */
export const PublishProblem = ({ problem }: { problem: string }) => (
  <div className="shrink-0 px-3 pt-3">
    <Notice tone="warning">{problem}</Notice>
  </div>
);
