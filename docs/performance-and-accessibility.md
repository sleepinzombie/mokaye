# Performance and accessibility checks

Two runs measure the built app in headless Chrome so that a change which makes it heavier, slower or harder to use
shows in the pull request that makes it: `bun run perf` and `bun run a11y`. Both need a build (`bun run build`) and
Chrome (`CHROME_PATH` when it is not in a usual place), need no secret, and run in CI after the offline check.

## `bun run perf`

It starts the built app with made-up settings and opens five pages as a first visit, each in a fresh browser
profile with nothing cached, with the processor slowed four times and a slow mobile network (150 ms round trips,
1.6 Mbit/s down, 750 kbit/s up):

| Page | How it is reached | What shows it is ready |
| --- | --- | --- |
| `sign-in` | Signed out, at `/`. | The sign-in link. |
| `today` | Signed in, at `/`, on a day with nothing written yet. | The editor. |
| `pages` | Signed in, at `/library`, with 201 made-up pages on the device. | A page in the list. |
| `editor` | Signed in, at `/page?id=…`, with a long made-up page. | The editor. |
| `settings` | Signed in, at `/settings`. | The Account heading. |

The signed-in pages need no GitHub: sign-in is faked in the browser and the device is given a followed repository
whose first download has finished, written into the browser's storage before the page opens. That is done from the
web app manifest's address, which runs none of the app's code, so it does not register the service worker or warm
a cache. `scripts/lib/fake-session.mjs` holds both; if the shape of the local store changes, the editor and Settings
stop appearing and the run says what the page showed instead.

For each page it records:

- **Bytes, by kind.** JavaScript and CSS gzipped by the run itself, so the number is exact and does not depend on
  how the server compresses; fonts as served. Each address counts once.
- **LCP, layout shift and blocking time**, from performance observers placed in the page before any of the app's
  code runs. Blocking time is what each task over 50 ms spent past its first 50 ms, added up.
- **Typing**, on the editor only: 44 keys typed at the end of the long page, 60 ms apart, each measured from the key
  event to just after the next frame is drawn. The long page (`scripts/perf/long-page.mjs`) is the same on every run:
  150 sections of headings, paragraphs with bold and italic words, lists and checklists, and no code.

Each page is measured three times and the median kept (`--runs` changes that). CI measures once, because a size is the same on every run and only sizes fail the job, which takes the run from about 63 seconds to about 23 on a laptop; the run prints how long each page took. The run prints a table with each
number's change from the baseline and, in CI, adds it to the job summary.

### Budgets and the baseline

The sizes are compared with `scripts/perf/budgets.json` (in kilobytes of 1,024 bytes), and the run fails when one is
over. The times are never compared with a limit: they vary from run to run and from machine to machine, so they are
reported beside the baseline for a person to judge, and a change that matters for speed is also tried on a phone.

`scripts/perf/baseline.json` holds the numbers last recorded with `bun run perf --write-baseline`. Recording it, or
changing a budget, is done on purpose, in a commit that says why.

The first baseline, recorded on a laptop:

| Page | JavaScript | CSS | Fonts | LCP | Layout shift | Typing p50 / p95 |
| --- | --- | --- | --- | --- | --- | --- |
| sign-in | 221.5 KB | 5.5 KB | 137.7 KB | 2.4 s | 0 | |
| editor | 695.2 KB | 16.7 KB | 137.7 KB | 5.7 s | 0 | 18 / 29 ms |
| settings | 221.3 KB | 5.5 KB | 137.7 KB | 2.3 s | 0.027 | |

The budgets are that baseline with room to grow: 5 KB more JavaScript on the sign-in and Settings pages and 10 KB
on the editor, whose own chunk is part of its number; CSS under 15 KB, or its baseline plus 10 KB on the editor, where
Milkdown's stylesheet is about 11 KB; and fonts under 220 KB, or 300 KB on the editor, which can also fetch italic
and monospace faces.

The editor's budgets were lowered to 617 KB of JavaScript and 24 KB of CSS, and the baseline recorded again, when the
editor stopped loading the Crepe features it does not use (`src/components/editor/create-editor.ts`). That took 96 KB of
JavaScript and 6 KB of CSS off the page. The room to grow is the same as before.

They changed again when the scratch page became real pages. The `pages` screen was added with 5 KB to grow. The editor's
JavaScript went from 607 to 623 KB, for the title, saving and merging, and its budget to 632 KB. Sign-in and Settings went up
by 1 to 4 KB, for the list at the same address and the links in the shell, and their budgets to 232 KB. What only an open page
needs is loaded separately, so the other screens do not carry it.

The editor's JavaScript budget went up to 655 KB with Milkdown 7.27, which took the editor from 624 to 645 KB. The growth is
in the parts the editor already uses: Crepe's builder, which now draws footnotes and adds options for the editing area's
name, translated texts and the formats an editor can be made without, and its features. The features the editor leaves out
still stay out. Loading CodeMirror's full setup only when
a code block appears would have kept the old budget, but only by patching Milkdown, so the budget was raised instead, with
the same 10 KB to grow. Load times and typing did not change.

The `pages` budget went up from 239 to 245 KB of JavaScript, and Settings from 232 to 238 KB, for the sync status. Every
top bar now says where the edits are, so what draws and reads that is on every screen. The panel it opens and the reminder
are still loaded only when shown.

For the page tree, sign-in went up to 235 KB, `pages` to 253, the editor to 662 and Settings to 244. The list became a
tree, and on wide screens the sidebar shows it on every screen. A phone does not download the sidebar's tree.

The `today` screen was added when the app began to open on today's journal. It draws the editor, so it has the editor's
budgets.

What the first baseline showed:

- Both Geist faces are preloaded on every page, through `Link` headers, though Geist Mono (70 KB) is only drawn for
  code.
- Settings shifts its layout a little (0.027) as the repository section fills in after the page loads.
- The editor's first visit is the slowest page: most of its 695 KB of JavaScript is the editor itself, loaded once the
  page is up.

## `bun run a11y`

It renders every view the screenshot tool knows (`scripts/screenshots/pages.mjs`), from the app's own components
with made-up content, and opens each one in Paper and Studio, each in light and dark, at the size the view asks for. For each:

- **axe-core** runs with the WCAG 2.0, 2.1 and 2.2 rules at levels A and AA.
- **A walk with the Tab key** starts at the top of the page and checks that every element that takes focus shows a
  focus ring and is not hidden behind something, such as the bottom bar, at the moment it has focus. A field that
  takes typed text shows its caret instead, so it is not asked for a ring, and the point that must stay visible is the
  line the caret is on, not the middle of the field, because a menu may rightly cover the rest of a large editor. The walk ends when focus leaves the page or
  comes back to an element it already reached, and the run prints how many elements it reached, so a walk that never
  started cannot pass unnoticed. A view can open something first: the editor views type `/` to open the block menu, or
  click the code block's language button, so what they open is checked too.

Any problem fails the run. `bun run a11y <view...>` checks some views only. Four views are checked at a time, each in its own window, which makes the run about a quarter faster than one view at a time with exactly the same findings; `--jobs <n>` changes that, and `--jobs 1` is the way to follow one view at a time. Each page is given focus emulation, because one that is not in front would otherwise report that it has no focus. The windows matter: Chrome draws no frame for a tab hidden behind another, and a view waits for frames, so views sharing a window could wait for ever. A command that Chrome does not answer within a minute fails the run and names the view, and CI limits the step to 8 minutes.

`bun run a11y --out <folder>` also saves each view in light with forced colours (as in Windows High Contrast) and
with increased contrast. Those pictures are for a person to look over; nothing checks them automatically.

ESLint's `jsx-a11y` recommended rules also run with `bun run lint`, to catch problems while writing.

### What the first run found

All fixed before the checks went into CI:

- **The editor trapped the keyboard.** Crepe turns on Milkdown's indent plugin, which made Tab insert two spaces
  wherever the caret was, so focus could never leave the editor and a stray Tab wrote spaces into the page. The
  plugin's key binding is removed (`src/components/editor/accessibility.ts`), so Tab moves on to the toolbar; lists are
  indented with the toolbar.
- **The editing area had no name** for a screen reader, and was not a stop for the Tab key that assistive technology
  recognises. It is now named "Page text" and has `tabindex="0"`.
- **Lists in the editor were not lists** to a screen reader: Crepe draws each item as a `div` holding an `li`. The
  `div` now has the `listitem` role and the `li` none.
- **Two toolbar buttons were named differently from what they showed.** "H2" and "1." were named "Heading 2" and "Numbered
  list", which a person using voice control cannot say. Their names now begin with what they show.
- **The link to create a repository was told apart by colour only.** It is underlined.

### What is checked by hand

Automated checks catch the mechanical faults. For the screens a change touches, the person making it also checks:
VoiceOver on an iPhone (in Safari and in the installed app) and on a Mac, the page at 200% zoom, and the largest text
size.
