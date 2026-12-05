import { useSyncExternalStore } from "react";

/**
 * Render quality and motion preferences.
 *
 * Two concerns, deliberately kept separate:
 *
 *   quality — how expensive the frame is allowed to be. About the GPU.
 *   motion  — whether things move on their own. About the person.
 *
 * Conflating them is a common mistake: `prefers-reduced-motion` is an
 * accessibility setting, not a performance hint, and a fast machine whose owner
 * gets motion sickness still wants the bloom.
 */

/** "min" = low with pixel ratio 1, for a phone that still can't keep up. */
export type Tier = "high" | "low" | "min";

/**
 * Initial guess at what this machine can do.
 *
 * Deliberately NOT a GPU lookup. The obvious library for this (`detect-gpu`, via
 * drei's `useDetectGPU`) fetches a benchmark table from a CDN at runtime, which
 * this project doesn't do anywhere — the in-scene typography is all CanvasTexture
 * precisely to avoid a font CDN, and adding a network round trip to decide how to
 * render would undo that. Modern browsers also mask WEBGL_debug_renderer_info to
 * a generic string, so sniffing the GPU name mostly doesn't work anyway.
 *
 * So this only catches the clear low end and leaves the rest to measured frame
 * rate. Phones start "low" on purpose: even a fast phone has a small GPU, and
 * shadows can only be chosen once, before the first frame.
 */
function detect(): Tier {
  if (typeof navigator === "undefined") return "high";

  // Phones and tablets. iOS reports no deviceMemory, so the checks below
  // miss iPhones; a touch-first screen is the reliable sign.
  if (window.matchMedia?.("(pointer: coarse)").matches) return "low";

  // Non-standard but widely shipped on Chrome/Android, and the single most
  // reliable indicator of a cheap device. Reported in GiB, rounded down.
  const memory = (navigator as { deviceMemory?: number }).deviceMemory;
  if (typeof memory === "number" && memory <= 4) return "low";

  if (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4) {
    return "low";
  }

  return "high";
}

/**
 * The tier the renderer was CREATED with, frozen for the session.
 *
 * Shadow maps can't be turned off after the fact without recompiling every
 * material in the scene, so that one decision has to be made before the first
 * frame and then left alone. Everything cheaper to change — pixel ratio, bloom —
 * follows the live tier below.
 */
export const initialTier: Tier = detect();

/**
 * Light build of the scene, fixed at load: no shadows, fewer lights, smaller
 * screen texture. These can't change later without recompiling materials.
 */
export const lite = initialTier !== "high";

let tier: Tier = initialTier;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function getTier(): Tier {
  return tier;
}

/**
 * Drop to the cheap path, permanently for this session.
 *
 * One-way on purpose. Promoting back the moment the average recovers produces a
 * loop: bloom returns, the frame rate drops, bloom leaves. A visible pop every
 * few seconds is worse than running slightly below the machine's ceiling.
 */
export function demote() {
  if (tier === "min") return;
  tier = tier === "high" ? "low" : "min";
  emit();
}

function subscribeTier(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTier(): Tier {
  return useSyncExternalStore(subscribeTier, getTier, () => initialTier);
}

/** Pixel ratio ceiling. 2 is already a cap — 3x retina would draw 9x the pixels. */
export function dprFor(value: Tier): number | [number, number] {
  if (value === "high") return [1, 2];
  // 1.5 keeps text on the monitor readable on a phone; 1 is the last resort.
  return value === "low" ? [1, 1.5] : 1;
}

/* ------------------------------------------------------------------- Motion */

const motionQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

let reduced = motionQuery?.matches ?? false;
const motionListeners = new Set<() => void>();

motionQuery?.addEventListener("change", (event) => {
  reduced = event.matches;
  for (const listener of motionListeners) listener();
});

/**
 * Readable from inside `useFrame` without a re-render, which is the whole point:
 * the camera rig, the typing hands and the screen texture all need to consult
 * this every frame, and none of them are React components that re-render.
 *
 * The CSS `@media (prefers-reduced-motion)` block in global.css covers the DOM.
 * It cannot reach any of the above — a media query has no opinion about a WebGL
 * render loop — so the same preference has to be honoured twice, in two
 * languages. That duplication is not an oversight.
 */
export function isReducedMotion(): boolean {
  return reduced;
}

function subscribeMotion(listener: () => void) {
  motionListeners.add(listener);
  return () => motionListeners.delete(listener);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, isReducedMotion, () => false);
}

/* ------------------------------------------------------------------- WebGL */

/**
 * Whether a WebGL context can be created at all.
 *
 * R3F's `<Canvas fallback>` does not cover this: that renders as the canvas
 * element's child content, which browsers show when they can't do `<canvas>` —
 * a much older and rarer failure. A browser with canvas but WebGL disabled
 * (blocklisted driver, a hardened profile, some corporate builds) would render a
 * silently blank rectangle instead, so the check has to be explicit.
 */
let webglSupport: boolean | undefined;

export function hasWebGL(): boolean {
  // The answer can't change during a visit, so probe only once.
  webglSupport ??= probeWebGL();
  return webglSupport;
}

function probeWebGL(): boolean {
  if (typeof document === "undefined") return false;

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return false;

    // Hand the probe's context back immediately. Browsers cap simultaneous
    // contexts (~16), and the real one is about to ask for its own.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
