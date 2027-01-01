/**
 * @file The chips that jump between the sections of the block menu on a phone.
 */

"use client";

import { Button } from "@/components/ui/button/button";
import { SECTIONS, type SectionKey } from "@/components/editor/block-menu/block-items";

/**
 * Renders the chips that jump to a section, for a phone, where scrolling a short sheet is slower than
 * jumping. A press on one does not take focus from the editor.
 * @param props - The component props.
 * @param props.active - The chip that was used last.
 * @param props.available - The sections that have rows now.
 * @param props.onJump - Called with a section's key, or "all" for the top.
 * @returns The chips.
 */
export const SectionChips = ({
  active,
  available,
  onJump,
}: {
  active: SectionKey | "all";
  available: readonly SectionKey[];
  onJump: (key: SectionKey | "all") => void;
}) => (
  <div aria-hidden className="flex gap-1.5 px-3 pt-2 pb-1 lg:hidden">
    {[
      { key: "all", label: "All" } as const,
      ...SECTIONS.filter((s) => available.includes(s.key)),
    ].map(({ key, label }) => (
      <Button
        key={key}
        size="sm"
        variant="ghost"
        pressed={active === key}
        tabIndex={-1}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => onJump(key)}
      >
        {label}
      </Button>
    ))}
  </div>
);
