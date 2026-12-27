/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * @file The service worker that lets the app open with no network. It precaches the files the build
 * produced, answers page navigations from the network and falls back to the last copy it kept, and shows an
 * offline page for an address that was never opened on this device. What is kept is decided in
 * `lib/offline/rules.ts`. A new version waits until the owner agrees to switch, so a page that is open never
 * loses the files it still needs.
 */

import {
  NetworkFirst,
  Serwist,
  StaleWhileRevalidate,
  type PrecacheEntry,
  type RouteMatchCallbackOptions,
  type SerwistGlobalConfig,
} from "serwist";

import {
  isCacheableNavigation,
  isShellFile,
  OFFLINE_PAGE,
  pageCacheKey,
  PAGES_CACHE,
  SHELL_CACHE,
  WARM_ROUTES,
} from "@/lib/offline/rules";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// A slow connection is treated like none after this long, so the app opens from the last copy.
const NETWORK_TIMEOUT_SECONDS = 4;

/**
 * Matches a page navigation that may be kept.
 * @param options - The request being routed.
 * @param options.request - The request.
 * @param options.url - The request's address.
 * @returns Whether the page strategy handles it.
 */
const matchPage = ({ request, url }: RouteMatchCallbackOptions): boolean =>
  isCacheableNavigation(request.mode, url.origin, url.pathname, self.location.origin);

/**
 * Matches the icons and the manifest.
 * @param options - The request being routed.
 * @param options.url - The request's address.
 * @returns Whether the shell strategy handles it.
 */
const matchShellFile = ({ url }: RouteMatchCallbackOptions): boolean =>
  isShellFile(url.origin, url.pathname, self.location.origin);

/**
 * Matches a document request, for the offline fallback.
 * @param options - The request being routed.
 * @param options.request - The request.
 * @returns Whether it is a document.
 */
const matchDocument = ({ request }: RouteMatchCallbackOptions): boolean =>
  request.destination === "document";

/**
 * Fetches the known routes into the pages cache, so they open offline on a device that never visited them.
 * One that fails is skipped, because the worker must still install without it.
 */
const warmPages = async (): Promise<void> => {
  const cache = await caches.open(PAGES_CACHE);
  await Promise.allSettled(
    WARM_ROUTES.map(async (route) => {
      const response = await fetch(route);
      if (response.ok) await cache.put(route, response);
    }),
  );
};

/**
 * Starts warming the pages as part of installing.
 * @param event - The install event.
 */
const onInstall = (event: ExtendableEvent): void => {
  event.waitUntil(warmPages());
};

/**
 * Gives the key a page is kept under, for the page strategy.
 * @param options - What the strategy passes.
 * @param options.request - The navigation.
 * @returns The key.
 */
const keyOfPage = ({ request }: { request: Request }): Promise<string> =>
  Promise.resolve(pageCacheKey(request.url));

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      matcher: matchPage,
      handler: new NetworkFirst({
        cacheName: PAGES_CACHE,
        networkTimeoutSeconds: NETWORK_TIMEOUT_SECONDS,
        plugins: [{ cacheKeyWillBeUsed: keyOfPage }],
      }),
    },
    { matcher: matchShellFile, handler: new StaleWhileRevalidate({ cacheName: SHELL_CACHE }) },
  ],
  fallbacks: { entries: [{ url: OFFLINE_PAGE, matcher: matchDocument }] },
});

serwist.addEventListeners();
self.addEventListener("install", onInstall);
