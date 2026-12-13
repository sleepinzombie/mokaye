/**
 * @file The icon iOS uses when the app is added to the home screen: the Mokaye mark at 180 by 180
 * pixels. iOS rounds the corners itself and fills any transparent area with black, so the tile
 * covers the whole image.
 */

import { renderMark } from "@/app/mark-image";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * Renders the Apple touch icon.
 * @returns The PNG image response.
 */
const AppleIcon = () => renderMark(size.width, "full-bleed");

export default AppleIcon;
