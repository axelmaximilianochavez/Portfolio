import {
  APP_PHONE,
  GLOBE,
  HOLO,
  PLANE,
  BADGE,
  BLADE,
  CARS,
  DESK,
  KB_SHELF,
  PC,
  PHONE,
  PI_BOARD,
  ROOM,
  SCREEN,
  SHELF,
  SIGN,
  SNOWBOARDS,
} from "./desk/dimensions";

/**
 * "Look at" points for the command palette — a guided tour of the workspace.
 *
 * A point of interest is NOT a camera position. It is a target plus a direction
 * to view it from plus how much has to fit in frame; the Rig solves for the
 * distance every frame against the live camera. That matters because the right
 * distance depends on the viewport: the same object needs a bigger pull-back on
 * a portrait phone than on a 21:9 monitor, and hardcoded positions would clip on
 * one or waste half the frame on the other.
 *
 * Coordinates are diorama-local (see desk/dimensions.ts). While a POI is
 * focused, Experience parks the diorama at identity, so local == world.
 *
 * The directions are not decorative either. Each was solved by ray-casting the
 * sightline against boxes for the desktop, monitor, bookshelf, chair and seated
 * figure — the naive "view it from the front" answer is occluded for two of
 * these, and the screen in particular has to swing ~42° off-axis to clear the
 * person's head. Straight-on would frame the back of a skull.
 */
/**
 * Plain x/y/z instead of three's Vector3. The menu imports this file, and
 * importing three here would make the whole library load before any text.
 */
export type Vec3 = { readonly x: number; readonly y: number; readonly z: number };

export type Poi = {
  id: PoiId;
  /** Point the camera aims at. */
  target: Vec3;
  /** Unit vector from target toward the camera. */
  dir: Vec3;
  /** What must fit in frame, in metres. */
  frame: { w: number; h: number };
  /** Breathing room around `frame`. 1 = edge-to-edge. */
  margin: number;
  /**
   * Kept out of the command palette. Undefined means listed like everything else.
   *
   * These are the easter eggs: the payment phone and the standards plaque exist
   * only on the Rakuten route and are meant to be FOUND, by noticing the cursor
   * change over something on the desk. Listing them in the palette would hand
   * them over, which defeats the point of hiding them.
   *
   * They still focus through the same `focusPoi` path as everything else — the
   * only difference is that nothing advertises them.
   */
  hidden?: boolean;
  /**
   * How far the object's NEAR face sits from `target`, toward the camera.
   *
   * The framing solve is a similar-triangles calculation about the target point,
   * which quietly assumes the object is flat. For a deep object viewed from close
   * range that assumption is badly wrong: the gaming PC is 0.44m deep, so its
   * front panel is 0.22m nearer than the point being measured to, and at a
   * solved distance under a metre that alone crops it out of frame. Adding the
   * half-depth back moves the *near face* to where the solve wanted the centre.
   *
   * Flat things on the wall leave this at 0.
   */
  near: number;
};

export type PoiId =
  | "screen"
  | "terminal"
  | "gaming"
  | "gamingFull"
  | "keyboard"
  | "sign"
  | "shelf"
  | "keyboards"
  | "snowboards"
  | "pc"
  | "phone"
  | "badge"
  | "cars"
  | "pi"
  | "fanicon"
  | "landfall"
  | "holocube"
  | "plane"
  | "globe"
  | "blade";

const WALL_FACE = ROOM.wallZ + 0.05;

function poi(
  id: PoiId,
  target: [number, number, number],
  dir: [number, number, number],
  w: number,
  h: number,
  margin: number,
  near = 0,
  hidden = false,
): Poi {
  const length = Math.hypot(...dir);
  return {
    id,
    target: { x: target[0], y: target[1], z: target[2] },
    dir: { x: dir[0] / length, y: dir[1] / length, z: dir[2] / length },
    frame: { w, h },
    margin,
    near,
    hidden,
  };
}

export const POIS: Poi[] = [
  // 42° off-axis, not head-on: at anything under ~40° the seated figure's head
  // sits between the lens and the panel. Costs some foreshortening on a flat
  // screen, which is the cheaper of the two problems.
  poi("screen", [0, SCREEN.centreY, SCREEN.z], [0.9, 0.3, 1], 0.95, 0.42, 1.35),

  // The terminal: the left (editor) part of the screen, seen almost head-on so
  // the text is big and straight. Hidden from the palette; the monitor opens it.
  poi(
    "terminal",
    [-SCREEN.width * 0.208, SCREEN.centreY, SCREEN.z],
    [0.28, 0.12, 1],
    SCREEN.width * 0.6,
    SCREEN.height + 0.03,
    1.22,
    0,
    true,
  ),

  // Gaming mode: the whole screen, straight on, like sitting in the chair.
  // The developer rolls aside first (see Seat), so nothing blocks it. Hidden;
  // the gamepad on the desk opens it.
  poi(
    "gaming",
    [0, SCREEN.centreY, SCREEN.z],
    [0, 0, 1],
    SCREEN.width + 0.05,
    SCREEN.height + 0.05,
    1.18,
    0,
    true,
  ),
  // After Enter: the same line of sight, close enough that the monitor fills
  // almost the whole view. Only a little of the room shows around it.
  poi(
    "gamingFull",
    [0, SCREEN.centreY, SCREEN.z],
    [0, 0, 1],
    SCREEN.width + SCREEN.bezel * 2,
    SCREEN.height + SCREEN.bezel * 2,
    1.02,
    0,
    true,
  ),

  // This one is the close dolly shot's sightline, deliberately reused rather
  // than solved fresh: the first attempt came in over the deskmat from 30° and
  // the near forearm filled the bottom half of the frame. Reaching arms are the
  // occluder that a torso-shaped box misses. The Rig's closest keyframe already
  // solved that problem, so the direction here is (its pos − its target).
  //
  // Framed 1.3m wide, not 0.85: the same sightline at keyboard-only width sits
  // close enough that the arm crops back in. Wide enough to hold mug, keyboard
  // and mouse is also just a better shot.
  poi("keyboard", [0.05, 0.06, 0.12], [1.1, 0.54, 1.13], 1.3, 0.5, 1.3),

  // Approached from the RIGHT of the sign. Coming from its left puts the camera
  // inside the bookshelf's volume, which sits at x -1.78..-0.86.
  poi("sign", [SIGN.x, SIGN.y, WALL_FACE], [0.2, 0.25, 1], 0.68, 0.24, 2),

  // Frames the whole unit including the helmet on top: the shelf's origin is at
  // the floor, so it spans -DESK.height .. -DESK.height + height.
  poi(
    "shelf",
    [SHELF.x, -DESK.height + SHELF.height / 2 + 0.05, SHELF.z],
    [0.1, 0.15, 1],
    0.95,
    SHELF.height + 0.28,
    1.15,
    SHELF.depth / 2,
  ),

  poi(
    "keyboards",
    [KB_SHELF.x, (KB_SHELF.levels[0] + KB_SHELF.levels[1]) / 2 + 0.05, WALL_FACE],
    [0.15, 0.28, 1],
    KB_SHELF.width + 0.1,
    0.52,
    1.3,
    KB_SHELF.depth / 2,
  ),

  poi(
    "snowboards",
    [
      (SNOWBOARDS.boards[0].x + SNOWBOARDS.boards[1].x) / 2,
      SNOWBOARDS.y,
      WALL_FACE,
    ],
    [0.15, 0.1, 1],
    0.95,
    SNOWBOARDS.length + 0.05,
    1.15,
  ),

  // Below desktop height on purpose: the sightline has to pass UNDER the desk
  // edge, and wide in x to clear the chair's caster spread.
  poi(
    "pc",
    [PC.x, -DESK.height + PC.height / 2, PC.z],
    [0.55, 0.1, 1],
    0.3,
    PC.height + 0.06,
    1.3,
    PC.depth / 2,
  ),
  // Rakuten-only easter eggs, hidden from the palette — click the object itself.
  //
  // Viewed steeply from above, because the phone is lying flat: at desk level a
  // face-up screen is edge-on and shows nothing.
  poi("phone", [PHONE.x, PHONE.thickness, PHONE.z], [0.3, 1.0, 0.55], 0.19, 0.19, 1.2, 0, true),

  poi(
    "badge",
    [BADGE.x, 0.016 + BADGE.height / 2, BADGE.z],
    [0.55, 0.45, 1],
    BADGE.width + 0.05,
    BADGE.height + 0.04,
    1.25,
    0,
    true,
  ),

  // Woven-by-Toyota easter eggs, also hidden. Both sit flat on the desk, so both
  // are viewed from well above — at desk level a 3cm-tall board is a line.
  poi(
    "cars",
    [(CARS.suv.x + CARS.sports.x) / 2, 0.03, (CARS.suv.z + CARS.sports.z) / 2],
    [0.3, 0.85, 0.9],
    // Framed wide enough to include desk around them. These are 17cm toys built
    // from stacked boxes; shot like a product they invite scrutiny they can't
    // survive, and at this distance they read as what they are.
    0.6,
    0.34,
    1.15,
    0,
    true,
  ),

  poi(
    "pi",
    [PI_BOARD.x, PI_BOARD.hatY, PI_BOARD.z],
    [0.45, 0.9, 0.85],
    0.17,
    0.13,
    1.2,
    0,
    true,
  ),

  // THECOO easter egg. Viewed from much shallower than the desk-top props: this
  // phone stands up, so looking down on it would show the top edge and a stand.
  poi(
    "fanicon",
    [APP_PHONE.x, PHONE.height * 0.45, APP_PHONE.z],
    [0.3, 0.55, 1],
    0.13,
    0.19,
    1.25,
    0,
    true,
  ),

  // Landfall project: the same phone in the same stand, so the same shot.
  poi(
    "landfall",
    [APP_PHONE.x, PHONE.height * 0.45, APP_PHONE.z],
    [0.3, 0.55, 1],
    0.13,
    0.19,
    1.25,
    0,
    true,
  ),

  // Holocron project: the floating cube and its projector.
  poi("holocube", [HOLO.x, HOLO.floatY - 0.03, HOLO.z], [0.35, 0.5, 1], 0.17, 0.22, 1.25, 0, true),

  // Landfall project: the model plane, seen from the side and a little above.
  poi("plane", [PLANE.x, PLANE.y - 0.01, PLANE.z], [0.45, 0.45, 1], 0.24, 0.15, 1.25, 0, true),
  // Holocron project: the energy blade standing beside the bookshelf.
  poi(
    "blade",
    [BLADE.x, BLADE.floorY + BLADE.hiltY + (BLADE.hiltLength + BLADE.bladeLength) / 2, BLADE.z],
    [0.55, 0.15, 1],
    0.35,
    BLADE.hiltLength + BLADE.bladeLength + 0.1,
    1.15,
    0,
    true,
  ),

  // Landfall project: the globe on top of the bookshelf.
  poi(
    "globe",
    [GLOBE.x, GLOBE.baseY + GLOBE.centreY * 0.75, GLOBE.z],
    [0.45, 0.2, 1],
    0.26,
    0.3,
    1.2,
    0,
    true,
  ),
];

/**
 * Current focus, held outside React.
 *
 * The Rig reads this every frame from inside `useFrame`, where a re-render would
 * be pure overhead — same reason scroll position is a ref rather than state. The
 * subscription exists only for the DOM chrome that has to react (the "Esc to
 * return" chip and the content fade).
 */
const state: { current: Poi | null } = { current: null };
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/** Snapshot for `useSyncExternalStore` — stable between changes. */
export function getFocus(): Poi | null {
  return state.current;
}

export function subscribeFocus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function focusPoi(id: PoiId) {
  state.current = POIS.find((p) => p.id === id) ?? null;
  emit();
}

export function clearFocus() {
  if (!state.current) return;
  state.current = null;
  emit();
}

/** One of the two gaming mode shots (before and after launch). */
export function isGamingShot(poi: Poi | null): boolean {
  return poi?.id === "gaming" || poi?.id === "gamingFull";
}
