/**
 * @file The Account section of Settings: who is signed in, and the two ways to sign out. Wiping the
 * device asks for a second click first, because it removes what Mokaye keeps on the device.
 */

"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { Section } from "@/components/ui/section/section";
import { useSignOut } from "@/features/settings/use-sign-out";
import { useAuth } from "@/hooks/use-auth";

/** Full width on a phone, where the buttons stack, and only as wide as the label beside each other. */
const LAYOUT = "w-full sm:w-auto";

/**
 * Renders the account section.
 * @returns The section.
 */
export const AccountSection = () => {
  const auth = useAuth();
  const { busy, error, signOut } = useSignOut();
  const [confirming, setConfirming] = useState(false);

  return (
    <Section
      title="Account"
      description={auth.status === "signed-in" ? `Signed in as ${auth.login}.` : "Signed in."}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className={LAYOUT} disabled={busy} onClick={() => void signOut(false)}>
          Sign out
        </Button>
        {confirming ? (
          <Button
            variant="destructive"
            className={LAYOUT}
            disabled={busy}
            onClick={() => void signOut(true)}
          >
            Confirm: sign out and wipe
          </Button>
        ) : (
          <Button variant="destructive" className={LAYOUT} onClick={() => setConfirming(true)}>
            Sign out and wipe this device
          </Button>
        )}
      </div>
      {confirming && (
        <p className="text-muted-foreground text-[13px]">
          This removes everything Mokaye keeps on this device, and signs you out. Your notes in the
          repository are not touched.
        </p>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
    </Section>
  );
};
