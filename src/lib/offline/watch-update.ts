/**
 * @file Notices when a new version of the service worker is waiting. A new worker installs in the background and
 * then waits, because switching to it under an open page could delete files that page still needs. The page is
 * told when one is waiting, so the owner can choose to switch. Written against small interfaces so it can be
 * tested without a browser.
 */

/** The part of a service worker this needs. */
export type WorkerLike = {
  state: string;
  addEventListener: (type: "statechange", listener: () => void) => void;
  removeEventListener: (type: "statechange", listener: () => void) => void;
  postMessage: (message: unknown) => void;
};

/** The part of a service worker registration this needs. */
export type RegistrationLike = {
  waiting: WorkerLike | null;
  installing: WorkerLike | null;
  addEventListener: (type: "updatefound", listener: () => void) => void;
  removeEventListener: (type: "updatefound", listener: () => void) => void;
};

/** The message the worker listens for to take over from the old one. */
export const SKIP_WAITING_MESSAGE = { type: "SKIP_WAITING" } as const;

/**
 * Calls back when a new worker is waiting to take over. A worker that installs on the very first visit is not an
 * update, because nothing is controlled by an older one.
 * @param registration - The worker registration.
 * @param hasController - Whether an older worker controls this page.
 * @param onWaiting - Called when a new version is ready.
 * @returns A function that stops watching.
 * @example
 * const stop = watchForUpdate(registration, () => navigator.serviceWorker.controller !== null, showNotice);
 */
export const watchForUpdate = (
  registration: RegistrationLike,
  hasController: () => boolean,
  onWaiting: () => void,
): (() => void) => {
  let tracked: { worker: WorkerLike; listener: () => void } | null = null;

  /**
   * Starts watching the worker that is installing.
   */
  const onUpdateFound = (): void => {
    const worker = registration.installing;
    if (!worker) return;

    /**
     * Reports the worker once it has installed.
     */
    const listener = (): void => {
      if (worker.state === "installed" && hasController()) onWaiting();
    };
    tracked = { worker, listener };
    worker.addEventListener("statechange", listener);
  };

  /**
   * Stops watching for new workers.
   */
  const stop = (): void => {
    registration.removeEventListener("updatefound", onUpdateFound);
    tracked?.worker.removeEventListener("statechange", tracked.listener);
  };

  if (registration.waiting && hasController()) onWaiting();
  registration.addEventListener("updatefound", onUpdateFound);
  return stop;
};

/**
 * Tells the waiting worker to take over.
 * @param registration - The worker registration.
 * @returns Whether there was a waiting worker to tell.
 */
export const applyWaitingUpdate = (registration: Pick<RegistrationLike, "waiting">): boolean => {
  if (!registration.waiting) return false;
  registration.waiting.postMessage(SKIP_WAITING_MESSAGE);
  return true;
};
