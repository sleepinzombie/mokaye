/**
 * @file Registers the service worker and tells the app when a new version is waiting. The worker lets the app
 * open with no network. A new version installs in the background and waits; `applyUpdate` switches to it and
 * reloads, so the owner decides when. Nothing is registered in development, where the worker would only get in
 * the way of hot reloading.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { applyWaitingUpdate, watchForUpdate } from "@/lib/offline/watch-update";

/** Where the build serves the worker. */
export const SERVICE_WORKER_URL = "/serwist/sw.js";

/** What a component needs to offer an update. */
export type ServiceWorkerState = { updateReady: boolean; applyUpdate: () => void };

/**
 * Looks for a new version of the worker whenever the page is brought back, because an installed app can stay open
 * for days.
 * @param registration - The worker registration.
 * @returns A function that stops looking.
 */
const checkWhenVisible = (registration: ServiceWorkerRegistration): (() => void) => {
  /**
   * Asks the browser to look for a new worker when the page is visible.
   */
  const check = (): void => {
    if (document.visibilityState === "visible") void registration.update().catch(() => {});
  };
  document.addEventListener("visibilitychange", check);
  return () => document.removeEventListener("visibilitychange", check);
};

/**
 * Registers the service worker and watches for a new version.
 * @returns Whether a new version is waiting, and `applyUpdate` to switch to it.
 */
export const useServiceWorker = (): ServiceWorkerState => {
  const [updateReady, setUpdateReady] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let active = true;
    const stops: (() => void)[] = [];

    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (!active) return;
        registrationRef.current = registration;
        stops.push(
          watchForUpdate(
            registration,
            () => navigator.serviceWorker.controller !== null,
            () => setUpdateReady(true),
          ),
          checkWhenVisible(registration),
        );
      })
      // The app works without the worker, only not offline, so a failure to register is not shown.
      .catch(() => {});

    return () => {
      active = false;
      stops.forEach((stop) => stop());
    };
  }, []);

  const applyUpdate = useCallback(() => {
    const registration = registrationRef.current;
    if (!registration || !applyWaitingUpdate(registration)) return;
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), {
      once: true,
    });
  }, []);

  return { updateReady, applyUpdate };
};
