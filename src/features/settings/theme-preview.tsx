/**
 * @file A small picture of a theme, drawn with that theme's own tokens, so choosing between themes
 * shows what each one looks like rather than only naming it.
 */

/**
 * Renders a miniature screen in a theme, in light or dark values.
 * @param props - The component props.
 * @param props.theme - The theme to draw, as named in `data-theme`.
 * @param props.dark - Whether to draw its dark values.
 * @returns The picture.
 */
export const ThemePreview = ({ theme, dark }: { theme: string; dark: boolean }) => (
  <span
    aria-hidden
    data-theme={theme}
    className={`${dark ? "dark " : ""}bg-canvas text-foreground block rounded-lg p-2`}
  >
    <span className="bg-background border-border flex h-24 flex-col gap-2 rounded-md border p-3">
      <span className="text-[22px] leading-none [font-family:var(--theme-display)]">Aa</span>
      <span className="bg-muted-foreground/40 h-1.5 w-4/5 rounded-full" />
      <span className="bg-muted h-1.5 w-3/5 rounded-full" />
      <span className="bg-primary mt-auto h-4 w-10 rounded-full" />
    </span>
  </span>
);
