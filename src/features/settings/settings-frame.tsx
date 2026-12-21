/**
 * @file The frame of the Settings screen: the top bar and a column that scrolls inside the shell,
 * which holds the sections.
 */

import { TopBar } from "@/components/shell/top-bar";

/**
 * Renders the Settings frame around its sections.
 * @param props - The component props.
 * @param props.children - The sections to show.
 * @returns The frame.
 */
export const SettingsFrame = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar breadcrumb={["Settings"]} />
    <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-10">
      <div className="mx-auto flex max-w-xl flex-col gap-8">{children}</div>
    </div>
  </div>
);
