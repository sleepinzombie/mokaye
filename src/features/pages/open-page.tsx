/**
 * @file A page that was found, open for editing: its title and text in the editor, or its whole file as plain Markdown.
 */

"use client";

import { useState } from "react";

import { MarkdownEditor } from "@/components/editor/markdown-editor";
import { LazyConflictBanner } from "@/features/pages/lazy-conflict-banner";
import { LazyPageActionsSheet, LazyParentPrompt } from "@/features/pages/lazy-page-sheets";
import { PageHeader } from "@/features/pages/page-header";
import { PageView } from "@/features/pages/page-view";
import { SourceView } from "@/features/pages/source-view";
import { TrashBanner } from "@/features/pages/trash-banner";
import type { FoundPage } from "@/features/pages/use-found-page";
import { useOpenPage } from "@/features/pages/use-open-page";
import { usePagePublish } from "@/features/pages/use-page-publish";
import { hasConflicts } from "@/lib/merge/conflicts";
import { splitPage } from "@/lib/pages/front-matter";

/**
 * Renders the page.
 * @param props - The component props.
 * @param props.page - The page. Another page needs another `key`.
 * @returns The screen.
 */
export const OpenPage = ({ page }: { page: FoundPage }) => {
  const { frame, session, text, revision, latest, source, saveFailed, ...on } = useOpenPage(page);
  const { title, icon, readable } = on;
  const { status, publish, problem, ask } = usePagePublish(session, page.path);
  // What the page's sheet shows, while it is open.
  const [menu, setMenu] = useState<"actions" | "icon" | null>(null);
  const conflicts = hasConflicts(latest) && <LazyConflictBanner text={latest} onKeep={on.settle} />;

  return (
    <div ref={frame} className="flex min-h-0 flex-1 flex-col">
      <PageView
        title={title}
        status={saveFailed ? "Could not save on this device" : status}
        onMenu={() => setMenu("actions")}
        publish={publish}
        problem={problem}
      >
        {source ? (
          <>
            <div className="px-4 empty:hidden">
              <TrashBanner session={session} />
              {conflicts}
            </div>
            <SourceView text={text} onChange={on.editSource} />
          </>
        ) : (
          <MarkdownEditor
            initialMarkdown={() => splitPage(session.current).body}
            revision={revision}
            onChange={on.editText}
            onReady={on.onReady}
            header={
              <PageHeader
                icon={icon}
                onIcon={() => setMenu("icon")}
                title={title}
                readable={readable}
                isNew={page.isNew}
                onRename={on.rename}
                onEnter={on.focusText}
              >
                <TrashBanner session={session} />
                {conflicts}
              </PageHeader>
            }
          />
        )}
      </PageView>
      {menu && (
        <LazyPageActionsSheet
          start={menu}
          session={session}
          source={source}
          onToggleSource={on.toggleSource}
          onClose={() => setMenu(null)}
        />
      )}
      {ask && <LazyParentPrompt {...ask} />}
    </div>
  );
};
