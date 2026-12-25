/**
 * @file The root layout: fonts, the pre-paint theme script, the viewport settings a phone needs and
 * the app shell every screen sits in.
 */

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";

import { AppearanceSync } from "@/components/shell/appearance-sync";
import { AuthGate } from "@/components/shell/auth-gate";
import { AppShell } from "@/components/shell/app-shell";
import { FONT_CLASSES } from "@/app/fonts";
import { RepoGate } from "@/features/repo-setup/repo-gate";
import { THEME_COLORS } from "@/lib/theme/appearance";
import { THEME_SCRIPT } from "@/lib/theme/theme-script";

import "./globals.css";

export const metadata: Metadata = {
  title: "Mokaye",
  description:
    "A personal, local-first workspace whose pages are Markdown files in your own GitHub repository.",
};

// `viewport-fit=cover` lets the shell draw under the notch and home indicator and pad itself with
// the safe-area insets. `interactive-widget` makes Chrome on Android resize the layout for the
// keyboard, which matches what the shell does by hand on iOS. The theme colours are Paper's, the
// default; the inline script sets them again for the theme and mode a device has chosen.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.paper.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.paper.dark },
  ],
};

/**
 * Wraps every screen in the document and the app shell. Reading the request's nonce makes every
 * page render per request, which is what lets the Content Security Policy carry a fresh nonce.
 * @param props - The component props.
 * @param props.children - The screen being shown.
 * @returns The root element tree.
 */
const RootLayout = async ({ children }: Readonly<{ children: React.ReactNode }>) => {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning className={FONT_CLASSES}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppearanceSync />
        <AuthGate>
          <AppShell>
            <RepoGate appSlug={process.env.GITHUB_APP_SLUG}>{children}</RepoGate>
          </AppShell>
        </AuthGate>
      </body>
    </html>
  );
};

export default RootLayout;
