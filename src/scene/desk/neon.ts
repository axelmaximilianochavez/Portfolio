/**
 * Neon sign clicks. Each click flickers the tube and moves to the next colour.
 * A store, not component state, so the terminal can poke it too.
 */
export const neon = { clicks: 0, flickerAt: -Infinity };

const listeners = new Set<() => void>();

export function getNeonClicks(): number {
  return neon.clicks;
}

export function subscribeNeon(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function bumpNeon(): void {
  neon.clicks += 1;
  neon.flickerAt = performance.now() / 1000;
  for (const listener of listeners) listener();
}

/** Flicker without changing colour. */
export function flickerNeon(): void {
  neon.flickerAt = performance.now() / 1000;
}

/** Extra colours after the route's own accent. */
export const NEON_COLORS = ["#ff5fa2", "#ffb347", "#7cff6b", "#b388ff", "#ff4d4d"];

/**
 * Brightness during a flicker, 0..1. Hand-made pattern of 40ms steps so it
 * stutters like a real tube warming up, not a smooth fade.
 */
const PATTERN = [1, 0, 1, 0.15, 0, 0, 1, 0.3, 1, 0, 0.6, 1, 0, 1, 1, 0.5, 1];
const STEP = 0.04;

export function flickerLevel(): number {
  const t = performance.now() / 1000 - neon.flickerAt;
  if (t < 0 || t >= PATTERN.length * STEP) return 1;
  return PATTERN[Math.floor(t / STEP)];
}
