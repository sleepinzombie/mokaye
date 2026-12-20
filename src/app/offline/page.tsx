/**
 * @file The page shown, while the browser is offline, for an address that was never opened on this
 * device. It is kept with the app, so it opens with no network.
 */

import Link from "next/link";

/**
 * Renders the offline page.
 * @returns The page.
 */
const Page = () => (
  <section className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
    <h1 className="text-lg font-semibold">This page is not available offline</h1>
    <p className="text-muted-foreground max-w-sm text-[15px]">
      It has not been opened on this device yet. Go back to Today, or try again when you are online.
    </p>
    <Link
      href="/"
      className="bg-primary text-primary-foreground hover:bg-primary-hover flex h-11 items-center rounded-md px-5 text-[15px] font-medium"
    >
      Back to Today
    </Link>
  </section>
);

export default Page;
