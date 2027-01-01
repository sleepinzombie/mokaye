# Mokaye

A personal, local-first workspace for notes and a daily journal. Your pages are plain Markdown files in a private
GitHub repository that you own. Edit on your phone or laptop, online or offline, and your devices sync through that
repository.

Mokaye is for one person, has no AI and no real-time collaboration, and is built to run for free. It is open
source, so you can fork it and run your own copy with your own repository.

> [!NOTE]
> Mokaye is young. Notes, the journal and sync work today. Search, links between pages, tasks and databases do not
> exist yet.

## What it does

- **Today.** The app opens on the day's journal, and any other day is a tap or a date away.
- **Pages.** Nest them in a tree, give them an icon and keep favourites at the top.
- **Trash.** A deleted page can be restored. After 30 days, the next **Publish all** removes it for good.
- **Publish when you choose.** Edits are saved on the device as you type, and reach GitHub when you press
  **Publish**. What other devices published arrives on its own while the app is open.

## How it works

- **Files, not a database.** A page is a Markdown file with YAML front matter. Your repository is the only copy
  that matters, so your notes stay readable on GitHub, in VS Code or in Obsidian, with full history.
- **Local first.** Each device keeps a full copy in the browser. Screens read and write that copy, so the app is
  instant and works offline.
- **Private by construction.** The browser talks to the GitHub API directly with your own token. The server that
  hosts the app never sees your pages.
- **Safe merging.** When two devices edited the same page offline, a three-way merge combines them: edits to
  different words or paragraphs merge silently, and when the same words changed both versions are kept for you to
  choose. Nothing is ever dropped.
- **Made for a phone.** A fixed-height app shell, a toolbar docked above the keyboard, and a plain Markdown view
  for the times a rich editor gets in the way.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Milkdown for the editor, Bun, and Vitest. It
deploys to Vercel's free plan, and the GitHub API is the backend.

## Run it

You need Node 24 and Bun.

```sh
bun install
bun run dev   # http://localhost:3000
```

Signing in needs a GitHub App of your own. Copy `.env.example` to `.env.local` and fill it in; [the repository
baseline](docs/baseline.md) describes each setting.

Other commands: `bun run format`, `bun run lint`, `bun run typecheck`, `bun run test` and `bun run build`.

To try it on a phone, serve a production build over HTTPS (for example through a temporary tunnel), because some
phone features need a secure origin.

## Forking and support

A fork is a separate copy of the app. It has its own hosting and its own data repository, and nothing is shared with
this repository, so no one running a fork depends on this one being online, and this repository never sees a fork's
notes. Setting a fork up is not automated yet.

Mokaye is a personal project, provided as is, and it comes with no support and no promise of a reply. Its scope is
deliberately narrow: it has no AI, no teams and no real-time collaboration, and a request to add them will be
declined. Bug reports are welcome. To report a security problem, follow [SECURITY.md](SECURITY.md) and not a public
issue.

## Contributing

[AGENTS.md](AGENTS.md) describes the layout, the code conventions and the workflow, and applies to people as well
as to coding agents.

## Licence

[MIT](LICENSE)
