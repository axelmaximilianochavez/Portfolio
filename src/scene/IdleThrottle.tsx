import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

/** No input for this long = the visitor is reading, not exploring. */
const IDLE_AFTER_MS = 3000;
/** Frame rate while idle. The scene keeps moving, just less often. */
const IDLE_FPS = 30;

const INPUT_EVENTS = [
  "pointermove",
  "pointerdown",
  "wheel",
  "scroll",
  "keydown",
  "touchstart",
  "touchmove",
  "resize",
  "popstate",
] as const;

/**
 * Drives the render loop for `frameloop="demand"`: every display frame while
 * the visitor interacts, IDLE_FPS once they stop. Reading the page at 120 fps
 * burns battery and heats phones for no visible gain.
 */
export function IdleThrottle({ onActiveChange }: { onActiveChange: (active: boolean) => void }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    let lastInput = performance.now();
    let lastFrame = 0;
    let active = true;
    let id = 0;

    const poke = () => {
      lastInput = performance.now();
    };
    for (const name of INPUT_EVENTS) window.addEventListener(name, poke, { passive: true });

    const loop = (now: number) => {
      const isActive = now - lastInput < IDLE_AFTER_MS;
      if (isActive !== active) {
        active = isActive;
        onActiveChange(active);
      }
      // Small slack so a 60 Hz screen lands on every 2nd frame, not every 3rd.
      if (active || now - lastFrame >= 1000 / IDLE_FPS - 2) {
        lastFrame = now;
        invalidate();
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(id);
      for (const name of INPUT_EVENTS) window.removeEventListener(name, poke);
    };
  }, [invalidate, onActiveChange]);

  return null;
}
