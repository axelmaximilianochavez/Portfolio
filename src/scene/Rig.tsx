import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import { getFocus, isGamingShot, type Poi } from "./cameraFocus";
import { isReducedMotion } from "./quality";
import { dollyAt, useSceneTarget } from "./sceneConfig";
import { useScrollViewports } from "./useScrollViewports";

/**
 * Camera keyframes for the dolly, in the workspace's metre-scale coordinates
 * (y = 0 is the desktop).
 *
 * This is a THREE-QUARTER rear view, not a straight-on one: the camera sits well
 * out to the person's right and low — roughly desk height by the close shot.
 * That geometry is what makes the hands visible. From directly behind, the
 * torso and chair sit between the lens and the keyboard and the hands are
 * simply occluded; swinging wide means the sightline passes *beside* the body
 * instead of through it, and dropping low means the keyboard is seen across its
 * surface rather than straight down onto it.
 *
 * Tilting the desk would be the other way to expose the keyboard, and it would
 * look broken — desks are level and the mug would slide off.
 */
const SHOTS: { pos: Vector3; target: Vector3 }[] = [
  // Landing shot: ~30° elevation, ~31° round to the person's right.
  //
  // Two jobs. The tilt has to be steep enough to look down ONTO the desk —
  // shallower than this and the figure's back fills the middle of the frame and
  // the workspace itself is barely legible. It also has to be steep enough to
  // put the floor in view, or the chair's base and casters fall below the bottom
  // edge and the chair reads as a floating slab.
  { pos: new Vector3(1.8, 1.9, 2.85), target: new Vector3(0.05, -0.08, 0.02) },
  { pos: new Vector3(1.3, 0.8, 1.8), target: new Vector3(0.05, 0.22, 0.0) },
  // Close shot stays WIDE in x (0.95) rather than swinging in toward centre.
  // Coming in over the midline puts the head between the lens and the hands and
  // fills the frame with the back of a skull; holding out at the person's right
  // keeps the sightline past the shoulder, onto the keys.
  //
  // The target sits slightly BELOW the hands so they land above frame centre —
  // the content sheet covers the bottom of the viewport as the page scrolls, so
  // anything worth seeing has to be composed into the upper half.
  // ~1.7m out, framing about 2.3m across: shoulder on one side, hands on the
  // keys, monitor on the other — the reference photo's composition. Closer than
  // this turns into a macro shot of knuckles and loses both person and screen.
  //
  // The target is level with the hands so they land mid-frame. Fitting the hands
  // AND the monitor's full height needs 0.71m of vertical span, which would push
  // the hands to the frame's bottom edge — exactly where the content sheet clips
  // it. Hands mid-frame wins; the monitor's top bezel crops instead.
  { pos: new Vector3(1.15, 0.6, 1.25), target: new Vector3(0.05, 0.06, 0.12) },
];

/** Reused across frames so the dolly allocates nothing. */
const pos = new Vector3();
const target = new Vector3();

/**
 * Solves the camera pose for a point of interest against the LIVE camera.
 *
 * Framing distance is computed here rather than stored per POI because the
 * answer depends on the viewport: the horizontal half-angle is the vertical one
 * times the aspect ratio, so a 21:9 window is limited by height and a portrait
 * phone by width, and the same hardcoded distance would clip on one or waste
 * most of the frame on the other. Solving both and taking the larger fits the
 * object either way.
 */
function solvePoi(poi: Poi, camera: PerspectiveCamera, outPos: Vector3, outTarget: Vector3) {
  const halfV = Math.tan(MathUtils.degToRad(camera.fov) / 2);
  const halfH = halfV * camera.aspect;
  const distance =
    Math.max(poi.frame.h / 2 / halfV, poi.frame.w / 2 / halfH) * poi.margin +
    poi.near;

  outPos.copy(poi.dir).multiplyScalar(distance).add(poi.target);
  outTarget.copy(poi.target);
}

/**
 * Samples the keyframe path at t ∈ [0,1]. Piecewise linear between shots,
 * which is fine because the damping below is what the eye actually reads.
 */
function sampleDolly(t: number, outPos: Vector3, outTarget: Vector3) {
  const clamped = MathUtils.clamp(t, 0, 1);
  const span = clamped * (SHOTS.length - 1);
  const i = Math.min(SHOTS.length - 2, Math.floor(span));
  const f = span - i;

  outPos.lerpVectors(SHOTS[i].pos, SHOTS[i + 1].pos, f);
  outTarget.lerpVectors(SHOTS[i].target, SHOTS[i + 1].target, f);
}

type RigProps = {
  /** How far the camera drifts with the pointer, in metres. */
  strength?: number;
  /** Higher damps faster. */
  lambda?: number;
};

/**
 * Sole owner of the camera. Nothing else in the scene may write
 * `camera.position` — three inputs are reconciled here:
 *
 *   route  → which dolly position (or "follow scroll", on the home route)
 *   scroll → position along the dolly path
 *   pointer → small parallax drift on top
 *
 * Pointer comes from a window listener rather than R3F's `state.pointer`
 * because the canvas is `pointer-events: none` — the DOM content sits above it
 * and needs the clicks, so the canvas never sees pointermove itself.
 */
export function Rig({ strength = 0.12, lambda = 2.5 }: RigProps) {
  const scene = useSceneTarget();
  const scroll = useScrollViewports();
  const pointer = useRef({ x: 0, y: 0 });
  /** False until the first frame has snapped to the route's shot. */
  const settled = useRef(false);
  /**
   * Damped look-at point, kept between frames.
   *
   * The camera's *position* was always damped, but the target used to be applied
   * raw — fine while it only varied continuously with scroll, and wrong the
   * moment anything moves it discontinuously. Focusing a point of interest does
   * exactly that (the bookshelf's target is 1.4m from the desk's), and an
   * un-damped lookAt would whip the view around while the body glided.
   */
  const aim = useRef(new Vector3());

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const focus = getFocus();
    const still = isReducedMotion();

    if (focus) {
      solvePoi(focus, camera, pos, target);
    } else if (still) {
      // Reduced motion: hold the route's authored shot and ignore scroll
      // entirely. A camera that moves because the page moved is exactly the
      // effect the preference asks us not to produce, and it's the one piece of
      // this site's motion that a CSS media query can't reach.
      sampleDolly(scene.dolly ?? 0, pos, target);
    } else {
      // Shared with Experience, which tapers the diorama's offset along the same
      // curve — see dollyAt in sceneConfig.
      sampleDolly(dollyAt(scene, scroll.current), pos, target);
    }

    // Parallax rides on top of the dolly position, so it stays subtle at every
    // zoom level instead of fighting the framing. Halved while focused: the
    // whole point of a focused shot is that it holds still. Gone entirely under
    // reduced motion — it's the most literal form of unrequested movement here.
    // Gone in gaming mode too: the game screen must hold still while you play
    // (on a phone, each tap on the touch buttons used to swing it).
    const drift = still || isGamingShot(focus) ? 0 : focus ? strength * 0.5 : strength;
    pos.x += pointer.current.x * drift;
    pos.y += pointer.current.y * drift * 0.5;

    // Damping is itself motion: under the preference, changes cut instead of
    // gliding, so choosing a shot from the palette is instantaneous.
    if (settled.current && !still) {
      camera.position.x = MathUtils.damp(camera.position.x, pos.x, lambda, delta);
      camera.position.y = MathUtils.damp(camera.position.y, pos.y, lambda, delta);
      camera.position.z = MathUtils.damp(camera.position.z, pos.z, lambda, delta);

      aim.current.x = MathUtils.damp(aim.current.x, target.x, lambda, delta);
      aim.current.y = MathUtils.damp(aim.current.y, target.y, lambda, delta);
      aim.current.z = MathUtils.damp(aim.current.z, target.z, lambda, delta);
    } else {
      // A deep-linked load should open at the route's shot, not fly to it.
      camera.position.copy(pos);
      aim.current.copy(target);
      settled.current = true;
    }

    camera.lookAt(aim.current);
  });

  return null;
}
