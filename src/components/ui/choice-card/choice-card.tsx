/**
 * @file A card that is one choice in a group, with a preview above its title. It is a native radio
 * button, so the arrow keys move between the cards of a group. Put the cards of one group in a
 * fieldset and give them the same `name`.
 */

import type { ReactNode } from "react";

/**
 * Renders one choice card.
 * @param props - The component props.
 * @param props.name - The group's name, shared by its cards.
 * @param props.value - This card's value.
 * @param props.checked - Whether this card is the chosen one.
 * @param props.onChange - Called when this card is chosen.
 * @param props.title - The choice's name.
 * @param props.description - A line that says more about it.
 * @param props.preview - A small picture of what choosing it gives.
 * @returns The card.
 * @example
 * <ChoiceCard name="theme" value="paper" checked={theme === "paper"} onChange={choose} title="Paper" preview={<Preview />} />
 */
export const ChoiceCard = ({
  name,
  value,
  checked,
  onChange,
  title,
  description,
  preview,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  description?: string;
  preview: ReactNode;
}) => (
  <label className="relative block">
    <input
      type="radio"
      name={name}
      value={value}
      checked={checked}
      onChange={onChange}
      className="peer sr-only"
    />
    <span className="border-border peer-checked:border-primary peer-checked:ring-primary peer-focus-visible:outline-ring flex cursor-pointer flex-col gap-3 rounded-(--radius-panel) border p-3 transition-colors duration-(--duration-fast) peer-checked:ring-1 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
      {preview}
      <span className="flex flex-col gap-0.5 px-1 pb-1">
        <span className="text-[14px] font-medium">{title}</span>
        {description && <span className="text-muted-foreground text-[13px]">{description}</span>}
      </span>
    </span>
  </label>
);
