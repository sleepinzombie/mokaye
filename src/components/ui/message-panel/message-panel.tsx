/**
 * @file The panel for a screen that fills the window on its own: an icon, a title, some words and the
 * actions to take, in one centred card on the canvas. Sign-in, every step of setting up a repository, and
 * the error and offline screens are all built on it, so they share one shape.
 */

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** How the icon is drawn: in the accent, or in the warning colour for something that went wrong. */
export type MessageTone = "default" | "danger";

const ICON_CLASSES: Record<MessageTone, string> = {
  default: "bg-primary-subtle text-primary",
  danger: "bg-muted text-destructive",
};

/**
 * Renders a message panel.
 * @param props - The component props.
 * @param props.icon - The icon above the title.
 * @param props.title - The title, which is the screen's one heading.
 * @param props.tone - How to draw the icon.
 * @param props.before - Something to show above the icon, such as the steps of a sequence.
 * @param props.children - The words under the title, and anything that says more.
 * @param props.actions - The buttons, stacked at the bottom of the card at full width.
 * @returns The panel.
 * @example
 * <MessagePanel icon={CloudOff} title="Could not reach GitHub" actions={<Button>Try again</Button>}>
 *   <p>Check the connection and try again.</p>
 * </MessagePanel>
 */
export const MessagePanel = ({
  icon: Icon,
  title,
  tone = "default",
  before,
  children,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  tone?: MessageTone;
  before?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) => (
  <section className="bg-surface flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-10">
    <div className="bg-background border-border flex w-full max-w-md flex-col items-center gap-5 rounded-(--radius-panel) border p-6 text-center shadow-(--shadow-panel) sm:p-8">
      {before}
      <span
        aria-hidden
        className={`flex size-12 items-center justify-center rounded-full ${ICON_CLASSES[tone]}`}
      >
        <Icon size={22} strokeWidth={1.75} />
      </span>
      <h1 className="text-xl tracking-tight [font-family:var(--theme-display)] [font-weight:var(--theme-heading-weight)]">
        {title}
      </h1>
      {children && (
        <div className="text-muted-foreground flex w-full flex-col items-center gap-3 text-[15px]">
          {children}
        </div>
      )}
      {actions && <div className="flex w-full flex-col gap-2">{actions}</div>}
    </div>
  </section>
);
