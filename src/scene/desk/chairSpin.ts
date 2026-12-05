import { isReducedMotion } from "@/scene/quality";
import { cheer } from "./gesture";

/**
 * Chair spin: roll back from the desk, spin once while waving, roll back in.
 *
 * Times are in seconds from `performance.now()`. The Seat group and the waving
 * arm both read `spinState()` every frame.
 */
const ROLL = 0.4;
const TURN = 1.5;
export const SPIN_TIME = ROLL + TURN + ROLL;

let startedAt = -Infinity;

function now(): number {
  return performance.now() / 1000;
}

export function isSpinning(): boolean {
  return now() - startedAt < SPIN_TIME;
}

/** Starts a spin. Ignored while one is running. */
export function spinChair(): void {
  if (isSpinning()) return;
  // Reduced motion: no spin, only the thumbs up.
  if (isReducedMotion()) {
    cheer(2000);
    return;
  }
  startedAt = now();
  // Thumbs up while facing the camera, down again before rolling back in.
  cheer((ROLL + TURN) * 1000);
}

const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * `back`: 0 at the desk, 1 rolled fully back.
 * `turn`: 0 → 1 over one full turn.
 * `wave`: 0 → 1 → 0, how much the raised hand waves.
 */
export function spinState(): { back: number; turn: number; wave: number } {
  const t = now() - startedAt;
  if (t >= SPIN_TIME || t < 0) return { back: 0, turn: 0, wave: 0 };

  const back =
    t < ROLL ? smooth(t / ROLL) : t < ROLL + TURN ? 1 : smooth(1 - (t - ROLL - TURN) / ROLL);
  const turnT = Math.min(1, Math.max(0, (t - ROLL) / TURN));
  const turn = smooth(turnT);
  const wave = Math.sin(Math.PI * turnT);

  return { back, turn, wave };
}
