/**
 * @file The frame every repository-choice screen sits in: a muted icon, one heading and the text and
 * actions under it, centred in the space the shell gives a screen.
 */

import type { LucideIcon } from "lucide-react";

/**
 * Renders a centred message with an icon.
 * @param props - The component props.
 * @param props.icon - The icon shown above the heading.
 * @param props.title - The heading.
 * @param props.children - The text and actions.
 * @returns The screen.
 */
export const ScreenFrame = ({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-6 py-10 text-center">
    <Icon aria-hidden className="text-muted-foreground size-8" />
    <h1 className="text-lg font-semibold">{title}</h1>
    <div className="text-muted-foreground flex w-full max-w-sm flex-col items-center gap-4 text-[15px]">
      {children}
    </div>
  </section>
);
