/**
 * @file A page that was found, open for editing: its title and text in the editor, or its whole file as plain Markdown.
 */

"use client";

import { MarkdownEditor } from "@/components/editor/markdown-editor";
import { Notice } from "@/components/ui/notice/notice";
import { TitleField } from "@/components/ui/title-field/title-field";
import { PageView } from "@/features/pages/page-view";
import { SourceView } from "@/features/pages/source-view";
import type { FoundPage } from "@/features/pages/use-found-page";
import { useOpenPage } from "@/features/pages/use-open-page";
import { usePagePublish } from "@/features/pages/use-page-publish";
import { splitPage } from "@/lib/pages/front-matter";

/**
 * Renders the page.
 * @param props - The component props.
 * @param props.page - The page. Another page needs another `key`.
 * @returns The screen.
 */
export const OpenPage = ({ page }: { page: FoundPage }) => {
  const { frame, session, text, revision, title, readable, source, saveFailed, ...on } =
    useOpenPage(page);
  const { status, publish, problem } = usePagePublish(session, page.path);

  return (
    <div ref={frame} className="flex min-h-0 flex-1 flex-col">
      <PageView
        title={title}
        status={saveFailed ? "Could not save on this device" : status}
        source={source}
        onToggleSource={on.toggleSource}
        publish={publish}
        problem={problem}
      >
        {source ? (
          <SourceView text={text} onChange={on.editSource} />
        ) : (
          <MarkdownEditor
            initialMarkdown={splitPage(text).body}
            revision={revision}
            onChange={on.editText}
            onReady={on.onReady}
            header={
              <>
                <TitleField
                  value={title}
                  placeholder="Untitled"
                  startHere={page.isNew}
                  readOnly={!readable}
                  onChange={on.rename}
                  onEnter={on.focusText}
                />
                {!readable && (
                  <Notice>
                    The details at the top of this file have a mistake, so the title cannot be
                    changed here. Open Source to fix them.
                  </Notice>
                )}
              </>
            }
          />
        )}
      </PageView>
    </div>
  );
};
