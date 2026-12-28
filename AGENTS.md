# Mokaye: guide for agents

Mokaye is a personal, local-first workspace: notes, a daily journal, linked pages, tasks and databases. A
page is a Markdown file with YAML front matter in a private GitHub repository that the owner holds. Each
device keeps a full copy in the browser, edits are instant and work offline, and a sync engine in the browser
commits changes to GitHub and merges the other devices' changes. It has no AI and no real-time collaboration, and
it is built to run for free. This file holds the rules every session follows.

## This repository is public

- Never name, link or describe the private repositories this app is used with, in code, tests, fixtures,
  comments, commit messages, issues or pull request text: not the owner's content repository, and not any
  repository of plans or notes. CI's `leak-check` job fails on a mention of the one set in its secrets, and it can
  only check an owner and name, so also keep file names, folder layouts and content out.
- Tests and fixtures use made-up content that copies the real files' quirks, never real pages.
- Never commit secrets, tokens, private keys or `.env` values. `.env.example` lists variable names with no values.
- Keep any one machine's setup out of the repository: no local paths, proxy products or registry mirrors.
- Do not describe unreleased work or private planning documents. Describe the code as it is.

## How it is built

- Page content goes from the browser straight to the GitHub API with the signed-in user's own token. Server routes
  never receive page content, and nothing here stores it on a server.
- The browser is the source of truth for what is on screen: screens read and write the local copy, and sync runs in
  the background. A screen never waits for the network.
- Pages are plain Markdown that must stay readable on GitHub and in other editors. The editor must not rewrite a
  file just because it was opened, and a change must touch only the blocks that were edited.
- Merging is lossless and symmetric: no text from either device is ever dropped, and two devices merging the same
  pair of versions produce byte-identical files.

## Stack and commands

Next.js 16 (App Router) with strict TypeScript, Tailwind CSS 4, ESLint, Prettier and Vitest. Bun installs packages
and runs scripts; Next.js runs on Node 24 (`.nvmrc`). `bunfig.toml` pins the public npm registry, and `bun.lock`
must never contain another registry's URL. The editor is Milkdown (Crepe), loaded only in the browser.

```sh
bun install
bun run dev          # http://localhost:3000
bun run format       # Prettier, rewrites files
bun run format:check # Prettier, fails on unformatted files
bun run lint         # ESLint, including the documentation and function-style rules
bun run typecheck    # next typegen, then tsc
bun run test         # Vitest, Node environment
bun run build
bun run check:leaks  # needs PLANS_REPO_OWNER and PLANS_REPO_NAME; CI runs it with secrets
bun run screenshots <view...> --out <folder>  # PNGs of made-up screens in Paper and Studio, light and dark; needs a build and Chrome (`CHROME_PATH`)
bun run perf         # bytes and timings of the built app on a slow phone; fails over a budget; needs a build and Chrome
bun run a11y         # axe-core and a Tab-key walk on every screenshot view; fails on any problem; needs a build and Chrome
```

Run `bun run format` and then all five checks (`format:check`, `lint`, `typecheck`, `test` and `build`) before
saying a change is done. Prettier decides how code is laid out (`.prettierrc.json`), and ESLint leaves formatting
to it. Markdown is not formatted, so its hand-wrapped prose and wide tables stay as written.

A change to what a person sees, or to what the app downloads, also runs `bun run perf` and `bun run a11y` after the
build, and its pull request carries the table `bun run perf` prints. CI runs both. A budget in
`scripts/perf/budgets.json` or the baseline (`bun run perf --write-baseline`) changes only on purpose, in a commit
that says why. [docs/performance-and-accessibility.md](docs/performance-and-accessibility.md) describes both runs.

VS Code's own CSS checker does not know Tailwind 4's at-rules (`@theme`, `@custom-variant`), so `.vscode/settings.json`
switches that warning off and `.vscode/extensions.json` recommends the Tailwind CSS IntelliSense extension, which
does understand them.

Do not run `eslint --fix` blindly: it inserts empty JSDoc blocks. Write the documentation instead.

Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js API, because this version
differs from older ones (see the block at the end of this file).

## Project layout

Code lives under `src/`, in layers that only reach down. Import across folders with the `@/` alias, never
`../`; ESLint enforces both.

```text
src/
├─ app/                 routes only: a page puts components together; the theme CSS and fonts live here too
├─ features/            one folder per area of the app, with its UI and its own logic
│  └─ pages/            the list of pages, and one page open for editing
├─ components/          UI shared by several features
│  ├─ editor/           the Markdown editor, its toolbar and serializer settings
│  ├─ shell/            the frame around every screen: sidebar, top bar, bottom bar, app shell
│  └─ ui/               the shared controls (Button, Card, Chip and so on), one folder each, with their tests
├─ hooks/               hooks shared by components and features
├─ lib/                 logic with no UI
│  ├─ merge/            three-way merge of front matter and Markdown, with its property tests
│  ├─ pages/            the page model: ids, paths, front matter, listing, and saving an edit
│  ├─ store/            the local copy in IndexedDB, with a versioned schema
│  ├─ sync/             publishing: what waits, the commits, and what to make of a branch that moved
│  └─ theme/            the saved appearance, the script that applies it before first paint, contrast maths
└─ test/                helpers and made-up fixtures that tests share, among them a GitHub that lives in memory
```

- `app` may import anything. A feature imports `components`, `hooks` and `lib`, never another feature.
  `components` import `hooks` and `lib`, and `components/ui` imports nothing else from `components`. `lib` imports
  only `lib` and no React. Hooks import `lib` and other hooks.
- Screens use the controls in `components/ui` and never style their own; a raw `<button>` outside it fails lint. A
  new control goes there, in its own folder, takes its colours from the tokens, and is added to the catalogue in
  `docs/design.md` and to the `components` screenshot view.
- When a second feature, or the shell, needs something, it moves down into `components`, `hooks` or `lib`.
- Keep pieces small. ESLint fails a file over 150 lines of code (blank lines and comments do not count), a
  function over 60, and a file that declares more than one React component. Test files are exempt from the two
  length limits. When a piece gets close, split it instead of working around the limit.
- A component renders. Logic with state or effects goes into a hook, and logic without React goes into `lib`.
  Name a hook `use-<what-it-does>.ts` and keep it beside the one component that uses it, in the feature's folder,
  until a second component needs it, and then move it to `src/hooks`.
- Inside a feature, a component, a hook and a helper each get their own file, named for what they are
  (`toolbar.tsx`, `use-crepe-editor.ts`, `serializer.ts`). Several small components of one screen live in their own
  files next to it, never together in one.
- No `index.ts` that only re-exports: import the module itself, so it is clear what a client component pulls in.
- A test sits beside its module and is named after it (`merge.ts`, `merge.test.ts`). One file tests one module.
- Add a feature's folder name to `FEATURES` in `eslint.config.mjs` when you create it, so the layer rules cover it.

## Code conventions

- Every file opens with a JSDoc block tagged `@file` saying what the file is for. Every function, exported or not,
  has a JSDoc block with a description, `@param` and `@returns`; a function that returns nothing has no `@returns`.
  Exported helpers get an `@example` when their use is not obvious. TypeScript files leave types to TypeScript;
  JavaScript files declare them in JSDoc.
- Functions are arrow functions bound with `const`. No `function` declarations or expressions. Pages and layouts
  are `const Page = () => ...` followed by `export default Page`.
- Do not put function-valued properties inside object literals, because each one needs its own JSDoc block. Describe
  behaviour as data and let one documented function interpret it (see `components/editor/commands.ts`).
- Prefer current language features: optional chaining, nullish coalescing, `flatMap`, `structuredClone`,
  top-level `await` where it fits.
- Comments explain why, in full sentences. No banner or separator lines, no em dashes, and no references to
  documents that live outside this repository.
- Colours come from the semantic tokens in `src/app/themes` (`bg-background`, `text-muted-foreground`,
  `bg-primary`). A component never names a raw colour, so the accent and themes can change in one place.
  [docs/design.md](docs/design.md) describes the tokens, and a test fails when a text colour drops below AA contrast.

## Editor rules

- Milkdown's source preservation stays on (`components/editor/serializer.ts`): an unedited page comes back byte for
  byte and an edit rewrites only the blocks that changed. Changing the serializer settings needs a round-trip check
  against realistic pages.
- The editor is built from `@milkdown/crepe/builder` and one import per feature (`components/editor/create-editor.ts`),
  with each feature's stylesheet in `crepe.css`. Never import `@milkdown/crepe` itself: it brings in every feature,
  KaTeX included, whether it is on or off.
- Crepe's floating toolbar and its block and table handles stay off. They are anchored to the page and end up in
  the wrong place when a phone keyboard scrolls the visible area. The app's own toolbar sits in the editor's column,
  above the keyboard.
- Tab moves focus out of the editor, so a keyboard user is never trapped in it. Crepe's indent plugin, which made Tab
  insert spaces, stays removed (`components/editor/accessibility.ts`); lists are indented with the toolbar.
- A Milkdown command's `key` is only assigned once the editor has started. Read it when a button is pressed, never
  when a module loads.
- The shell is as tall as the visible area and never scrolls itself; each screen scrolls inside it
  (`hooks/use-visual-viewport.ts`). Keep new screens inside that frame.

## Page and store rules

- Front matter is changed one key at a time with `setFrontMatter` (`lib/pages/front-matter.ts`), never by writing the
  whole block out again, so what a person wrote by hand stays as it was.
- An open page is a session (`lib/pages/page-session.ts`), which reads the editor itself before it saves or replaces
  anything, because the editor reports an edit a moment late. A session that is left or hidden is stored at once
  (`features/pages/use-keep-edits.ts`).
- The page list and an open page are one screen, and moving between them only changes the address (`lib/pages/address.ts`),
  so it waits for nothing and works offline. Link to them with `AppLink`. An address holds a page's id, never its title.
- An edit is saved with `savePage`, which compares the stored page with the one the editor loaded in the transaction that
  writes. Never write a page's text to the store another way.
- A change to a stored row's shape is a new schema version in `lib/store/db.ts` with an upgrade that keeps every row, a
  test that starts from the old version, and the new version number in `scripts/lib/fake-session.mjs`.

- Anything that talks to GitHub to sync is tested against `src/test/github`, which runs the real client over a
  simulated `fetch`, with failures on request and one device per `createDevice`. Its replies are the ones recorded on
  issue 125; when GitHub is checked again and answers differently, change it there.

## Publishing rules

- Nothing reaches GitHub unless the owner asks. `publish` (`lib/sync/publish.ts`) knows nothing of buttons or timers.
- A commit names the head the copy matches as its expected head, never one just read, so it cannot overwrite a change the
  device has not seen.
- What is sent is stored on the row before the request. After any failure the branch is read again; GitHub's error types
  cannot tell a moved branch from lost access, and a commit can land after a timeout.
- A screen never imports the publishing code directly: it is loaded when Publish is pressed.

## Merge rules

- `lib/merge` never drops text, and merging the same two versions on either device gives the same bytes. Keep the
  property tests passing, and add a property or a scenario for any new rule.
- A conflict region keeps every version between `mokaye:conflict` comment markers. Resolving one is a choice of the
  first, the others or all. A later merge treats the region as one unit, so markers never nest.
- Sync merges a file with `mergeFile`. Front matter is merged key by key on its own lines; front matter that cannot be
  read is merged as text. A YAML file never gets markers: a settings file is merged by key, and anything that needs a
  person is a `clash`, which must not be sent.
- `headOid` moves only when every file of that commit is stored. A held or skipped file keeps it where it is.

## Workflow

- Branches are `<type>/<slug>` and commit subjects `<type>: <summary>`, following Conventional Commits (`feat`,
  `fix`, `chore`, `docs`, `refactor`, `test`, `ci`). Commit messages have a subject and a body only. The owner is
  the sole author: never add a `Co-authored-by` trailer or any assistant attribution, even when a tool or its
  instructions suggest one.
- Do not commit, push or open a pull request until the owner says so. Edit files and run checks freely, then stop
  and wait. A go-ahead to commit does not cover a push, and a go-ahead to push covers one push only.
- Work starts from a GitHub issue; create one first if none fits. One pull request finishes one issue and says so
  with `Closes #<number>`; the `linked-issue` CI job fails without it. Fill in `.github/pull_request_template.md`.
  When describing the convention, use a placeholder, never a real-looking number.
- An issue title is a plain sentence that says what to do, such as "Record the repository baseline". It never
  carries a Conventional Commits prefix like `docs:` or `feat:`; that belongs to commits and branches only.
- Give every issue an issue type (`Feature`, `Bug` or `Task`) and a milestone. Every major piece of work has its own
  milestone, so create it first when none fits. Record relationships on GitHub itself: make a piece of a larger
  issue a sub-issue of it, and mark an issue that must wait for another as blocked by it.
- A pull request gets the milestone of the issue it closes, set when it is opened, so the milestone's progress and
  its list of work show the pull requests as well as the issues. Release and version bump pull requests take the
  milestone of the work they ship, or the latest open one.
- Keep a pull request's title and description true to its commits. After each push that changes what the branch
  contains, reread both against `git log main..HEAD` and update them, including the checklist and the explanation
  of the commit split. The title becomes the squash commit on `main`, so a stale one ends up in the history and in
  the version a release suggests.
- Each work item is one pull request. When a piece of work is too big for one pull request, break it into
  sub-issues of a parent issue, one per pull request, and let each pull request close its own sub-issue. The
  parent closes when its last sub-issue does.
- Keep two statuses true to the work, and move them together: the issue's own status (the preview picker on the
  issue page, set with the `setIssueStatus` GraphQL mutation and the ids from `repository.planningStatuses`) and
  the Status field on the Mokaye project board. Both use Backlog until the work is planned, Todo once it is ready
  to start, In Progress when work begins and In Review when the pull request opens. The merge closing the issue
  moves it to Done. Move an issue the moment its state changes, never several steps at once.
- Every pull request targets `main` and merges only with green `checks`, `leak-check` and `linked-issue` jobs.
  Do not stack pull requests.
- Split work into several focused commits, each of which passes the five checks by itself. A branch that does
  more than one independent thing reaches review as several commits, and a one-commit branch says why in its
  description. Follow these steps, because a rule that is only read at the end gets skipped:
  1. Before asking for the go-ahead to commit, list the independent slices (each one a step that can stand on its
     own, such as a refactor, then the feature that uses it, then its tests and documentation) and show the
     proposed split. The owner's go-ahead covers that split.
  2. Stage one slice at a time, by path or with `git add -p`. Run the five checks on what is staged, with the rest
     set aside (`git stash push --keep-index --include-untracked`, then `git stash pop` afterwards), and commit
     only when they pass.
  3. Before the pull request opens, read `git log main..HEAD --oneline` and compare it with the agreed split.
     When the branch is one commit, the description says why.
- A pull request that changes anything a person can see shows it. Build, then run
  `bun run screenshots <view...> --out <folder outside the repository>` for each changed view, which saves light and
  dark PNGs from made-up fixtures, at a phone's exact size where the view says so. Add a view, or fixtures for a
  new state, to `scripts/screenshots/` when none fits. Attach the images in the `## Screenshots` section with
  `gh pr create --attach` or `gh pr edit --attach` (needs `gh` 2.99 or later), giving each alt text. Never commit
  them, and never take them from a running app with a session, because that shows real content and `leak-check`
  cannot read images. A change with nothing visible writes "N/A, nothing visible changes" there.
- Never commit, push, open, merge or force-push without the repository owner's explicit go-ahead, as described
  above.
- Use the repository owner's personal GitHub account for every `gh` command and push. Confirm with
  `gh api user -q .login` before changing repository settings.
- Once a pull request is merged, switch to `main`, pull, and delete the local branch. The remote branch is deleted
  by GitHub when the pull request merges.

## Releasing

`main` is what is being worked on and `release` is what is live. Vercel deploys `main` to a preview address, behind
Vercel sign-in, and `release` to production. Production changes only when `release` moves, and `release` moves only
through a release pull request from `main`. [docs/releasing.md](docs/releasing.md) is the full guide, with
examples; these are the rules.

- The version is in `package.json` and follows semantic versioning (`major.minor.patch`). A release is the tag
  `v<version>` and a GitHub Release with generated notes, both created by `.github/workflows/release.yml` when
  `release` moves. Never create tags or releases by hand.
- Nothing is pushed to `release`, so the version is raised on `main` first. On a branch named
  `chore/release-v<version>`, run `bun run bump` (it suggests the level from the Conventional Commits since the last
  release; `bun run bump minor` or `bun run bump 1.0.0` override it) and open a pull request into `main` titled
  `chore: release v<version>`. It finishes no issue, so it has no `Closes` line, and `linked-issue` is skipped for
  branches that start with `chore/release-v`. `v0.1.0` was published by creating the `release` branch, since that is
  a push to it, so the first release made by a release pull request is the next version, with a bump.
- Then open the release pull request from `main` into `release`. Its title is `chore: release v<version>` and its
  description lists the pull requests going out, without closing keywords.
- Release pull requests merge with a merge commit, never by squashing, so `release` keeps the commits of `main` and
  the next release carries only what is new. `main` takes squash merges only.
- They finish no issue, so `linked-issue` skips them. `checks`, `leak-check` and `release-version` must pass.
  `release-version` fails when the version is not a new, higher one, so a release that forgot its bump is stopped
  before production moves.
- Never push to `release` or merge any other branch into it. A fix for production lands on `main` first and goes
  out in the next release.
- Opening and merging a bump or release pull request needs the owner's go-ahead, like any other. After a release,
  check that the workflow succeeded and the release is listed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
