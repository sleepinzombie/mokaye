/**
 * @file The Settings screen. It holds the Account section for now; the other sections arrive with
 * the features they control.
 */

"use client";

import { AccountSection } from "@/features/settings/account-section";

/**
 * Renders the Settings screen, scrolling inside the shell.
 * @returns The screen.
 */
export const SettingsPage = () => (
  <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-10">
    <div className="mx-auto flex max-w-xl flex-col gap-8">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
      <AccountSection />
    </div>
  </div>
);
