/**
 * Easter eggs: things in the 3D scene that react to a click.
 *
 * Found eggs are saved in localStorage, so progress stays between visits.
 * The scene calls `findEgg` on a click; the hero card and the toast read the
 * store. No three.js here, so the page can import it without loading the scene.
 */

/** On the home desk. Labels are `egg.<id>` in messages.ts. */
const HOME = [
  "lofi",
  "typing",
  "thumbsup",
  "lights",
  "neon",
  "rgb",
  "spin",
  "notebook",
  "terminal",
  "gaming",
] as const;

/** Hidden on job and project pages. Same ids as the scene's points of interest. */
const HIDDEN = [
  "phone",
  "badge",
  "cars",
  "pi",
  "fanicon",
  "landfall",
  "plane",
  "globe",
  "holocube",
  "blade",
] as const;

export type HomeEgg = (typeof HOME)[number];
export type HiddenEgg = (typeof HIDDEN)[number];
export type EggId = HomeEgg | HiddenEgg;

export const HOME_EGGS: readonly HomeEgg[] = HOME;
export const EGGS: readonly EggId[] = [...HOME, ...HIDDEN];

export function isEgg(id: string): id is EggId {
  return (EGGS as readonly string[]).includes(id);
}

export function isHomeEgg(id: EggId): id is HomeEgg {
  return (HOME as readonly string[]).includes(id);
}

/** The latest find, for the toast. A new object each time, so React sees the change. */
export type Find = { id: EggId; count: number; at: number };

const KEY = "eggs.v1";
const listeners = new Set<() => void>();
let found: readonly EggId[] = load();
let latest: Find | null = null;

function load(): EggId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? EGGS.filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

export function getFoundEggs(): readonly EggId[] {
  return found;
}

export function getLatestFind(): Find | null {
  return latest;
}

export function subscribeEggs(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Marks an egg as found. Does nothing if it was found before. */
export function findEgg(id: EggId): void {
  if (found.includes(id)) return;

  found = EGGS.filter((egg) => egg === id || found.includes(egg));
  latest = { id, count: found.length, at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Private mode or storage full: progress lasts for this visit only.
  }
  for (const listener of listeners) listener();
}
