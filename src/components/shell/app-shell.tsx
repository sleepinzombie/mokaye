/**
 * @file The frame around every screen. It is as tall as the visible area and never scrolls itself.
 * Phones show the screen full bleed above a bottom bar. From the `lg` breakpoint the screen sits in
 * a raised panel on a slightly darker canvas, with the sidebar on the canvas beside it. Each screen
 * scrolls inside the frame.
 */

"use client";

import { BottomBar } from "@/components/shell/bottom-bar";
import { Capture } from "@/components/shell/capture";
import { Sidebar } from "@/components/shell/sidebar";
import { StaleReminder } from "@/components/shell/stale-reminder";
import { UpdateNotice } from "@/components/shell/update-notice";
import { useSync } from "@/hooks/use-sync";
import { useVisualViewport } from "@/hooks/use-visual-viewport";

/**
 * Renders the frame, with a first link that jumps past the navigation to the screen.
 * @param props - The component props.
 * @param props.children - The current screen.
 * @returns The shell.
 */
export const AppShell = ({ children }: { children: React.ReactNode }) => {
  useVisualViewport();
  useSync();

  return (
    <div
      className="bg-background text-foreground lg:bg-canvas fixed inset-x-0 top-0 flex"
      style={{ height: "var(--app-height, 100dvh)" }}
    >
      <a
        href="#content"
        className="bg-primary text-primary-foreground sr-only z-10 rounded-md px-3 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
        <main
          id="content"
          tabIndex={-1}
          className="lg:bg-background lg:border-border flex min-h-0 flex-1 flex-col pt-[env(safe-area-inset-top)] outline-none lg:overflow-hidden lg:rounded-(--radius-panel) lg:border lg:pt-0 lg:shadow-(--shadow-panel)"
        >
          {children}
        </main>
        <StaleReminder />
        <UpdateNotice />
        <Capture />
        <BottomBar />
      </div>
    </div>
  );
};
