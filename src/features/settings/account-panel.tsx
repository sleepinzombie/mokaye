/**
 * @file The Account section of Settings: who is signed in, and signing out while keeping the notes
 * that are on this device.
 */

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { Row } from "@/components/ui/row/row";
import { Section } from "@/components/ui/section/section";
import type { AccountProps } from "@/features/settings/settings-state";

/**
 * Renders the Account section.
 * @param props - The component props.
 * @param props.login - The signed-in login, or null.
 * @param props.busy - Whether sign-out is under way.
 * @param props.error - What went wrong, or null.
 * @param props.onSignOut - Signs out and keeps what is on this device.
 * @returns The section.
 */
export const AccountPanel = ({ login, busy, error, onSignOut }: AccountProps) => (
  <Section title="Account" card>
    <ul className="divide-border divide-y">
      <Row label="Signed in as" trailing={login ?? "Unknown"} />
      <Row
        label="Sign out"
        description="Your notes stay on this device."
        trailing={
          <Button size="sm" disabled={busy} onClick={onSignOut}>
            Sign out
          </Button>
        }
      />
    </ul>
    {error && (
      <div className="mt-3">
        <Notice tone="danger">{error}</Notice>
      </div>
    )}
  </Section>
);
