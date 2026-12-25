/**
 * @file The web app manifest, which lets a phone or a browser install Mokaye and open it like an
 * app, with its own icon and without the browser's address bar.
 */

import type { MetadataRoute } from "next";

import { THEME_COLORS } from "@/lib/theme/appearance";

/**
 * Describes the installed app.
 * @returns The manifest, which Next.js serves as `/manifest.webmanifest`.
 */
const manifest = (): MetadataRoute.Manifest => ({
  id: "/",
  name: "Mokaye",
  short_name: "Mokaye",
  description:
    "A personal, local-first workspace whose pages are Markdown files in your own GitHub repository.",
  start_url: "/",
  scope: "/",
  display: "standalone",
  // The splash screen and title bar use one colour. Paper's light background matches its default
  // theme, and a dark or Studio theme still gets its own colour from the `theme-color` tags in the
  // layout once the page loads.
  background_color: THEME_COLORS.paper.light,
  theme_color: THEME_COLORS.paper.light,
  icons: [
    { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});

export default manifest;
