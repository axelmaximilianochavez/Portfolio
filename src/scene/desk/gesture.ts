/**
 * What the figure is doing with its right arm.
 *
 * A separate module from the animation itself for the same reason the typing
 * burst and the lofi transport are: the click handler, the render loop and the
 * command palette all need the state, and none of them should own it. The render
 * loop reads `pose` every frame without a re-render; the palette subscribes,
 * because a DOM label can't poll.
 */

/**
 * Damped 0→1 blend between the typing pose and the thumbs-up pose.
 *
 * `target` is what was asked for, `pose` is where the arm actually is. Keeping
 * both here rather than in a ref means whoever advances it doesn't have to be the
 * same component that reads it — the hand and the arm are separate components
 * consulting one number.
 */
export const gesture = { target: 0, pose: 0 };

const listeners = new Set<() => void>();

/**
 * Moves `pose` toward `target` (snaps under reduced motion). Call once per frame
 * from whichever figure is on screen.
 */
export function advanceGesture(delta: number, still: boolean): number {
  gesture.pose = still
    ? gesture.target
    : gesture.pose + (gesture.target - gesture.pose) * (1 - Math.exp(-6 * delta));
  return gesture.pose;
}

export function isThumbsUp(): boolean {
  return gesture.target === 1;
}

export function subscribeGesture(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let cheerTimer = 0;

function setTarget(value: 0 | 1): void {
  gesture.target = value;
  for (const listener of listeners) listener();
}

/** Returns the new state, so a caller can reflect it without a second source. */
export function toggleThumbsUp(): boolean {
  // A manual toggle wins over a running cheer.
  window.clearTimeout(cheerTimer);
  setTarget(gesture.target === 1 ? 0 : 1);
  return gesture.target === 1;
}

/** Thumbs up for a moment, then back to typing. An arm already up stays up. */
export function cheer(ms = 4000): void {
  if (gesture.target === 1) return;
  setTarget(1);
  window.clearTimeout(cheerTimer);
  cheerTimer = window.setTimeout(() => setTarget(0), ms);
}
