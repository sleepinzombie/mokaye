/**
 * @file The sheet for writing a note down from any screen. It only draws what it is given.
 */

"use client";

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { SegmentedControl } from "@/components/ui/segmented-control/segmented-control";
import { Sheet } from "@/components/ui/sheet/sheet";
import { TextArea } from "@/components/ui/text-area/text-area";
import type { Destination } from "@/lib/pages/capture";

const DESTINATIONS = [
  { value: "inbox", label: "Inbox" },
  { value: "today", label: "Today" },
] as const;

/**
 * Renders the sheet.
 * @param props - The component props.
 * @param props.text - What has been typed.
 * @param props.to - Where the note goes.
 * @param props.onChoose - Called with where it should go.
 * @param props.problem - Why the last save did not work.
 * @param props.onChange - Called with the text after every edit.
 * @param props.onSave - Called to save it.
 * @param props.onClose - Called to put the sheet away.
 * @returns The sheet.
 */
export const CaptureSheet = ({
  text,
  to,
  onChoose,
  problem,
  onChange,
  onSave,
  onClose,
}: {
  text: string;
  to: Destination;
  onChoose: (to: Destination) => void;
  problem?: string;
  onChange: (text: string) => void;
  onSave: () => void;
  onClose: () => void;
}) => (
  <Sheet title="Capture" onClose={onClose}>
    <TextArea
      label="Note"
      value={text}
      placeholder="Write something down"
      onChange={onChange}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && text.trim()) onSave();
      }}
    />
    <SegmentedControl label="Save to" value={to} options={DESTINATIONS} onChange={onChoose} />
    {problem && <Notice tone="danger">{problem}</Notice>}
    <Button variant="primary" disabled={!text.trim()} onClick={onSave}>
      Save
    </Button>
  </Sheet>
);
