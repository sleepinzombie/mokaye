/**
 * @file The screen a signed-out visitor sees: the wordmark, one line about the app and a single
 * button that starts sign-in with GitHub. It comes back to the page that was asked for.
 */

"use client";

import { usePathname } from "next/navigation";

/**
 * Renders the sign-in screen.
 * @returns The screen.
 */
export const SignInScreen = () => {
  const pathname = usePathname();
  const href = `/auth/login?returnTo=${encodeURIComponent(pathname)}`;

  return (
    <main className="bg-background text-foreground fixed inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Mokaye</h1>
      <p className="text-muted-foreground max-w-xs text-[15px]">
        Your notes, in your own GitHub repo, on every device, offline.
      </p>
      {/* A plain link, because sign-in is a server route that redirects to GitHub. */}
      <a
        href={href}
        className="bg-primary text-primary-foreground hover:bg-primary-hover flex h-11 items-center rounded-md px-5 text-[15px] font-medium"
      >
        Sign in with GitHub
      </a>
    </main>
  );
};
