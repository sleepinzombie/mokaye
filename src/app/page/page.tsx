/**
 * @file The route of a page. It is one address for all of them, with the page's id after the question mark, so the
 * service worker needs one kept copy to open any page offline.
 */

import { PagesScreen } from "@/features/pages/pages-screen";

/**
 * Renders the page the address asks for.
 * @returns The pages screen.
 */
const Page = () => <PagesScreen />;

export default Page;
