/**
 * @file The root layout: fonts, the pre-paint theme script, the viewport settings a phone needs and
 * the app shell every screen sits in.
 */

import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { AppShell } from "@/components/shell/app-shell";
import { THEME_SCRIPT } from "@/lib/theme/theme-script";

import "./globals.css";

export const metadata: Metadata = {
  title: "Mokaye",
  description:
    "A personal, local-first workspace whose pages are Markdown files in your own GitHub repository.",
};

// `viewport-fit=cover` lets the shell draw under the notch and home indicator and pad itself with
// the safe-area insets. `interactive-widget` makes Chrome on Android resize the layout for the
// keyboard, which matches what the shell does by hand on iOS.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

/**
 * Wraps every screen in the document and the app shell.
 * @param props - The component props.
 * @param props.children - The screen being shown.
 * @returns The root element tree.
 */
const RootLayout = ({ children }: Readonly<{ children: React.ReactNode }>) => (
  <html
    lang="en"
    suppressHydrationWarning
    className={`${GeistSans.variable} ${GeistMono.variable}`}
  >
    <head>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
    </head>
    <body>
      <AppShell>{children}</AppShell>
    </body>
  </html>
);

export default RootLayout;
