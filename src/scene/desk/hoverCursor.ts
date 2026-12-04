/**
 * Shared owner of `document.body.style.cursor` for the scene's clickable props.
 *
 * Refcounted rather than each component setting and clearing the cursor itself.
 * `document.body.style.cursor` is a single global, so with two objects writing it
 * independently the result depends on the order R3F happens to dispatch
 * `pointerout` and `pointerover` in — move straight from the keyboard to the
 * mouse and the departing object's cleanup can wipe the arriving object's cursor,
 * leaving the pointer looking non-interactive over something clickable.
 *
 * Counting makes the order irrelevant: the cursor only resets once nothing is
 * hovered.
 */

let hovering = 0;

export function enterHover() {
  hovering += 1;
  document.body.style.cursor = "pointer";
}

export function leaveHover() {
  hovering = Math.max(0, hovering - 1);
  if (hovering === 0) document.body.style.cursor = "";
}

/** For unmount — a route change shouldn't leave the page stuck on `pointer`. */
export function resetHover() {
  hovering = 0;
  document.body.style.cursor = "";
}
