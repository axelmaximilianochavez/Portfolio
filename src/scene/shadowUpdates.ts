/**
 * Shared flag for ShadowThrottle: set when the shadow map must be redrawn on
 * the next frame instead of waiting for its normal tick.
 */
let dirty = true;

export function markShadowsDirty() {
  dirty = true;
}

/** Returns the flag and clears it. */
export function takeShadowsDirty(): boolean {
  const was = dirty;
  dirty = false;
  return was;
}
