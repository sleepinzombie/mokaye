/**
 * @file Draws the Mokaye mark, a terracotta tile with a paper-coloured "M", as a PNG. The favicon, the Apple touch
 * icon and the icons in the web app manifest all call it, so the mark is defined in one place.
 */

import { ImageResponse } from "next/og";

// These images are rendered on the server without any stylesheet, so the design tokens are out of
// reach here. The values are Paper's: terracotta 600, which is its `--primary` in light mode, and its
// `--primary-foreground`. `mark-image.test.ts` fails if they drift from the CSS.
export const MARK_COLORS = { tile: "#a14420", glyph: "#fff9f2" } as const;

/** How the mark is cropped, which depends on where the image is shown. */
export type MarkShape = "rounded" | "full-bleed" | "maskable";

// The shares of the tile, as percentages, that each shape uses. A maskable icon is cropped to a
// circle or a squircle by the operating system, so its glyph stays inside the central 60% safe
// zone that the specification guarantees will remain visible.
const GLYPH_SCALE: Record<MarkShape, number> = {
  rounded: 100,
  "full-bleed": 90,
  maskable: 60,
};

/**
 * Renders the mark as a PNG.
 * @param size - The width and height of the image in pixels.
 * @param shape - `rounded` for a tab icon with rounded corners, `full-bleed` for an icon the
 * system masks itself (the Apple touch icon), or `maskable` for a manifest icon with a safe zone.
 * @returns The image response, which the icon routes return as is.
 * @example
 * renderMark(192, "rounded");
 */
export const renderMark = (size: number, shape: MarkShape) =>
  new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: MARK_COLORS.tile,
        borderRadius: shape === "rounded" ? "22%" : 0,
      }}
    >
      <svg width={`${GLYPH_SCALE[shape]}%`} height={`${GLYPH_SCALE[shape]}%`} viewBox="0 0 100 100">
        <polyline
          points="27,71 27,30 50,56 73,30 73,71"
          fill="none"
          stroke={MARK_COLORS.glyph}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>,
    { width: size, height: size },
  );
