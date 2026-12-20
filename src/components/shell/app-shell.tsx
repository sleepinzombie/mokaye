/**
 * @file The frame around every screen. It is as tall as the visible area, never scrolls itself and
 * has a sidebar on wide screens and a bottom bar on phones. Each screen scrolls inside it.
 */

"use client";

import { BottomBar } from "@/components/shell/bottom-bar";
import { Sidebar } from "@/components/shell/sidebar";
import { UpdateNotice } from "@/components/shell/update-notice";
import { useVisualViewport } from "@/hooks/use-visual-viewport";

/**
 * Renders the app frame around a screen.
 * @param props - The component props.
 * @param props.children - The screen to show in the main area.
 * @returns The shell element tree.
 */
export const AppShell = ({ children }: { children: React.ReactNode }) => {
  useVisualViewport();

  return (
    <div
      className="bg-background text-foreground fixed inset-x-0 top-0 flex"
      style={{ height: "var(--app-height, 100dvh)" }}
    >
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex min-h-0 flex-1 flex-col pt-[env(safe-area-inset-top)]">
          {children}
        </main>
        <UpdateNotice />
        <BottomBar />
      </div>
    </div>
  );
};
