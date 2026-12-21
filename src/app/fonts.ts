/**
 * @file The fonts the app loads, self-hosted by `next/font` so no request leaves the app's own origin.
 *
 * Geist Sans (every control) and Geist Serif (titles in Paper) are preloaded, because the first paint
 * uses them, and only their one variable file each. Newsreader, the writing font in Paper, is only drawn once the editor is up, and Geist
 * Mono only when code is shown, so neither is preloaded: they load when a page first needs them, and
 * their fallbacks are sized to match so the swap does not move the text. Geist Serif has a single
 * weight and no italic, so it is used only for titles, where there is no bold or italic to fake.
 */

import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";

/**
 * Geist Serif, declared here instead of imported from the package. The package declares five serif
 * families in one module, and importing it preloads every one of them (about 230 KB), where only this
 * file is used.
 */
const geistSerif = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-serif/GeistSerifVF.woff2",
  variable: "--font-geist-serif",
  weight: "400",
  display: "swap",
  fallback: ["Times New Roman", "Times", "serif"],
  adjustFontFallback: "Times New Roman",
});

/** Newsreader, a reading serif with real bold and italic, from the `@fontsource-variable` package. */
const newsreader = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

/** Geist Mono, declared here instead of imported from the package so that it is not preloaded. */
const geistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  adjustFontFallback: false,
});

/** The classes that set every font variable, put on the `<html>` element. */
export const FONT_CLASSES = [
  GeistSans.variable,
  geistSerif.variable,
  newsreader.variable,
  geistMono.variable,
].join(" ");
