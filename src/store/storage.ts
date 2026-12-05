import { createJSONStorage, type PersistOptions, type StateStorage } from "zustand/middleware";
import type * as z from "zod/mini";

/**
 * Shared setup for every saved store: zustand's `persist` writes to
 * localStorage, and zod checks the data when it comes back.
 *
 * zod/mini is the small, tree-shakable build of zod: same checks, a much
 * smaller bundle, since this code loads on every page.
 */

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
 * On load, `schema` checks the saved data. Anything old, broken or edited by
 * hand is dropped, and the store keeps its defaults.
 * `pick` chooses what to save (everything by default).
 */
export function savedAs<State>(
  name: string,
  schema: z.ZodMiniType<Partial<State>>,
  pick: (state: State) => Partial<State> = (state) => state,
): PersistOptions<State, Partial<State>> {
  return {
    name: `axel:${name}`,
    storage: createJSONStorage(() => safeLocalStorage),
    partialize: pick,
    merge: (saved, current) => {
      const result = schema.safeParse(saved);
      return result.success ? { ...current, ...result.data } : current;
    },
  };
}
