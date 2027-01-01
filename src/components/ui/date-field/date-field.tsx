/**
 * @file A field for picking a date, using the device's own picker.
 */

"use client";

import { useRef, useState } from "react";

/** The keys that change a date in the field itself, a part at a time. */
const EDITING = /^(\d|Arrow|Backspace|Delete)/;

/**
 * Renders the field. A date is text as the browser gives it, `2027-01-31`. A date chosen in the picker is reported at
 * once. One typed in the field is reported on Enter or on leaving it, because the browser gives a whole date after
 * each key.
 * @param props - The component props.
 * @param props.label - What it is for, read out by screen readers.
 * @param props.value - The date shown.
 * @param props.onPick - Called with another date than the one shown.
 * @returns The field.
 * @example
 * <DateField label="Go to a day" value="2027-01-01" onPick={open} />
 */
export const DateField = ({
  label,
  value,
  onPick,
}: {
  label: string;
  value: string;
  onPick: (value: string) => void;
}) => {
  // What the field holds until it is reported, and the date it was last given.
  const [draft, setDraft] = useState({ value, given: value });
  const typing = useRef(false);
  if (draft.given !== value) setDraft({ value, given: value });

  /**
   * Reports a date that is whole and new. A year that is still being typed starts with zeros.
   * @param next - The field's text.
   */
  const report = (next: string): void => {
    typing.current = false;
    if (next >= "1900" && next !== value) onPick(next);
  };

  return (
    <input
      type="date"
      aria-label={label}
      value={draft.value}
      onChange={(event) => {
        setDraft({ value: event.target.value, given: value });
        if (!typing.current) report(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") report(draft.value);
        else if (EDITING.test(event.key)) typing.current = true;
      }}
      onPointerDown={() => (typing.current = false)}
      onBlur={() => report(draft.value)}
      className="border-border bg-background h-11 rounded-md border px-3 text-[16px]"
    />
  );
};
