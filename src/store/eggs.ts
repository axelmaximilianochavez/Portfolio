import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EGGS, type EggId } from "@/lib/eggs";
import { savedAs, savedField } from "./storage";

/** The latest find, for the toast. A new object each time, so React sees the change. */
export type Find = { id: EggId; count: number; at: number };

type EggsState = {
  /** Found eggs, in the same order as EGGS. Saved. */
  found: readonly EggId[];
  /** The latest find on this visit. Not saved. */
  latest: Find | null;
};

/** Ids that are no longer eggs are dropped; the rest are kept. */
function readFound(saved: unknown): Partial<EggsState> | null {
  const ids = savedField(saved, "found");
  return Array.isArray(ids) ? { found: EGGS.filter((id) => ids.includes(id)) } : null;
}

/**
 * Easter eggs found so far, kept between visits. The scene calls `findEgg`
 * on a click; the hero card and the toast read the store.
 */
export const useEggs = create<EggsState>()(
  persist(
    () => ({ found: [], latest: null }),
    savedAs<EggsState>("eggs", readFound, ({ found }) => ({ found })),
  ),
);

export function hasFoundEgg(id: EggId): boolean {
  return useEggs.getState().found.includes(id);
}

/** Marks an egg as found. Does nothing if it was found before. */
export function findEgg(id: EggId): void {
  if (hasFoundEgg(id)) return;

  const found = EGGS.filter((egg) => egg === id || hasFoundEgg(egg));
  useEggs.setState({ found, latest: { id, count: found.length, at: Date.now() } });
}
