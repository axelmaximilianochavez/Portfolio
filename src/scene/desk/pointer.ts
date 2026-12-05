import { useEffect } from "react";

/** Pointer position, -1..1 on both axes, from the whole window. */
export const pointer = { x: 0, y: 0 };

/**
 * Keeps `pointer` up to date while mounted. Listens on the window, not the
 * canvas, because page text sits over the canvas and would block its events.
 */
export function usePointerTracking(): void {
  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const leave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  }, []);
}

/** Head turn toward the pointer: yaw and pitch in radians, 0 under reduced motion. */
export function lookAtPointer(still: boolean): { yaw: number; pitch: number } {
  if (still) return { yaw: 0, pitch: 0 };
  // The figure faces -z, so a pointer on the right (+x) needs a negative yaw.
  return {
    yaw: Math.min(0.9, Math.max(-0.9, -pointer.x * 0.9)),
    pitch: Math.min(0.25, Math.max(-0.12, pointer.y * 0.3)),
  };
}
