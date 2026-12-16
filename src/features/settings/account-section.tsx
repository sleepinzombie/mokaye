/**
 * @file The Account section of Settings: who is signed in, and the two ways to sign out. Wiping the
 * device asks for a second click first, because it removes what Mokaye keeps on the device.
 */

"use client";

import { useState } from "react";

import { useSignOut } from "@/features/settings/use-sign-out";
import { useAuth } from "@/hooks/use-auth";

const buttonClasses =
  "border-border hover:bg-accent flex h-11 w-full items-center justify-center rounded-md border px-4 text-[15px] disabled:opacity-50 sm:w-auto";

/**
 * Renders the account section.
 * @returns The section.
 */
export const AccountSection = () => {
  const auth = useAuth();
  const { busy, error, signOut } = useSignOut();
  const [confirming, setConfirming] = useState(false);

  return (
    <section aria-labelledby="account-heading" className="flex flex-col gap-4">
      <h2 id="account-heading" className="text-[15px] font-semibold">
        Account
      </h2>
      <p className="text-muted-foreground text-[14px]">
        {auth.status === "signed-in" ? `Signed in as ${auth.login}.` : "Signed in."}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          className={buttonClasses}
          disabled={busy}
          onClick={() => void signOut(false)}
        >
          Sign out
        </button>
        {confirming ? (
          <button
            type="button"
            className={`${buttonClasses} text-destructive`}
            disabled={busy}
            onClick={() => void signOut(true)}
          >
            Confirm: sign out and wipe
          </button>
        ) : (
          <button
            type="button"
            className={`${buttonClasses} text-destructive`}
            onClick={() => setConfirming(true)}
          >
            Sign out and wipe this device
          </button>
        )}
      </div>
      {confirming && (
        <p className="text-muted-foreground text-[13px]">
          This removes everything Mokaye keeps on this device, and signs you out. Your notes in the
          repository are not touched.
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive text-[13px]">
          {error}
        </p>
      )}
    </section>
  );
};
