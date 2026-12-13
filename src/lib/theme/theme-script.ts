/**
 * @file The script that applies the saved theme before the first paint, so a dark-mode user does
 * not see a white flash. It runs inline in the document head, so it is written in plain
 * ES5-compatible JavaScript and kept as a string.
 */

/** The key the chosen theme (`system`, `light` or `dark`) is stored under. */
export const THEME_KEY = "mokaye:theme";

/** The key the chosen accent colour is stored under. */
export const ACCENT_KEY = "mokaye:accent";

/**
 * Inline script source. It reads the saved choices, follows the system setting when the theme is
 * `system` or unset, toggles the `dark` class and sets `data-accent` on the root element, and
 * does nothing when storage is unavailable.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)})||"system";var a=localStorage.getItem(${JSON.stringify(ACCENT_KEY)});var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);if(a)r.setAttribute("data-accent",a)}catch(e){}})();`;
