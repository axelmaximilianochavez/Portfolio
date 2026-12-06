import { createJSONStorage, type PersistOptions, type StateStorage } from "zustand/middleware";

/**
 * Shared setup for every saved store: zustand's `persist` writes to
 * localStorage, and a small `read` function checks the data when it comes back.
 *
 * Plain checks rather than a schema library: there are three tiny shapes, and
 * even zod/mini added ~18 kB to the code every page loads.
 */

/** Turns saved data back into state, or null if it is missing, old or broken. */
export type ReadSaved<State> = (saved: unknown) => Partial<State> | null;

/** The value under `key` if `saved` is an object, else undefined. */
export function savedField(saved: unknown, key: string): unknown {
  return typeof saved === "object" && saved !== null ? (saved as Record<string, unknown>)[key] : undefined;
}

/** Runs `run`, or returns `fallback` if it throws. */
function quietly<T>(run: () => T, fallback: T): T {
  try {
    return run();
  } catch {
    return fallback;
  }
}

/**
 * localStorage that never throws. In private mode or with a full disk the
 * stores still work; they just aren't kept after the visit.
 */
const safeLocalStorage: StateStorage = {
  getItem: (key) => quietly(() => localStorage.getItem(key), null),
  setItem: (key, value) => quietly(() => localStorage.setItem(key, value), undefined),
  removeItem: (key) => quietly(() => localStorage.removeItem(key), undefined),
};

/**
 * Options for `persist`. Saves under "axel:<name>".
 *
 * On load, `read` checks the saved data. Anything old, broken or edited by
 * hand is dropped, and the store keeps its defaults.
 * `pick` chooses what to save (everything by default).
 */
export function savedAs<State>(
  name: string,
  read: ReadSaved<State>,
  pick: (state: State) => Partial<State> = (state) => state,
): PersistOptions<State, Partial<State>> {
  return {
    name: `axel:${name}`,
    storage: createJSONStorage(() => safeLocalStorage),
    partialize: pick,
    merge: (saved, current) => ({ ...current, ...read(saved) }),
  };
}
