/**
 * @file The Settings screen. It holds the repository this device follows and the Account section;
 * the other sections arrive with the features they control.
 */

"use client";

import { AccountSection } from "@/features/settings/account-section";
import { RepositorySection } from "@/features/settings/repository-section";
import { SettingsFrame } from "@/features/settings/settings-frame";

/**
 * Renders the Settings screen, scrolling inside the shell.
 * @returns The screen.
 */
export const SettingsPage = () => (
  <SettingsFrame>
    <RepositorySection />
    <AccountSection />
  </SettingsFrame>
);
