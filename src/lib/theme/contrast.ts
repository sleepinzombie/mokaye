/**
 * @file Colour contrast as WCAG defines it: the ratio of the relative luminance of two colours. It
 * reads the colour forms the theme CSS is written in, a hex colour and Tailwind's `oklch()` palette,
 * so a test can check the real tokens instead of a copy of them.
 */

/** A colour as linear light, each channel from 0 to 1. */
export type LinearRgb = [number, number, number];

/**
 * Turns an sRGB channel, from 0 to 1, into linear light.
 * @param channel - The encoded channel.
 * @returns The linear channel.
 */
const linearise = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/**
 * Keeps a channel inside what a screen can show.
 * @param channel - The channel.
 * @returns The channel from 0 to 1.
 */
const clamp = (channel: number): number => Math.min(1, Math.max(0, channel));

/**
 * Reads a colour written as a hex colour (`#rgb` or `#rrggbb`) or as `oklch(L% C H)`.
 * @param value - The colour.
 * @returns The colour as linear light.
 * @throws {Error} When the colour is written in some other form, such as a blend with transparency.
 * @example
 * parseColor("#ffffff"); // [1, 1, 1]
 */
export const parseColor = (value: string): LinearRgb => {
  const text = value.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
    const channels = [0, 2, 4].map((at) => linearise(parseInt(full.slice(at, at + 2), 16) / 255));
    return channels as LinearRgb;
  }
  const oklch = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*\)$/i.exec(text);
  if (oklch) {
    const lightness = Number(oklch[1]) / 100;
    const chroma = Number(oklch[2]);
    const hue = (Number(oklch[3]) * Math.PI) / 180;
    const a = chroma * Math.cos(hue);
    const b = chroma * Math.sin(hue);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
  }
  throw new Error(`Cannot read the colour "${value}".`);
};

/**
 * Works out the relative luminance of a colour.
 * @param color - The colour as linear light.
 * @returns The luminance, from 0 (black) to 1 (white).
 */
const luminance = (color: LinearRgb): number =>
  0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];

/**
 * Works out the contrast ratio between two colours.
 * @param first - One colour, written as `parseColor` reads it.
 * @param second - The other colour.
 * @returns The ratio, from 1 (no contrast) to 21 (black on white).
 * @example
 * contrastRatio("#000000", "#ffffff"); // 21
 */
export const contrastRatio = (first: string, second: string): number => {
  const [lighter, darker] = [luminance(parseColor(first)), luminance(parseColor(second))].sort(
    (a, b) => b - a,
  );
  return (lighter! + 0.05) / (darker! + 0.05);
};
