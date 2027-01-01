/**
 * @file A journal day that was looked up, open for editing. A day is a page without a title or a place in the tree, so
 * it is typed, saved, published and merged as a page is.
 */

"use client";

import { MarkdownEditor } from "@/components/editor/markdown-editor";
import { DayHeader } from "@/features/pages/day-header";
import { DayView } from "@/features/pages/day-view";
import { LazyConflictBanner } from "@/features/pages/lazy-conflict-banner";
import { SourceView } from "@/features/pages/source-view";
import type { FoundPage } from "@/features/pages/use-found-page";
import { useOpenPage } from "@/features/pages/use-open-page";
import { usePagePublish } from "@/features/pages/use-page-publish";
import { hasConflicts } from "@/lib/merge/conflicts";
import { splitPage } from "@/lib/pages/front-matter";

/**
 * Renders the day.
 * @param props - The component props.
 * @param props.page - The day's file. Another day needs another `key`.
 * @param props.date - The day in words.
 * @returns The screen.
 */
export const OpenDay = ({ page, date }: { page: FoundPage; date: string }) => {
  const { frame, session, text, revision, latest, source, saveFailed, ...on } = useOpenPage(page);
  const { status, publish, problem } = usePagePublish(session, page.path);
  const conflicts = hasConflicts(latest) && <LazyConflictBanner text={latest} onKeep={on.settle} />;

  return (
    <div ref={frame} className="flex min-h-0 flex-1 flex-col">
      <DayView
        status={saveFailed ? "Could not save on this device" : status}
        source={source}
        onToggleSource={on.toggleSource}
        publish={publish}
        problem={problem}
      >
        {source ? (
          <>
            <div className="px-4 empty:hidden">{conflicts}</div>
            <SourceView text={text} onChange={on.editSource} />
          </>
        ) : (
          <MarkdownEditor
            initialMarkdown={() => splitPage(session.current).body}
            revision={revision}
            onChange={on.editText}
            onReady={on.onReady}
            header={<DayHeader date={date}>{conflicts}</DayHeader>}
          />
        )}
      </DayView>
    </div>
  );
};
