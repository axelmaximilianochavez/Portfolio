/**
 * Room lights, switched by clicking the light bar on the monitor.
 *
 * `on` is what was asked for. `level` eases 1 (on) → 0 (off) and is what the
 * lights and glowing parts read every frame. ScreenBar advances it.
 */
export const lights = { on: true, level: 1 };

const listeners = new Set<() => void>();

export function areLightsOn(): boolean {
  return lights.on;
}

export function subscribeLights(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Returns the new state. */
export function toggleLights(): boolean {
  lights.on = !lights.on;
  for (const listener of listeners) listener();
  return lights.on;
}

/** How much brighter glowing parts get in the dark: 1 with lights on. */
export function darkBoost(amount: number): number {
  return 1 + (1 - lights.level) * amount;
}
