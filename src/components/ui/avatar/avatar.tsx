/**
 * @file A round badge with a person's initial, for the account row. It draws the letter rather than
 * loading a picture, so it works offline and makes no request.
 */

/** The two sizes: beside a line of text, and on its own. */
export type AvatarSize = "sm" | "md";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-6 text-[11px]",
  md: "size-8 text-[13px]",
};

/**
 * Renders the first letter of a name in a circle. The badge is decorative: the name always sits
 * beside it, so it is hidden from assistive technology.
 * @param props - The component props.
 * @param props.name - The person's name or login.
 * @param props.size - How big to draw it.
 * @returns The badge.
 * @example
 * <Avatar name="example-user" />
 */
export const Avatar = ({ name, size = "sm" }: { name: string; size?: AvatarSize }) => (
  <span
    aria-hidden
    className={`bg-primary-subtle text-primary inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase ${SIZE_CLASSES[size]}`}
  >
    {Array.from(name.trim())[0] ?? "?"}
  </span>
);
