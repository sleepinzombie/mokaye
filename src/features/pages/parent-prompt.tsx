/**
 * @file Asks what to publish when the page sits under one that GitHub has never had.
 */

"use client";

import { Button } from "@/components/ui/button/button";
import { Sheet } from "@/components/ui/sheet/sheet";

/**
 * Renders the question.
 * @param props - The component props.
 * @param props.parents - The pages above that were never published.
 * @param props.onSend - Called to publish the page, with those of the pages above that go with it.
 * @param props.onClose - Called to publish nothing.
 * @returns The sheet.
 */
export const ParentPrompt = ({
  parents,
  onSend,
  onClose,
}: {
  parents: readonly string[];
  onSend: (above: readonly string[]) => void;
  onClose: () => void;
}) => (
  <Sheet title="Its parent is not published" onClose={onClose}>
    <p className="text-[15px]">
      Without the page above it, your other devices would show this one at the top level.
    </p>
    <div className="flex flex-col gap-2">
      <Button variant="primary" onClick={() => onSend(parents)}>
        {parents.length > 1 ? "Publish all" : "Publish both"}
      </Button>
      <Button onClick={() => onSend([])}>Only this page</Button>
    </div>
  </Sheet>
);
