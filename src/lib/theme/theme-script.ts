/**
 * @file The script that applies the saved appearance before the first paint, so a dark-mode user does
 * not see a white flash and a Studio user does not see Paper first. It runs inline in the document
 * head, so it is plain ES5-compatible JavaScript kept as a string, built from the constants in
 * `appearance.ts` so it knows the same modes, themes, accents and defaults as `resolveAppearance`.
 */

import {
  ACCENTS,
  ACCENT_KEY,
  DEFAULT_ACCENT,
  DEFAULT_THEME,
  DEFAULT_WIDTH,
  MODES,
  MODE_KEY,
  THEMES,
  THEME_COLORS,
  THEME_KEY,
  WIDTHS,
  WIDTH_KEY,
} from "@/lib/theme/appearance";

/** The characters that must not appear as they are in JSON inside an inline script, and their escapes. */
const SCRIPT_ESCAPES: Record<string, string> = {
  "<": "\\u003C",
  ">": "\\u003E",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * Writes a value as JSON that is safe to put inside an inline script. `JSON.stringify` leaves `<` and `>`
 * as they are, so a value containing `</script>` would end the script early, and the two line separators
 * end a string literal in older engines. They are written as `\uXXXX` escapes instead, which a JSON
 * parser and a JavaScript string both read back as the same character.
 * @param value - The value to write.
 * @returns The JSON text.
 * @example
 * toScriptJson({ a: "</script>" }); // '{"a":"\\u003C/script\\u003E"}'
 */
export const toScriptJson = (value: unknown): string =>
  JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => SCRIPT_ESCAPES[character]!);

/** What the script needs to know, written into it as JSON. */
const CONFIG = toScriptJson({
  keys: { mode: MODE_KEY, theme: THEME_KEY, accent: ACCENT_KEY, width: WIDTH_KEY },
  modes: MODES,
  themes: THEMES,
  accents: ACCENTS,
  widths: WIDTHS,
  defaultWidth: DEFAULT_WIDTH,
  defaultTheme: DEFAULT_THEME,
  defaultAccent: DEFAULT_ACCENT,
  colors: THEME_COLORS,
});

/**
 * Inline script source. It reads the saved choices (each read on its own, so storage that fails for
 * one still gives the defaults), follows the system setting in `system` mode, toggles the `dark`
 * class, sets `data-theme`, `data-accent` and `data-width` on the root element, and sets the colour of the
 * `theme-color` tags to the theme's background. Anything that throws leaves the page as it is.
 */
export const THEME_SCRIPT = `(function(){try{var C=${CONFIG};function g(k){try{return localStorage.getItem(k)}catch(e){return null}}var m=g(C.keys.mode),t=g(C.keys.theme),a=g(C.keys.accent),w=g(C.keys.width);if(C.modes.indexOf(m)<0)m="system";if(C.themes.indexOf(t)<0)t=C.defaultTheme;if(C.accents.indexOf(a)<0)a=C.defaultAccent[t];if(C.widths.indexOf(w)<0)w=C.defaultWidth;var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.setAttribute("data-theme",t);r.setAttribute("data-accent",a);r.setAttribute("data-width",w);var c=C.colors[t][d?"dark":"light"],s=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<s.length;i++)s[i].setAttribute("content",c)}catch(e){}})();`;
