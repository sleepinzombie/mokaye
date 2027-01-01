/**
 * @file The path to the screen at the left of the top bar. The last part is the screen's heading and the
 * earlier ones are the places above it.
 */

import { ChevronLeft } from "lucide-react";

import { AppLink } from "@/components/shell/app-link";

/**
 * Renders the breadcrumb.
 * @param props - The component props.
 * @param props.breadcrumb - The path to this page, ending with its title.
 * @param props.back - The address of the place above this page. It makes that place a link, and on a phone only
 * that link is shown, so the screen must show its title itself.
 * @returns The breadcrumb.
 */
export const Breadcrumb = ({
  breadcrumb,
  back,
}: {
  breadcrumb: readonly string[];
  back?: string;
}) => {
  const title = breadcrumb.at(-1);
  const parents = breadcrumb.slice(0, -1);

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-baseline gap-1.5">
      {back && (
        <AppLink
          href={back}
          className="text-muted-foreground hover:text-foreground -ml-2 flex min-h-11 items-center gap-1 px-2 text-[14px] lg:hidden"
        >
          <ChevronLeft aria-hidden size={18} strokeWidth={1.75} />
          {parents.at(-1)}
        </AppLink>
      )}
      {parents.map((parent, index) => (
        <span
          key={parent}
          className={`text-muted-foreground items-baseline gap-1.5 text-[14px] ${back ? "hidden lg:flex" : "flex"}`}
        >
          {back && index === parents.length - 1 ? (
            <AppLink href={back} className="hover:text-foreground">
              {parent}
            </AppLink>
          ) : (
            parent
          )}
          <span aria-hidden>/</span>
        </span>
      ))}
      <h1
        className={`truncate text-[15px] font-semibold tracking-tight ${back ? "max-lg:sr-only" : ""}`}
      >
        {title}
      </h1>
    </nav>
  );
};
