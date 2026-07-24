import type { StateStorage } from "zustand/middleware";

/**
 * Wraps an async storage (AsyncStorage) so writes are debounced.
 *
 * Direct port of the web app's `lib/debounced-storage.ts` fix — the same
 * underlying problem exists here: `playerStore`'s `resumePositions` is
 * updated roughly once a second from `PlaybackProgressUpdated` (see
 * `lib/trackPlayerEvents.ts`), and without this wrapper, every one of
 * those ticks would re-serialize and write the *entire* persisted slice
 * (the whole track library included) to AsyncStorage — arguably worse
 * here than on web, since every AsyncStorage write is an async round-trip
 * across the JS-to-native bridge, not a synchronous in-process call.
 *
 * The tradeoff is the same too: a write followed immediately by the app
 * being killed (not just backgrounded) within the debounce window would
 * be lost. `flushAllDebouncedStorage()` is called from an `AppState`
 * listener in `App.tsx` on every transition to `background`/`inactive` —
 * covering the home-button/app-switch case, which is the overwhelmingly
 * common way a guest actually leaves the app. A hard OS kill from the App
 * Switcher without backgrounding first is not recoverable from any JS-side
 * hook on either platform, web included.
 */

const pendingFlushes = new Set<() => void>();

export function createDebouncedAsyncStorage(storage: StateStorage, delayMs = 800): StateStorage {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { name: string; value: string } | null = null;

  const flush = () => {
    if (pending) {
      const { name, value } = pending;
      pending = null;
      // Fire-and-forget: StateStorage's setItem may return a Promise, but
      // nothing here needs to await it — a failed write just means that
      // one change doesn't persist, no different from a synchronous
      // localStorage quota error on web.
      void storage.setItem(name, value);
    }
    if (timer) clearTimeout(timer);
    timer = null;
  };
  pendingFlushes.add(flush);

  return {
    getItem: (name) => storage.getItem(name),
    removeItem: (name) => storage.removeItem(name),
    setItem: (name, value) => {
      pending = { name, value };
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, delayMs);
    },
  };
}

/** Immediately writes every store's pending debounced change. Call when the app backgrounds (see App.tsx's AppState listener). */
export function flushAllDebouncedStorage() {
  for (const flush of pendingFlushes) flush();
}
