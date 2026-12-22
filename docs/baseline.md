# Repository baseline

This page records how the repository is set up on GitHub, so the live settings can be checked against it and a fork
knows what to configure. It lists setting names and secret names only, never values. When a setting changes, change
this page in the same pull request or right after.

## Branches and rulesets

`main` is what is being worked on and `release` is what is live. [releasing.md](releasing.md) describes how code
moves from one to the other.

### `main`

- A pull request is required to change `main`. No approving reviews are required, because the repository has one
  maintainer, but every conversation on the pull request must be resolved.
- The `checks`, `leak-check` and `linked-issue` jobs must pass, and the branch must be up to date with `main`
  before it merges.
- Force pushes and branch deletion are blocked, and the rules apply to administrators too.
- The ruleset `main: squash only` allows only squash merges into it.

### `release`

- The ruleset `release` requires a pull request with no approving reviews, allows only merge commits, and requires
  every conversation to be resolved.
- The `checks`, `leak-check`, `linked-issue` and `release-version` jobs must pass. The branch is not required to be
  up to date with `release`, because each release adds a merge commit that `main` does not have.
- Force pushes and deletion are blocked, and nothing bypasses the ruleset, administrators included.

## Merging

- The repository allows squash merges and merge commits, and rebase merges are off. The rulesets above decide which
  one applies: squash into `main`, a merge commit into `release`.
- A pull request's branch is deleted after it merges.
- Pull requests are not stacked. Each one targets `main` and finishes one issue with `Closes #<number>`. Release
  pull requests, from `main` into `release`, finish no issue.

## Required CI jobs

All of them live in `.github/workflows/ci.yml`, which runs on every pull request and on pushes to `main` and `release`.

| Job               | What it does                                                                                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `checks`          | Installs with a frozen lockfile, then runs `format:check`, `lint`, `typecheck`, `test` and `build`, the smoke test, the offline check, the performance budgets and the accessibility check.   |
| `leak-check`      | Fails when a commit message, the pull request text or the files mention the private repositories.                                                                                             |
| `linked-issue`    | Fails when a pull request description has no `Closes #<number>`. Skipped for Dependabot, for release pull requests into `release` and for bump pull requests from `chore/release-v*` branches. |
| `release-version` | On pull requests into `release` only: fails unless `package.json` holds a plain `major.minor.patch` version whose tag does not exist yet and which is not lower than the latest release.      |

`.github/workflows/release.yml` runs when `release` moves. Its one job has `contents: write` and nothing else, uses
no third-party actions, tags the commit `v<version>` and publishes a GitHub Release with generated notes. It stops
without doing anything if a release already covers the commit. [releasing.md](releasing.md) describes the steps.

The workflow token is read-only by default, and Actions cannot approve pull requests. Third-party actions are
pinned to a commit SHA, with the version in a trailing comment.

## Secrets

The leak check needs two secrets, set in both the Actions store and the Dependabot store so that Dependabot's
pull requests can run it:

- `PLANS_REPO_OWNER`
- `PLANS_REPO_NAME`

A fork that has no private repository to protect can leave them unset: the job sees that it runs in a fork and passes
with a note that there is nothing to check. A fork that sets only one of the two still fails, and the repository this
one was forked from never skips. The same two names are read by `bun run check:leaks` when it runs locally.

## Sign-in settings

Sign-in reads five environment variables. `.env.example` lists the names with no values, and locally they live in
`.env.local`, which git ignores. All five are required and none has a default. When one is missing or malformed,
sign-in refuses to proceed and the server log names the variable, never its value. A missing `OWNER_GITHUB_LOGIN`
never means that any account may sign in.

| Variable                   | What it holds                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `GITHUB_APP_CLIENT_ID`     | Client ID of the GitHub App used for user sign-in.                                                                                    |
| `GITHUB_APP_CLIENT_SECRET` | Client secret of that app.                                                                                                            |
| `SESSION_SECRET`           | Key for the encrypted session cookie, at least 32 random characters. Production, Preview and each local copy use different values. |
| `OWNER_GITHUB_LOGIN`       | The one GitHub username allowed to sign in.                                                                                           |
| `APP_ORIGIN`               | Origin the app is served from, HTTPS or `http://localhost`, with no path. It builds the callback URL, `<origin>/auth/callback`.      |

One more variable is optional: `GITHUB_APP_SLUG`, the app's slug, which is the last part of its public link,
`https://github.com/apps/<slug>`. The screen shown when the app is installed on no repository uses it to link to the
app's install page; without it the link opens GitHub's list of installed apps. The code reads it when a page is
served, so it needs no rebuild, but Vercel applies a changed variable only to new deployments, so redeploy after
changing it.

## GitHub App settings

These are set on the GitHub App itself, under Settings, Developer settings, GitHub Apps, not in this repository.

- **Repository permissions:** Contents, read and write. Setting up an empty repository writes its first files, and the
  app reads the repository with the same permission. If it is missing, the setup screen says GitHub refused the
  write.
- **Setup URL:** the address of the app, with no path, for example `https://mokaye-preview.vercel.app/`. After the app
  is installed, GitHub sends the browser there with `installation_id` and `setup_action` added to the address. The app
  ignores them and looks for the repository again, so nobody has to press "Check again".
- **Redirect on update:** tick it, so that adding or removing a repository on the installation sends the browser back
  to the Setup URL too.
- **Request user authorization (OAuth) during installation:** leave it unticked. When it is ticked, GitHub disables
  the Setup URL and sends the browser to the sign-in callback instead, which refuses a visit it did not start.

An app has one Setup URL, so only one of the two addresses is brought back to after an install. Use the one that is
in use: the Preview address while the newest screens are only there, and the Production address once a release has
them. The other address shows "Check again" after an install. A Preview address asks for Vercel's sign-in first if the
browser has no Vercel session, and the Production address does not.

Checked on the Preview address: after the repositories on the installation were changed, GitHub returned the browser
to it with `installation_id` and `setup_action=update`, and the app opened. A first install goes to the same address
with `setup_action=install`, which was not exercised.

## Signing in and out

- A signed-out visitor sees only the sign-in screen, on any route. The shell asks `/auth/refresh` for an access token
  when it loads; a 401 means signed out. A failure to reach the server is not treated as signed out, so the app still
  opens offline.
- `POST /auth/logout` refreshes once to get a token, revokes it at GitHub and clears the session cookie. Settings,
  Account has **Sign out** and **Sign out and wipe this device**. The wipe first empties local and session storage,
  every IndexedDB database, Cache Storage and service workers on that device, then signs out. If the server cannot be
  reached afterwards, the device is wiped but the session cookie stays until a later sign-out succeeds.

## The connected repository

- Settings, Repository shows which repository this device follows: its address, the branch, the commit the copy was
  last downloaded at, how many files the device holds and the content format version, with a link to manage the app's
  access on GitHub. The link uses the installation's address from GitHub, and opens GitHub's list of installed apps for
  a device that was connected before the address was stored.
- **Disconnect this device** asks for a second click, then removes the copy of the notes and the remembered choice from
  this device and reloads. The next start lists the repositories and asks for a choice, even when there is only one,
  instead of connecting to it again. It changes nothing on GitHub: uninstalling the app or changing which repositories
  it reaches is done on GitHub. It refuses while any file has changes that were not sent to GitHub.

## Rate limiting and the smoke test

- One Vercel Firewall rule, `Rate-limit auth routes`, covers sign-in: the request path starts with `/auth/`, in a fixed
  window of 60 seconds, 20 requests per IP address, then a 429. Hobby allows one custom rule, so it covers only
  `/auth/`. Setting it is a manual step in the Vercel dashboard, so check it there when the project changes.
- `scripts/smoke.mjs` requests the home page, Settings and every auth route without a session and checks status,
  redirect target, the security headers and the Content Security Policy, including that each page uses the policy's
  nonce and no nonce repeats. It makes six requests under `/auth/`, well below the limit. CI runs it against the built
  app, and after a release it can be run against production with `bun run smoke https://<production host>`. The
  server under test must have been started with `APP_ORIGIN` equal to that address, because the refresh check posts
  with it as `Origin`.
- `scripts/offline-check.mjs` opens the built app in headless Chrome, takes the whole network away and reloads, and
  checks that the service worker still opens the app and shows the offline page for an unvisited address. It starts
  its own server on a free port and fakes the sign-in in the browser, so it needs no secret. CI runs it after the
  smoke test, and `docs/offline.md` describes it. A deployment never swaps files under an open page: a new service
  worker waits until the owner presses Reload in the notice.
- `scripts/perf.mjs` opens the sign-in screen, the editor and Settings as a first visit on a slowed processor and a
  slow network, and fails when a page downloads more than its budget in `scripts/perf/budgets.json`. Its timings are
  reported beside `scripts/perf/baseline.json` and never fail the job. `scripts/a11y.mjs` runs axe-core and a walk
  with the Tab key on every screenshot view, in both themes and both modes, and fails on any problem. Both start what they need
  with made-up settings, so they need no secret, and CI runs them after the offline check.
  [performance-and-accessibility.md](performance-and-accessibility.md) describes them.

## Content security policy

`src/proxy.ts` sends a Content Security Policy with every response except Next.js's built static files, built by
`src/lib/security/csp.ts`. It protects the access token that sign-in keeps in memory:

- Scripts run only with a nonce that is new for each response, and `strict-dynamic` lets those scripts load their own.
  `eval` is allowed in development only.
- The page may connect only to the app itself and `https://api.github.com`, where the content repository is read and
  written. No third-party script, style, font or image loads.
- Style elements need the nonce. Style attributes are allowed, because one cannot run script and the shell sizes itself
  with one.
- Plugins, framing, `<base>` rewrites and forms posting elsewhere are blocked.

The nonce is read in the root layout, which makes every page render for each request instead of being served as a
file. Anything that adds a new outside origin, such as a font host or an unfurl, must add it to the policy and to its
test in the same pull request.

## Security features

- Secret scanning with push protection.
- Private vulnerability reporting, which `SECURITY.md` points people to.
- Dependabot security updates, plus version updates every week for Bun packages and GitHub Actions
  (`.github/dependabot.yml`). Minor and patch bumps arrive as one grouped pull request.
- Code scanning with CodeQL, configured in `.github/workflows/codeql.yml` and not in the repository's code security
  settings. It analyses GitHub Actions workflows and JavaScript and TypeScript with the default query suite, on
  pull requests into `main`, on pushes to `main` and every week. The jobs are `Analyze (javascript-typescript)` and
  `Analyze (actions)`. They are not required checks yet.

## Package registry

`bunfig.toml` pins the public npm registry, and `bun.lock` must never contain another registry's URL. Check this
whenever the lockfile changes.

## Hosting

| Setting                | Value                                                                                                                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host                   | Vercel Hobby, project `mokaye`, deployed through the Vercel GitHub app on this repository.                                                                                                         |
| Production             | Builds from `release` and is served at `mokaye.vercel.app`. No custom domain.                                                                                                                      |
| Preview                | `main` is served at `mokaye-preview.vercel.app`, a Preview domain tied to the `main` branch. Other branches get only Vercel's generated preview URLs.                                              |
| Build                  | Vercel detects `bun.lock`, runs `bun install` and then `bun run build`, with the Next.js preset and the default output. Node.js 24.x, set in the project and pinned by `engines` in `package.json`. |
| Deployment Protection  | Vercel Authentication with Standard Protection: every deployment except the production domain asks for Vercel sign-in.                                                                            |
| Environment variables  | The sign-in variables above, set for Production and Preview in the project's Environment Variables. `GITHUB_APP_SLUG` is optional. A changed variable reaches only new deployments, so redeploy after changing one. |
