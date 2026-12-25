/**
 * @file The screen a signed-out visitor sees: the wordmark, one line about the app and a single
 * button that starts sign-in with GitHub. It comes back to the page that was asked for.
 */

"use client";

import { NotebookPen } from "lucide-react";
import { usePathname } from "next/navigation";

import { ButtonLink } from "@/components/ui/button/button-link";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";

/**
 * Renders the sign-in screen: the app's name, one line about it and the button that starts sign-in.
 * @returns The screen.
 */
export const SignInScreen = () => {
  const pathname = usePathname();
  const href = `/auth/login?returnTo=${encodeURIComponent(pathname)}`;

  return (
    <main className="bg-surface text-foreground fixed inset-0 flex flex-col">
      <MessagePanel
        icon={NotebookPen}
        title="Mokaye"
        actions={
          // A plain link, because sign-in is a server route that redirects to GitHub.
          <ButtonLink href={href} variant="primary">
            Sign in with GitHub
          </ButtonLink>
        }
      >
        <p>Your notes, in your own GitHub repo, on every device, offline.</p>
      </MessagePanel>
    </main>
  );
};
