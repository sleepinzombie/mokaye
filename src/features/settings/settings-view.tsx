/**
 * @file The Settings screen as a picture of its state: appearance, repository, account and the danger
 * zone. It only draws what it is given, so the page that wires the hooks and the screenshot tool, which
 * gives it made-up values, share it.
 */

import { AccountPanel } from "@/features/settings/account-panel";
import { AppearancePanel } from "@/features/settings/appearance-panel";
import { DangerZone } from "@/features/settings/danger-zone";
import { DevicePanel, type DeviceProps } from "@/features/settings/device-panel";
import { RepositoryPanel } from "@/features/settings/repository-panel";
import { SettingsFrame } from "@/features/settings/settings-frame";
import type { AccountProps, Confirmable } from "@/features/settings/settings-state";
import type { AppearanceState } from "@/hooks/use-appearance";
import type { RepoSummary } from "@/lib/content-repo/summary";

/** Everything the Settings screen shows. */
export type SettingsViewProps = {
  appearance: AppearanceState;
  loaded: boolean;
  summary: RepoSummary | null;
  account: AccountProps;
  disconnect: Confirmable;
  wipe: Confirmable;
  device?: DeviceProps;
};

/**
 * Renders the Settings screen.
 * @param props - What to show.
 * @param props.appearance - The saved appearance and how to change it.
 * @param props.loaded - Whether the repository details have been read.
 * @param props.summary - The repository details, or null when none is connected.
 * @param props.account - The Account section's state.
 * @param props.disconnect - The state of disconnecting this device.
 * @param props.wipe - The state of signing out and wiping this device.
 * @param props.device - The device's name, unless no repository is connected.
 * @returns The screen.
 */
export const SettingsView = ({
  appearance,
  loaded,
  summary,
  account,
  disconnect,
  wipe,
  device,
}: SettingsViewProps) => (
  <SettingsFrame>
    <div className="flex min-w-0 flex-col gap-8">
      <AppearancePanel appearance={appearance} />
    </div>
    <div className="flex min-w-0 flex-col gap-8">
      <RepositoryPanel loaded={loaded} summary={summary} />
      {device && <DevicePanel {...device} />}
      <AccountPanel {...account} />
      <DangerZone loaded={loaded} summary={summary} disconnect={disconnect} wipe={wipe} />
    </div>
  </SettingsFrame>
);
