import { useLocation } from "react-router";
import { findPosition } from "../data/experience";
import { cleanPath } from "../data/pageMeta";
import { findProject } from "../data/projects";

/**
 * What the scene should look like for a given route. The scene damps toward
 * these values rather than snapping, which is what makes navigation read as a
 * move rather than a cut.
 */
export type SceneTarget = {
  /** Uniform scale of the whole diorama. */
  scale: number;
  /**
   * Horizontal offset at the WIDE end of the dolly — pushes the desk aside to
   * make room for text. On scroll-driven routes this tapers toward
   * `OFFSET_X_NEAR` as the camera closes in; see the note there.
   */
  offsetX: number;
  offsetY: number;
  /** Rim light, on-screen dashboard, and neon sign colour. */
  accent: string;
  /** Text on the wall's neon sign. */
  label: string;
  /**
   * Which company's route this is, or null anywhere else.
   *
   * Lets the diorama carry set dressing specific to one job — the payment phone
   * and standards plaque on the Rakuten route — without the scene needing a
   * boolean per prop or the route table needing to know what a phone is.
   */
  slug: string | null;
  /**
   * Position along the camera dolly: 0 = wide establishing shot, 1 = screen
   * fills the frame. `null` means "follow page scroll" — the home route.
   */
  dolly: number | null;
};

/**
 * How far the page must scroll, in VIEWPORT HEIGHTS, for the dolly to run its
 * full course.
 *
 * Viewports rather than a page fraction, because this needs to track a layout
 * distance that doesn't move when content is added lower down. The home page is
 * hero (100svh) + the transparent `.reveal` run (90svh), which puts the first
 * panel's top edge at 1.9 viewports — so it enters the viewport bottom, and the
 * canvas starts being covered, at 0.9 viewports scrolled. 0.85 lands the closest
 * shot just before that.
 *
 * Still coupled to `.reveal`'s height, but no longer to anything below it: as a
 * page fraction this silently re-tuned itself twice, once when `.reveal` was
 * added and again when the Experience section was.
 */
export const DOLLY_SPAN = 0.85;

/**
 * Where the diorama sits once the camera is all the way in.
 *
 * The wide shot wants the desk pushed well right so the hero headline gets a
 * clear column, but holding that same offset at the closest shot shoves half
 * the monitor out of frame — the panel is ~1.06m wide and the close shot only
 * sees about 1.6m. So the offset tapers as the dolly closes.
 */
export const OFFSET_X_NEAR = 0.15;

const HOME: SceneTarget = {
  scale: 1,
  offsetX: 0.8,
  offsetY: 0,
  accent: "#6ee7ff",
  label: "Axel Chavez",
  slug: null,
  dolly: null,
};

/** Resolves a route + scroll position into a dolly position. */
export function dollyAt(target: SceneTarget, scrolledViewports: number): number {
  return target.dolly ?? Math.min(1, scrolledViewports / DOLLY_SPAN);
}

/**
 * Route → scene mapping. Safe to call inside the Canvas: R3F v9 bridges React
 * context across the reconciler boundary, so router hooks work in here.
 */
export function useSceneTarget(): SceneTarget {
  const pathname = cleanPath(useLocation().pathname);

  // The dolly values below are nudged up from 0.30/0.42 to hold these routes at
  // the same distance they had before the wide shot was pulled back.
  if (pathname === "/about") {
    return { ...HOME, scale: 0.82, offsetX: 0.52, offsetY: -0.04, dolly: 0.38 };
  }

  // Its own framing rather than reusing About's, so moving between the two text
  // routes still reads as the camera going somewhere.
  if (pathname === "/contact") {
    return { ...HOME, scale: 0.8, offsetX: 0.58, offsetY: -0.03, dolly: 0.3 };
  }

  const workMatch = pathname.match(/^\/work\/([^/]+)$/);
  if (workMatch) {
    const post = findPosition(workMatch[1]);
    return {
      ...HOME,
      scale: 0.78,
      offsetX: 0.64,
      offsetY: -0.05,
      dolly: 0.45,
      accent: post?.accent ?? HOME.accent,
      label: post?.company ?? HOME.label,
      slug: post?.slug ?? null,
    };
  }

  // Side projects: same framing as the work pages.
  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const project = findProject(projectMatch[1]);
    return {
      ...HOME,
      scale: 0.78,
      offsetX: 0.64,
      offsetY: -0.05,
      dolly: 0.45,
      accent: project?.accent ?? HOME.accent,
      label: project?.name ?? HOME.label,
      slug: project?.slug ?? null,
    };
  }

  return HOME;
}
