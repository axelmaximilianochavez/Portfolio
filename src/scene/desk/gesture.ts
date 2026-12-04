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

export function isThumbsUp(): boolean {
  return gesture.target === 1;
}

export function subscribeGesture(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Returns the new state, so a caller can reflect it without a second source. */
export function toggleThumbsUp(): boolean {
  gesture.target = gesture.target === 1 ? 0 : 1;
  for (const listener of listeners) listener();
  return gesture.target === 1;
}
