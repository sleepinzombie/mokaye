# Design: themes, tokens and how they combine

The look of the app is a set of CSS custom properties (tokens) on the `<html>` element. A theme, a colour mode and an
accent each set their own tokens and nothing else, so any combination works. Components use only the tokens, through
Tailwind utilities such as `bg-background`, `text-muted-foreground` and `bg-primary`, and never name a colour.

## Principles

These are what the rest of this guide follows, and what a new screen is checked against.

1. **The page is the interface.** Chrome is quiet and steps back while someone writes. Paper sets the
   writing in a reading serif and keeps every control in the sans ([Fonts](#fonts), [The editor](#the-editor)).
2. **One accent, used sparingly.** The accent marks only what can be used or is current: primary buttons, links, the focus
   ring, the selection, checked boxes and the active destination. Everything else is neutral. Any accent works with any
   theme ([The three layers](#the-three-layers)).
3. **Hierarchy through type and space, not boxes.** Size, weight and spacing say what matters before a border or a shadow
   does. Where a box is needed it is a hairline or a soft panel, and it comes from a shared component
   ([Shared components](#shared-components)).
4. **The phone is first-class.** Touch targets are at least 44px on a phone, the toolbar and the block menu sit above the
   keyboard, the shell never scrolls the page, and nothing relies on hover ([The shell](#the-shell),
   [The block menu](#the-block-menu)).
5. **Calm motion.** Movement explains a change and is short, 120ms for a press, 180ms for a menu, 260ms for a sheet, on one
   easing. It stops for anyone who asks for less. The durations are tokens in `src/app/globals.css`.
6. **Instant.** Screens read the copy on the device and never wait for the network, so there is nothing to show a spinner
   for after the first download. A control that does work shows it without moving the page.
7. **Accessible and fast, by measurement.** Text meets 4.5:1 and controls 3:1 in every theme, mode and accent, every screen
   is checked with axe-core and the Tab key, and every page has a size budget
   ([Contrast](#contrast), [performance-and-accessibility.md](performance-and-accessibility.md)).

## The three layers

| Layer | Set by | Sets | Values |
| --- | --- | --- | --- |
| Theme | `data-theme` on `<html>` | The neutrals (backgrounds, text, borders), the fonts, the body size and the texture. | `paper` (the default), `studio` |
| Mode | the `dark` class on `<html>` | The dark version of the theme that is on. | present or absent |
| Accent | `data-accent` on `<html>` | Only the `--accent-*` scale, which feeds `--primary`, `--ring` and `--primary-subtle`. | `terracotta`, `indigo`, `blue`, `emerald`, `graphite` |

Each theme has its own default accent: terracotta for Paper and indigo for Studio. It applies until the owner chooses
one, and a chosen accent stays when the theme changes.

| File | Holds |
| --- | --- |
| `src/app/globals.css` | The base: motion tokens, the mapping of tokens to Tailwind utilities, the display face for `h1`, the texture, focus rings and reduced motion. |
| `src/app/themes/paper.css`, `studio.css` | One theme each, in a light block and a dark block. Studio sets every token Paper sets, because Paper's values apply underneath. |
| `src/app/themes/accents.css` | The accent scales. |
| `src/app/fonts.ts` | The fonts and their CSS variables. |
| `src/lib/theme/appearance.ts` | The names (`MODES`, `THEMES`, `ACCENTS`), the defaults, the storage keys and `resolveAppearance`. |
| `src/lib/theme/theme-script.ts` | The inline script that applies the saved choice before the first paint. |

## Tokens

| Token | Meaning |
| --- | --- |
| `--background` | The surface content sits on: the page, and a phone's whole screen. |
| `--surface`, `--canvas` | The surface around the content: the sidebar, and later the canvas behind the content panel. |
| `--foreground` | Body text. |
| `--muted`, `--muted-foreground` | A quiet surface (a progress track) and quiet text (captions, dates, counts). |
| `--accent`, `--accent-foreground` | The hover surface and its text. This is the shadcn naming; the brand colour is `--primary`. |
| `--border`, `--input` | Hairlines and field edges, as a blend with transparency, so they suit any surface. |
| `--control-border` | The outline that shows a control (a checkbox ring, a field border): a plain colour, at least 3:1. |
| `--primary`, `--primary-hover`, `--primary-foreground`, `--primary-subtle` | The brand colour, its hover, text on it and its tint. |
| `--ring` | The focus ring. |
| `--destructive`, `--success`, `--warning` | Status colours, used as text. |
| `--popover` | Floating surfaces. |
| `--theme-display`, `--theme-body` | The font stacks for titles and for writing. |
| `--theme-body-size`, `--theme-body-leading`, `--theme-heading-weight` | The editor's text size, its line height and the weight of its headings. |
| `--shadow-panel`, `--grain`, `--radius`, `--radius-panel` | Elevation, the texture, and the corner radii. |
| `--ease-standard`, `--duration-fast`, `--duration-base`, `--duration-slow` | Motion: 120 ms for hovers and presses, 180 ms for menus, 260 ms for sheets. |

## Fonts

| Font | Used for | Loaded |
| --- | --- | --- |
| Geist Sans | Every control, list, table and form, and all text in Studio. | Preloaded. |
| Geist Serif | Titles in Paper. It has one weight and no italic, so it is only used where no bold or italic occurs (`font-synthesis: none`). | Preloaded. |
| Newsreader | Writing in Paper: the editor's body text, with real bold and italic. | When a page first draws it. |
| Geist Mono | Code and identifiers. | When a page first draws it. |

Geist Serif and Geist Mono are declared in `fonts.ts` instead of imported from the `geist` package, because the package
declares several families per module and importing it preloads all of them (five serif files, about 230 KB).
Newsreader comes from the `@fontsource-variable/newsreader` package (OFL). All four are self-hosted by `next/font`,
with fallbacks sized to match so a swap does not move the text.

## How a choice reaches the screen

Four values are kept per device in local storage: `mokaye:theme` (the mode: `system`, `light` or `dark`),
`mokaye:theme-name` (`paper` or `studio`), `mokaye:accent` and `mokaye:width` (`comfortable`, `wide` or `full`). The inline script in the document head reads them
before the first paint, follows the system's setting in `system` mode, and sets the class and the two attributes. It
also sets the colour of the `theme-color` tags, which the phone's status bar takes, to the theme's `--background`.

`resolveAppearance` does the same in code, and a test runs the script against it for every combination of saved
values, including values the app does not know, so the two cannot drift apart. A value that is missing or not one the
app knows falls back to its default.

Settings changes the choices live, and `AppearanceSync` in the root layout keeps every screen in step with them, so a tab
that is on the editor follows a change made in Settings or in another tab. `useAppearance` (in `src/hooks`) reads the four keys through
`lib/theme/appearance-store.ts`, saves a choice, and calls `applyAppearance`, which sets the same class, attributes and
`theme-color` tags as the script. It listens for the `storage` event so another open tab follows, and for the system's
`prefers-color-scheme` so `system` mode follows the operating system while the app is open. A choice of accent is kept
as it is when the theme changes; until one is chosen the accent is the theme's own. Transitions are switched off for
the frames in which the attributes change (`data-theme-switching` on the root), so every colour changes together.
Signing out and wiping the device clears local storage, so the next load shows Paper with its own accent.

## Contrast

Every text token must reach 4.5:1 against each surface it is drawn on, and the outlines that show a control (the
control border and the focus ring) 3:1, as WCAG 2.2 level AA asks. `src/app/themes/themes.test.ts` checks this for
every theme, mode and accent, by reading the real CSS and resolving it the way the browser would, so a change to a
token that breaks it fails the tests. That is why the text tokens are plain colours: a blend with transparency cannot
be checked, so borders and tints are not text.

Tokens that carry text should be darkened until the test passes, not the test loosened. `bun run a11y` then checks the
rendered screens (axe-core and a walk with the Tab key) in all four variants.

## Adding an accent or a theme

An accent is one more block in `accents.css` that sets `--accent-50`, `-300`, `-400`, `-500`, `-600` and `-700`, and
one more name in `ACCENTS` in `appearance.ts`. The contrast test then covers it with every theme and mode.

A theme is a light block and a dark block in a new file under `src/app/themes`, imported by `globals.css`, setting every
token Paper sets; one more name in `THEMES`; its default accent in `DEFAULT_ACCENT`; and its background colours in
`THEME_COLORS`. Nothing in a component changes.

## Shared components

Screens never style a control themselves. They use the components in `src/components/ui`, one folder per component
(`button/`, `card/` and so on) holding the component, its small helpers and, when it has behaviour worth testing, its
test. Every colour, radius and duration comes from the tokens above, so a theme or accent change reaches them all.

| Component    | Use it for                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| `Button`     | Any action. Variants primary, secondary, ghost, danger; `busy` shows a spinner and keeps the label's width. |
| `ButtonLink` | A link that looks like a button; `external` opens a new tab and says so to screen readers.                  |
| `IconButton` | An icon with no text. It requires a `label`, which becomes its accessible name and tooltip.                 |
| `Card`       | A raised panel; `CardHeader` adds a title and an optional action.                                           |
| `Section`    | A headed group of content, flat or inside a card, labelled by its heading.                                  |
| `Row`        | One line of a list: a label, an optional description and a trailing control.                                |
| `RowLink`    | One line of a list that opens something: an icon or emoji, a label, an optional state and a quiet value.    |
| `TitleField` | The large field that holds a page's title. It wraps, and Enter moves on to the text.                        |
| `TextField`  | A short line of text to type, with its name above and an optional hint below. |
| `Sheet`      | A panel over the screen, from the bottom on a phone and at the top right from `lg`. It is a native modal dialog; `bun run screenshots sync-panel` shows it. |
| `Avatar`     | A round badge with a person's initial, for the account row. It draws the letter and makes no request.      |
| `Toolbar`    | A row of controls that is one tab stop; arrow keys, Home and End move between them. `keepFocus` stops a press from taking focus, so an open keyboard stays open. |
| `SegmentedControl` | A choice of one among a few short options, drawn as segments. A group of native radio buttons. |
| `ChoiceCard` | A card that is one choice in a group, with a preview above its title. A native radio button. |
| `Swatch`     | One colour in a group of colours to choose from. A native radio button, named in words. |
| `MessagePanel` | The one card for a screen that fills the window: an icon, a title, words and stacked actions. Sign-in, every setup step, the errors and the offline page use it. |
| `Steps`      | Numbered steps showing where someone is in a short sequence; the current one is marked for assistive technology. |
| `ProgressBar` | A named progress bar, with a value when it is known and an indeterminate bar when it is not. |
| `Toast`      | What was just done, with a button to take it back and one to put it away. It stays until then. |
| `DateField`  | A date, picked with the device's own picker or typed. A typed one is taken on Enter or on leaving.       |
| `TextArea`   | A few lines of text, named for screen readers. In a sheet it takes the focus.                              |
| `Chip`       | A small status label: neutral, accent, success, warning or danger.                                          |
| `Notice`     | A message in context. Danger notices are announced at once (`role="alert"`), the rest politely.             |

A raw `<button>` outside `src/components/ui` fails lint, so new controls start from `Button` or `IconButton`. The
ten data colours for database tags are left out until databases exist. `bun run screenshots components` renders
every component and state in all four variants.

## A page

The title sits above the text in the same column and scrolls with it (`TitleField`, in the editor's `header`). It is there
before the editor has loaded, so a new page can be named at once. The formatting toolbar shows only while the cursor is in
the text.

A page with an icon shows it above the title, and pressing it changes it.

The **⋯** button in the top bar opens the page's menu in a `Sheet`: **Add to favourites**
or **Remove from favourites**, **Add icon** or **Change icon**, **Add subpage**,
**Move to…**, **Move up**, **Move down**, **Show source** and **Move to Trash**. An action that cannot be used is disabled: moving a page
with no sibling that way, placing a page that is not stored yet, and changing a page whose front matter is broken. The
icon choice takes an emoji typed or pasted from the device's keyboard, offers a few, and removes the icon; no emoji
picker is downloaded. **Move to…** lists, with a search field, **Top level** and every page except this one and those
under it. **Show source** shows the whole file, front matter included, which is also where broken front matter is fixed:
until then the title is read only and a notice says why.

**Publish** appears in the top bar only when the page has changes GitHub does not have, and **Publish all (n)** on the list
only when something waits. The state is always in words, "Not published", never colour alone. A publish that does not happen
says why under the top bar, and that the edits are safe. Publishing a page under one that was never published asks first:
**Publish both**, or **Only this page**, which other devices show at the top level until its parent arrives.

A page where two devices changed the same words is marked "Needs a choice" in the page list, in place of "Not published",
and says so under its title, with **Choose**. That opens a `Sheet` with a
card per place: each version with its device and time, **Keep this one**, and **Keep both**. In the text itself the marker
comments are drawn as short labels, and the versions stay editable. An update the editor cannot take in place, such as
markers appearing in a table, opens the editor again from the text.

## Library

The pages show as a tree, in the Library and, from `lg`, in the sidebar. Each level is a list inside its page's row, with
a button before the link to fold it, which the device remembers. A list without subpages keeps no room for the buttons.
The sidebar's tree is downloaded only on a screen wide enough to have a sidebar.

Favourite pages are also listed flat above the tree, under **Favourites**, with the tree then headed **All pages**. With
no favourite there are no headings.

**Move to Trash** goes back to the Library, where a `Toast` offers **Undo** until it is put away. A **Trash** link with a
count shows under the list and in the sidebar while the Trash holds anything. The Trash lists each page with when it was
moved, how many subpages it has, and **Restore**, and marks a page that the next **Publish all** will delete. A bin button deletes a page for good, after a `Sheet` that
names it, its subpages and anything unpublished that would be lost. It needs a connection. A page that is open while in the Trash says so under its title, with **Restore**.

## Today

The app opens on **Today**, at `/`, and the Library is at `/library`. **Today** shows the day's journal: the date as its heading, which cannot be edited, and the editor under it. The top bar
has **Publish** when the day has changes GitHub does not have, and a button to show the source. A day has no page menu.

Under the date are the previous day, a `DateField` and the next day. Another day than today is headed **Journal** in the
top bar, has a **Today** button and has its own address. The control used to move keeps the focus. While it is on today,
the screen moves on at midnight; if the cursor is in the text, once it leaves.

## Capture

A round **+** in the middle of the phone's bottom bar, **Capture** at the top of the sidebar and `⌘⇧I` open a sheet with
one field and **Save to**: **Inbox**, chosen each time, or **Today**, where the note goes to the end of the day under the
time. **Save**, or `⌘Enter`, saves, and **Saved to Inbox** or **Added to today** offers **Undo** until it is put away.
What is typed stays in the sheet until it is saved. A sheet sits above the on-screen keyboard.

## Inbox

**Inbox**, at `/inbox`, lists the notes not filed yet, newest first, two lines each with when it was captured. Its links
in the bottom bar and the sidebar show how many there are. A note opens in the editor, at `/inbox?id=`, under **Inbox**
in the top bar. The bin on a row or on an open note deletes it without the Trash, and **Note deleted** offers **Undo**.

## Sync status

Every top bar ends with a pill saying where the edits are, the most pressing first: Publishing, Sign in, Offline with a
count, Needs attention, N unpublished, or Published. It opens a `Sheet` with any problem and what to do about it, the
pages not published, **Publish all**, when this device last published and checked, and the device's name.

A phone's top bar has no room for everything, so below `lg` the pill is an icon and a count, with the words kept for
screen readers, the list leaves **Publish all** to the sheet and a page leaves "Not published" to its **Publish** button.

When a change has waited more than a day, opening the app says so once, above the bottom bar.

## The editor

`src/components/editor/editor.css` maps Crepe's colour variables to the tokens above and styles the blocks: headings in the
theme's display font, checklists with the accent on a checked box, a quote with one accent rule, code on the `--muted`
surface and tables with rules between rows and no box. Code blocks are coloured by `code-theme.ts` from the same tokens
(`--primary`, `--success`, `--warning`, `--muted-foreground`), so the contrast test covers them and an accent change
reaches them. Nothing here touches the serializer, so an unedited page still comes back byte for byte.
The formatting toolbar is the `Toolbar` component with an `IconButton` per action, and the actions in
`components/editor/commands/actions.ts` carry a Lucide icon instead of a glyph.

## The mark

The favicon, the Apple touch icon and the three manifest icons are drawn by `src/app/mark-image.tsx`: a terracotta tile
with an "M" in Paper's text-on-accent colour. The image renderer cannot read the stylesheet, so the two colours are
written there, and `mark-image.test.ts` fails if they stop matching Paper's terracotta and `--primary-foreground`. The
manifest's background and theme colours are Paper's light background, and the `theme-color` tags in the layout carry
Paper's light and dark backgrounds until the script sets the ones for the chosen theme.

## The block menu

The menu that opens when `/` is typed on an empty line is drawn by our own component, through Crepe's `renderMenu`
hook, so Crepe still decides when it opens, where it sits, which blocks match what was typed and what choosing one does.
The blocks, the commands and the serializer are Crepe's and have not changed, apart from showing Heading 1 to 3 and
leaving out Heading 4 to 6, Image and Math, which the app has no use for yet. The files are in
`src/components/editor/block-menu`: `block-items.ts` says how each block is shown (a Lucide icon, a line about it, its
Markdown shortcut, its section) and arranges Crepe's blocks into the Text, Lists and Advanced sections, `use-menu-keys.ts`
handles the keyboard, and `slash-menu.tsx` and the small components beside it draw the filter row, the list, the section
chips and the key hints.

- Typing narrows the list: the text after the slash is in the page, and the filter row only shows it. Focus stays in the
  editor, so a press on a row never takes it, and an open phone keyboard stays open.
- The keys are the arrows (which wrap), Home, End, Return to insert and Escape to close. They are handled on the window
  while the menu is open, before the editor sees them.
- For assistive technology the editor is a `textbox`, and while the menu is open it names the list with `aria-controls`
  and the selected block with `aria-activedescendant`. The list is a `listbox` of `option`s, and a status line says how
  many blocks match.
- From `lg` it is a popover next to the line, with the keyboard hints at the bottom. Below that it is a sheet along the
  bottom of the editor's frame, above the toolbar and so above the keyboard, with chips that jump between sections.
- The code block's language picker and Copy button and the link pop-ups take the same surface, fonts and focus ring in
  `src/components/editor/popups.css`. The two small controls on a code block are always shown, because a phone has no hover.
  Crepe marks the picker's rows as list items inside a listbox, so `accessibility.ts` marks them as options and names the
  list.
- `bun run screenshots editor-menu editor-menu-filtered editor-menu-phone editor-language-picker` opens each of them.

## Content width

`data-width` on the root element (`comfortable`, `wide` or `full`) sets tokens in `globals.css`. `--content-max` is the
column the editor's text sits in: 720px, 1040px or the whole panel, so Full simply lets the lines run. Settings is a
form, which does not stretch the same way, because a label at one edge and its value a thousand pixels away on the
other cannot be read across. It is one column below the `xl` breakpoint and two from there (Appearance on the left, then
Repository, Account and the Danger zone), and `--form-col-max` sets how wide each column may be: 36rem, 44rem, or an
equal share of the panel in Full. Screens read the tokens and never name a width. Comfortable is what the app looked
like before the setting existed, apart from Settings using the two columns on a wide screen. A phone is one column as
wide as its screen in all three. The setup, sign-in and error cards (`MessagePanel`) keep their own width, because a
card stretched across a monitor is not easier to read.

## The shell

`components/shell` is the frame around every screen. It is as tall as the visible area and never scrolls itself; each
screen scrolls inside it. Phones show the screen full bleed above a bottom bar. From the `lg` breakpoint the screen sits
in a raised panel (`--radius-panel`, `--shadow-panel`) on the darker `--canvas`, and the sidebar sits on the canvas.

- Only destinations that have a route appear in `nav-items.ts`, so neither bar shows something that cannot be opened.
  Add a destination there when its route exists. The capture button joins the bottom bar with capture.
- `TopBar` has three slots: a breadcrumb whose last item is the page's one `h1`, a status, and actions. A screen renders
  its own, because what fills the slots belongs to the screen. With `back`, the place above is a link, and a phone shows
  only that link and keeps the title for screen readers, because the screen shows it in full right below.
- `AppLink` links between screens. Between the page list and a page it only changes the address.
- A "Skip to content" link comes first in the tab order, and a focused control keeps `4rem` of scroll margin so it is
  never hidden behind a bar.

## Seeing every variant

`bun run screenshots <view...> --out <folder>` renders each view in Paper and Studio, each in light and dark, from
made-up content, and names the files `<view>-<theme>-<mode>.png`. `bun run a11y` and `bun run perf` are described in
[performance-and-accessibility.md](performance-and-accessibility.md).
