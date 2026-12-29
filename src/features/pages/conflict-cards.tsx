/**
 * @file The cards that settle a page's conflicts, one for each place where devices changed the same words: each version with
 * who wrote it and when, and the buttons that keep one or all of them.
 */

import { Button } from "@/components/ui/button/button";
import { Card } from "@/components/ui/card/card";
import { editedLabel } from "@/lib/pages/edited";
import type { Conflict, Keep } from "@/lib/merge/settle-conflict";

/**
 * Renders the cards.
 * @param props - The component props.
 * @param props.conflicts - The places that need a choice.
 * @param props.device - This device's name, to mark its own versions.
 * @param props.onKeep - Called with a conflict's position and what to keep of it.
 * @returns The cards.
 */
export const ConflictCards = ({
  conflicts,
  device,
  onKeep,
}: {
  conflicts: readonly Conflict[];
  device: string;
  onKeep: (at: number, keep: Keep) => void;
}) => {
  const now = new Date();
  const count = conflicts.length;
  return (
    <div className="flex flex-col gap-3">
      {conflicts.map((conflict, at) => (
        // The position is the conflict's name: the page has nothing else that tells them apart.
        <Card key={at}>
          <section aria-label={`Conflict ${at + 1} of ${count}`} className="flex flex-col gap-3">
            {conflict.versions.map((version, index) => {
              const when = editedLabel(Date.parse(version.at) || null, now);
              const who = `${version.device || "Unknown device"}${version.device === device ? " (this device)" : ""}`;
              return (
                <div key={index} className="border-border flex flex-col gap-1.5 border-b pb-3">
                  <p className="text-muted-foreground text-[13px]">
                    {who}
                    {when && ` · ${when}`}
                  </p>
                  <p className="text-[15px] break-words whitespace-pre-wrap">
                    {version.text || <em className="text-muted-foreground">Removed</em>}
                  </p>
                  <Button size="sm" className="self-start" onClick={() => onKeep(at, index)}>
                    Keep this one
                  </Button>
                </div>
              );
            })}
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => onKeep(at, "all")}
            >
              Keep {conflict.versions.length > 2 ? "all of them" : "both"}
            </Button>
          </section>
        </Card>
      ))}
    </div>
  );
};
