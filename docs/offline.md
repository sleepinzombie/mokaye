# Opening the app offline

The notes live on the device, so the app already works without GitHub. What does not work yet is opening the
app itself with no network: the page is served per request, nothing caches it, and the browser shows its own
offline page. This record says how a service worker can fix that under the app's strict content security policy,
what was tried, and what is still to be checked.

## What was tried

Everything below ran on a production build in Chromium, with a fake GitHub and with the app's own origin made
unreachable by stopping the server. Blocking only GitHub is not an offline test, because the page then still
loads.

| Question | Result |
| --- | --- |
| Does a cached page run under the nonce policy? | Yes. A small hand-written worker (about 50 lines) cached each page it served and replayed it when the network failed. The app booted from the cached page and read its files from the local database. |
| Does the cached page still enforce its policy? | Yes. The cached copy keeps the policy header it was served with, nonce included. A parser-inserted inline script without the nonce was blocked on the replayed page, as on a live one, and ran when the policy was bypassed. (Scripts inserted by script are allowed by `'strict-dynamic'`, so a probe has to be parser-inserted.) |
| Does the policy need to change? | No. `worker-src 'self' blob:` already allows the worker, and the worker script is served with the normal policy. |
| Do links between cached routes work offline? | Clicking between cached routes with the hand-written worker showed the right screen each time. Presumably Next.js falls back to a full navigation when its data request fails, and the worker answers that from its cache; I did not confirm the mechanism. |
| What about a route never visited? | With a fallback to the cached home page it opens and shows the home screen at that address. With no fallback it fails to load. |
| Does a worker library work with the Turbopack build? | `@serwist/turbopack` 9.6.0 built with it first time. It needs `serwist` and `esbuild`, a route handler that generates the worker, a worker source file, and the worker source left out of the app's `tsconfig`. It produced a precache manifest of 137 entries (3.7 MB) without a custom build step. Its default caching kept cached pages and passed the same policy probe. |

For scale, the build's static files are 198 files and 5.2 MB, and the largest chunk is 1.2 MB.

## Decision

1. **Leave the policy as it is.** Cache each page response whole, with its headers, and replay it. Do not loosen the
   policy and do not move to hash-based policies.
2. **Network first for pages.** Every online visit refreshes the cached copy, and with it the nonce. Offline, the
   last copy is replayed.
3. **Precache the build's static files** from a manifest generated at build time, so a lazily loaded chunk such as
   the editor is there offline without having been visited.
4. **Cache only what the shell needs:** pages, `/_next/static/`, fonts, icons and the manifest. Never `/auth/`,
   which carries the session, and never anything cross-origin, which includes GitHub.
5. **Use Serwist's Turbopack package, with an explicit list of what to cache** instead of its defaults, which also
   cache prefetch responses and any other same-origin request they match. The hardest parts to write by hand are the
   precache manifest, versioning and cleanup of old caches, and the update flow. A hand-written worker plus a script
   that lists the build's files is the fallback if the package fails on the real deployment.
6. **Do not take over open pages when a new version is deployed.** Let the new worker wait, tell the owner a new
   version is ready, and switch on their action or when the last tab closes. A worker that activates under an open
   page deletes the old precache while that page may still load an old chunk. This is a design choice that was not
   tested.
7. **Give unknown routes a fallback** rather than the browser's error page. Precache the known routes, and decide
   what the rest show.
8. **Removing the device's data already removes the worker.** The wipe in Settings clears the caches and unregisters
   workers; the implementation must check that it leaves nothing behind.

## Why not the alternatives

- **Hash-based policy with Next.js's experimental subresource integrity.** It would allow static pages and a
  cacheable shell, but it changes how every page is rendered and how scripts are authorised, for a problem the
  replay approach does not have. It is experimental.
- **A separate shell page with its own policy.** Two policies to keep right, and the shell would still need the
  application's scripts.
- **`'unsafe-inline'` or a stable nonce.** Either gives up the protection of the access token held in memory,
  which is what the policy is for.

## Trade-offs

- **A replayed page reuses its nonce.** Online, every visit gets a new one. Offline, the same one is used again
  until the next online visit. Reading the nonce from the cache takes script running on the origin already, so it
  should not give an attacker anything new, but it is a change from "never reused". This is reasoning, not a test.
- **Caching pages is safe because they hold no user data.** The page is the same for every visitor. Who is signed in
  is decided in the browser, and the notes are in the local database.
- **Size.** Precaching everything the build produces is about 4 MB. Fonts come in several formats in the build, and
  only the ones a browser asks for need caching.

## What is built

- `src/app/sw.ts` is the worker. It caches pages network first (4 second timeout) in the `pages` cache, icons and the
  manifest in the `shell` cache, and falls back to `/offline` for a page that was never opened. On install it warms
  `/`, `/page` and `/settings`. A page is kept without the part of its address after the question mark, so the one copy of
  `/page` opens every page of notes, including one never opened on this device. `src/lib/offline/rules.ts` decides what is kept and never keeps `/auth/` or the worker's own
  route.
- `src/app/serwist/[path]/route.ts` generates the worker and its precache manifest at build time (161 entries, about
  4 MB). It is served at `/serwist/sw.js` with the normal policy header.
- `src/hooks/use-service-worker.ts` registers the worker in production only, checks for an update whenever the page
  becomes visible, and exposes the waiting state. The worker does not skip waiting by itself, so a new version waits
  and `UpdateNotice` offers a Reload button, which tells the waiting worker to take over and reloads once it does.
- Wiping the device unregisters the worker and clears its caches along with the databases.

## What was checked

On a production build, in a real browser, with the server stopped so the origin was truly unreachable:

- The worker registers from the app's own code, activates and controls the page without a reload.
- `/` and `/settings` open offline, the policy still blocks a script without the nonce on a replayed page, and
  client-side links between cached routes work. The local databases are untouched.
- A route never opened shows the offline page, and the cached routes still open afterwards, so the failure seen
  earlier without a fallback does not arise.
- After a new build, a reload leaves the new worker waiting while the old one keeps control, and the notice appears.
  Reload activates the new worker and leaves only the new offline page in the cache.
- Sign out and wipe leaves no registration, no cache and no database.

## Checked on the preview

These need a real deployment, and were checked on the preview after the worker shipped:

- The worker registers and activates behind Vercel's sign-in, and fills its caches.
- A deployment made while a tab was open reached it: the new worker waited, the notice appeared, Reload switched to
  it, and the app and its notes still worked. So the worker's one-year cache header does not hide new versions.
- The app opens with the browser offline and with the network really off, and an unvisited page shows the offline
  page.
- Safari.

## Testing offline

`bun run offline-check` is the automated check, and CI runs it after the build. Build the app first with
`bun run build`, and set `CHROME_PATH` when Chrome is not in a usual place. It starts the built app on a free port,
opens it in headless Chrome and fakes the sign-in and GitHub in the browser, so it needs no secret. It waits for the
worker to take control, stops the server and reloads. A page that was opened, and one the worker kept at install,
must open, and a page that was never opened must show the offline page. It then removes the worker and reloads once
more, and the page must fail to load, which shows the check can fail. With the app's registration removed it fails
with "The service worker never took control of the page."

To try it by hand:

After the first visit with the worker active, make the page itself unreachable: stop the server, or use the
browser's offline mode. Then reload, open a cached route by address and by link, and check that the app opens and
shows its files. Blocking only GitHub tests something else, the app running without the network for its data.
