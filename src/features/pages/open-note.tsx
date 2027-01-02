/**
 * @file A note of the Inbox open for editing. It is typed, saved, published and merged as a page is, without a title or
 * a place in the tree.
 */

"use client";

import { Trash2 } from "lucide-react";

import { MarkdownEditor } from "@/components/editor/markdown-editor";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { DayView } from "@/features/pages/day-view";
import { deleteNote } from "@/features/pages/delete-note";
import { LazyConflictBanner } from "@/features/pages/lazy-conflict-banner";
import { SourceView } from "@/features/pages/source-view";
import { useOpenPage } from "@/features/pages/use-open-page";
import { usePagePublish } from "@/features/pages/use-page-publish";
import { hasConflicts } from "@/lib/merge/conflicts";
import { goTo, INBOX_ADDRESS } from "@/lib/pages/address";
import { splitPage } from "@/lib/pages/front-matter";
import type { findNote } from "@/lib/pages/inbox";

/** A note that was found. */
type FoundNote = NonNullable<Awaited<ReturnType<typeof findNote>>>;

/**
 * Renders the note.
 * @param props - The component props.
 * @param props.note - The note's file and when it was captured. Another note needs another `key`.
 * @returns The screen.
 */
export const OpenNote = ({ note }: { note: FoundNote }) => {
  const { frame, session, text, revision, latest, source, saveFailed, ...on } = useOpenPage({
    ...note,
    isNew: false,
  });
  const { status, publish, problem } = usePagePublish(session, note.path);
  const conflicts = hasConflicts(latest) && <LazyConflictBanner text={latest} onKeep={on.settle} />;

  /**
   * Deletes the note and goes back to the list, which offers to undo it.
   */
  const remove = async (): Promise<void> => {
    await deleteNote(session.path);
    goTo(INBOX_ADDRESS);
  };

  return (
    <div ref={frame} className="flex min-h-0 flex-1 flex-col">
      <DayView
        title="Note"
        parent={{ label: "Inbox", href: INBOX_ADDRESS }}
        status={saveFailed ? "Could not save on this device" : status}
        source={source}
        onToggleSource={on.toggleSource}
        publish={publish}
        problem={problem}
        actions={
          <IconButton icon={Trash2} label="Delete note" compact onClick={() => void remove()} />
        }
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
            header={
              <div className="pt-3">
                {note.captured && (
                  <p className="text-muted-foreground text-[13px]">Captured {note.captured}</p>
                )}
                {conflicts}
              </div>
            }
          />
        )}
      </DayView>
    </div>
  );
};
