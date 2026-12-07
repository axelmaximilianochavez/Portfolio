/**
 * Easter eggs: things in the 3D scene that react to a click.
 *
 * This file lists them. Which ones a visitor found is in store/eggs.ts.
 * No three.js here, so the page can import it without loading the scene.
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
  "guitar",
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
