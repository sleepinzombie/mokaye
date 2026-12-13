/**
 * @file The larger icons the web app manifest points at. They are separate from `icon.tsx` because
 * that file's images become `<link rel="icon">` tags, which is not wanted for a 512 pixel or a
 * maskable image.
 */

import { renderMark, type MarkShape } from "@/app/mark-image";

/** The icons this route serves, by name: their size in pixels and how they are cropped. */
const ICONS: Record<string, { size: number; shape: MarkShape }> = {
  "192": { size: 192, shape: "rounded" },
  "512": { size: 512, shape: "rounded" },
  maskable: { size: 512, shape: "maskable" },
};

/**
 * Lists the icon names, so every icon is built when the app is.
 * @returns One parameter object per icon.
 */
export const generateStaticParams = () => Object.keys(ICONS).map((name) => ({ name }));

/**
 * Serves one manifest icon.
 * @param _request - The request, which is not used.
 * @param context - The route context.
 * @param context.params - Holds the icon's `name`.
 * @returns The PNG image, or a 404 response for a name that is not an icon.
 */
export const GET = async (_request: Request, { params }: { params: Promise<{ name: string }> }) => {
  const icon = ICONS[(await params).name];
  return icon ? renderMark(icon.size, icon.shape) : new Response(null, { status: 404 });
};
