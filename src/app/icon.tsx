/**
 * @file The favicon shown in browser tabs: the Mokaye mark at 32 by 32 pixels.
 */

import { renderMark } from "@/app/mark-image";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/**
 * Renders the favicon.
 * @returns The PNG image response.
 */
const Icon = () => renderMark(size.width, "rounded");

export default Icon;
