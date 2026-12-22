/**
 * @file A titled group of content, such as a section of Settings. The title is a heading and names the
 * section for a screen reader, an optional line under it says what the section is for, and the content
 * can sit flat on the page or inside a card.
 */

import { useId, type ReactNode } from "react";

import { Card } from "@/components/ui/card/card";

/**
 * Renders a section.
 * @param props - The component props.
 * @param props.title - The heading.
 * @param props.description - A quieter line under the heading.
 * @param props.card - Whether to draw the content inside a card.
 * @param props.danger - Whether the section holds actions that cannot be undone, so its card and heading are
 * drawn in the warning colour. It has no effect without `card`.
 * @param props.children - The content.
 * @returns The section.
 * @example
 * <Section title="Account" description="Signed in as example-user.">...</Section>
 */
export const Section = ({
  title,
  description,
  card = false,
  danger = false,
  children,
}: {
  title: string;
  description?: string;
  card?: boolean;
  danger?: boolean;
  children: ReactNode;
}) => {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id={headingId}
          className={`text-[15px] font-semibold ${danger ? "text-destructive" : ""}`.trim()}
        >
          {title}
        </h2>
        {description && <p className="text-muted-foreground text-[14px]">{description}</p>}
      </div>
      {card ? (
        <Card className={danger ? "border-destructive/40" : undefined}>{children}</Card>
      ) : (
        children
      )}
    </section>
  );
};
