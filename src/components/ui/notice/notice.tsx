/**
 * @file An inline message with an icon: something to know, to watch out for, or that went wrong, with an
 * optional action. A message that something went wrong is announced at once to a screen reader (`alert`),
 * and the others politely (`status`). The icon is the signal, not the colour alone, and the words say the
 * rest.
 */

import { CircleAlert, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** What kind of message it is. */
export type NoticeTone = "info" | "warning" | "danger";

const TONES: Record<
  NoticeTone,
  { icon: LucideIcon; background: string; iconColor: string; role: "status" | "alert" }
> = {
  info: { icon: Info, background: "bg-primary-subtle", iconColor: "text-primary", role: "status" },
  warning: {
    icon: TriangleAlert,
    background: "bg-muted",
    iconColor: "text-warning",
    role: "status",
  },
  danger: {
    icon: CircleAlert,
    background: "bg-muted",
    iconColor: "text-destructive",
    role: "alert",
  },
};

/**
 * Renders a notice.
 * @param props - The component props.
 * @param props.tone - What kind of message it is.
 * @param props.action - A button or link at the end.
 * @param props.bar - Whether it is a full-width bar with a line above it, as along the bottom of the
 * screen, rather than a rounded block in the page.
 * @param props.children - The message.
 * @returns The notice.
 * @example
 * <Notice tone="danger">Could not reach GitHub.</Notice>
 */
export const Notice = ({
  tone = "info",
  action,
  bar = false,
  children,
}: {
  tone?: NoticeTone;
  action?: ReactNode;
  bar?: boolean;
  children: ReactNode;
}) => {
  const { icon: Icon, background, iconColor, role } = TONES[tone];
  return (
    <div
      role={role}
      className={`${background} text-foreground flex w-full items-center gap-3 text-left text-[14px] ${
        bar ? "border-border border-t px-4 py-2" : "rounded-md px-3 py-2.5"
      }`}
    >
      <Icon aria-hidden size={18} strokeWidth={1.75} className={`${iconColor} shrink-0`} />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
};
