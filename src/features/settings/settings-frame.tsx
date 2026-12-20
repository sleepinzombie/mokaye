/**
 * @file The frame of the Settings screen: the heading and a column that scrolls inside the shell,
 * which holds the sections.
 */

/**
 * Renders the Settings frame around its sections.
 * @param props - The component props.
 * @param props.children - The sections to show.
 * @returns The frame.
 */
export const SettingsFrame = ({ children }: { children: React.ReactNode }) => (
  <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-10">
    <div className="mx-auto flex max-w-xl flex-col gap-8">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
      {children}
    </div>
  </div>
);
