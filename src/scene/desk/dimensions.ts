/**
 * Every measurement for the workspace, in metres, with the origin at the
 * centre of the desk surface: y = 0 is the desktop, +z is toward the viewer
 * (where the person sits), -z is the far edge (where the monitor stands).
 *
 * Real units on purpose. When you want a 32" ultrawide instead of the default,
 * change SCREEN here and everything else stays put.
 */

/**
 * Sit-stand desk.
 *
 * Narrowed from 2.4m to 1.8m — a standard standing-desk width, and the 2.4m top
 * made the 38" ultrawide look lost on a runway. Change `width`/`depth` here if
 * yours differs; everything else is placed relative to these.
 *
 * `height` is the desktop's *current* height. A real one travels roughly
 * 0.62–1.27m; 0.74 is normal sitting height, which is what the seated figure is
 * posed for. The telescoping columns are drawn as three nested segments, so
 * raising this value makes them extend rather than stretch.
 */
export const DESK = {
  width: 1.8,
  depth: 0.75,
  thickness: 0.04,
  /** Floor is this far below the desktop. */
  height: 0.74,
  /** Distance from centre to each leg column. */
  columnX: 0.62,
  /** Cross-section of each telescoping segment, widest (bottom) first. */
  columnSizes: [0.1, 0.084, 0.068],
  footLength: 0.58,
  footWidth: 0.07,
  footHeight: 0.032,
  /**
   * Frame crossbar, relative to the desktop. Kept high — just under the top,
   * where sit-stand frames actually put it, and clear of the subwoofer on the
   * floor below.
   */
  crossbarY: -0.2,
};

/**
 * Height-adjust keypad, mounted under the desktop at the near-right corner.
 * Up/down plus four presets and a small height readout.
 */
export const KEYPAD = {
  x: 0.6,
  width: 0.13,
  height: 0.035,
  depth: 0.055,
};

/**
 * 38" ultrawide, 3840×1600 (2.4:1) — the LG 38"-class panel.
 *
 * Derived from the diagonal rather than eyeballed: 38in = 0.9652m, and for a
 * 2.4:1 ratio height = diag / √(2.4² + 1) = diag / 2.6, so
 *   height = 0.371m, width = 2.4 × 0.371 = 0.891m
 * which matches the ~89.8 × 37.4cm active area on the real hardware.
 *
 * (The previous values were labelled 27" but described a 1.06 × 0.60m panel —
 * a 48" diagonal. The label was wrong, not the maths.)
 */
export const SCREEN = {
  width: 0.891,
  height: 0.371,
  /** Thin-bezel era: ~12mm. */
  bezel: 0.012,
  /** Distance from the desk's far edge. */
  z: -0.26,
  /**
   * Height of the panel's centre above the desktop. Higher than the old
   * pedestal allowed — the whole point of an arm is that it floats the panel
   * clear of the surface at proper eye level.
   */
  centreY: 0.36,
};

/**
 * Monitor arm: rear desk clamp, vertical post, horizontal boom, VESA head.
 * Replaces the pedestal stand, which frees the desk surface behind the keyboard.
 */
export const ARM = {
  /** Clamp sits on the desk's far edge. */
  clampZ: -0.335,
  clampWidth: 0.07,
  postHeight: 0.44,
  postRadius: 0.021,
  /** Boom reaches forward from the post to the panel's back. */
  boomLength: 0.2,
  boomRadius: 0.017,
};

/**
 * Monitor light bar (BenQ ScreenBar / Xiaomi style): clamps to the top of the
 * panel and throws light forward and DOWN onto the desk, never back at the
 * viewer's eyes. That downward-forward beam is the whole point of the product,
 * and it's why the spotlight below aims at the desk rather than outward.
 */
export const BAR = {
  length: 0.45,
  diameter: 0.026,
  /** Forward of the panel face, so the beam clears the screen. */
  zOffset: 0.07,
  /** Clearance above the panel's top edge. */
  yGap: 0.018,
};

/**
 * Full-size keyboard with a numpad — a Logitech MX Keys-class board.
 *
 * Real full-size boards are ~43cm wide, and the layout is four clusters with
 * gaps between them, not one uniform grid. The clusters are laid out in
 * Keyboard.tsx; these are the overall dimensions.
 */
export const KEYBOARD = {
  width: 0.435,
  depth: 0.132,
  thickness: 0.02,
  /** Shifted left of centre so the mouse and notebook get the right-hand space. */
  x: -0.05,
  z: 0.22,
  /** Key pitch — 19mm on a real board. */
  pitch: 0.019,
  keyGap: 0.0032,
};

/** MX Master-class mouse: tall, sculpted, thumb wheel on the left flank. */
export const MOUSE = {
  x: 0.3,
  z: 0.19,
  width: 0.068,
  length: 0.125,
  height: 0.048,
};

/**
 * Logitech-style 2.1 set: two satellites flanking the monitor on the desk, and
 * the subwoofer on the floor under the desk where it actually lives.
 */
export const SPEAKERS = {
  satelliteX: 0.6,
  satelliteZ: -0.2,
  satWidth: 0.082,
  satHeight: 0.2,
  satDepth: 0.09,
  subSize: 0.24,
  /**
   * Beside the desk's left end rather than in the footwell.
   *
   * Under the desktop there is genuinely no light — the desk blocks the screen
   * bar's beam and the room light is dim, so the cabinet resolved to near-black at any
   * plausible albedo. Rather than invent an under-desk lamp or fake the albedo up
   * to grey, it sits just outside the left leg where the rim light reaches it,
   * which is a normal spot for a 2.1 sub anyway.
   */
  subX: -1.02,
  subZ: 0.02,
};

/** Headphone stand on the right of the desk, cans hanging from the yoke. */
export const HEADPHONES = {
  x: 0.72,
  z: -0.05,
  standHeight: 0.28,
  cupRadius: 0.05,
};

/**
 * A5 sketchbook, open flat, with a pen resting on it.
 *
 * Moved right, out from under the mouse — at x 0.42 the page block and the
 * mouse occupied the same 7cm of desk and the mouse appeared to be sitting on
 * the paper. It now lives right of the mouse, in front of the headphone stand.
 */
export const NOTEBOOK = {
  x: 0.62,
  z: 0.25,
  /** Open across two A5 pages. */
  width: 0.3,
  depth: 0.21,
  thickness: 0.012,
  /** Rotation on the desk, radians. */
  yaw: -0.22,
};

/**
 * Bookshelf against the back wall, off the desk's left end.
 *
 * Placed to fill the dead space behind and above the desk, which at the wide
 * shot was a large black void. Its origin is at the FLOOR, not the desktop, so
 * the group gets positioned at -DESK.height.
 */
export const SHELF = {
  x: -1.32,
  z: -1.15,
  width: 0.92,
  height: 1.5,
  depth: 0.29,
  boardThickness: 0.026,
  /** Number of open bays between the boards. */
  bays: 4,
};

/** Back wall, so the shelf has something to stand against. */
export const ROOM = {
  wallZ: -1.95,
  wallWidth: 14,
  wallHeight: 5,
};

/**
 * Gaming tower in the footwell.
 *
 * The footwell is the one place in this scene with no light — the desktop blocks
 * the screen bar and the room light is dim, which is exactly why the subwoofer had to
 * move out. An RGB case is the opposite problem: it makes its own light, so it
 * both reads perfectly down there AND finally lights the footwell.
 *
 * Mid-tower proportions, clear of the leg column at DESK.columnX and of the
 * chair's caster spread.
 */
export const PC = {
  x: 0.4,
  z: -0.14,
  width: 0.22,
  height: 0.46,
  depth: 0.44,
};

/**
 * Two snowboards mounted upright on the back wall.
 *
 * Upright, not flat: at 1.55m a horizontal deck needs more wall than the camera
 * can see. Standing, each occupies only its ~0.30m nose width.
 *
 * `x` values were chosen by projecting the camera by hand: the bookshelf sits at
 * z -1.15, well in front of the wall, and from this angle it hides the wall both
 * behind and to the right of itself — a sightline to wall x -1.4 still passes
 * through it. Past about x -2.6 the ray misses, so these land in the large empty
 * region left of the shelf, around screen x 540 and 615.
 */
export const SNOWBOARDS = {
  /** Centre height, keeping the deck inside the wall's visible band. */
  y: -0.12,
  length: 1.55,
  /** Widest point, near the contact points inside each tip. */
  noseWidth: 0.3,
  /** Narrowest point at the centre — this difference IS the sidecut. */
  waistWidth: 0.245,
  /** Blunt rounded tips rather than points. */
  tipWidth: 0.05,
  thickness: 0.016,
  boards: [
    { x: -3.45, roll: Math.PI / 2 - 0.06, palette: "green" as const },
    { x: -2.85, roll: Math.PI / 2 + 0.05, palette: "brown" as const },
  ],
};

/**
 * Neon sign on the back wall, in the gap between the bookshelf and the keyboard
 * planks.
 *
 * Placement verified by projecting the camera rather than guessing. Two things
 * constrain it: the bookshelf sits at z -1.15, well in front of the wall, so it
 * hides the wall to its right as well as behind it — a sightline to wall x -0.93
 * clears it, further left does not. And the monitor (x -0.46..0.46, top edge at
 * y 0.545) covers the wall behind it, so the sign has to sit above that line.
 * x -0.62 / y 0.36 lands in the clear band at roughly screen x 950–1080.
 */
export const SIGN = {
  x: -0.62,
  y: 0.36,
  width: 0.62,
  height: 0.2,
  /** Corner radius of the tube outline. */
  radius: 0.045,
  /** Neon tube thickness. */
  tube: 0.0085,
  /** Stand-off from the wall face. */
  standoff: 0.05,
};

/** Snow helmet with goggles, sitting on top of the bookshelf. */
export const HELMET = {
  radius: 0.115,
};

/**
 * Floating wall shelves above the monitor, displaying the mechanical keyboards
 * and controllers. Two planks, since one row of three boards looks like stock.
 */
export const KB_SHELF = {
  /**
   * Right of the monitor, not above it. Above meant the planks projected to the
   * very top of the frame and clipped — under a downward-looking camera, distant
   * objects land HIGHER on screen than nearer ones at the same world height, so
   * "just above the monitor" is much higher in frame than it sounds. Dropping
   * them instead would bury them behind the panel.
   *
   * At x 1.0 the planks ran off the right edge (screen ~1300–1540 on a 1523-wide
   * frame). x 0.35 puts them at ~1140–1360, clear.
   */
  x: 0.35,
  width: 0.86,
  depth: 0.17,
  thickness: 0.022,
  /**
   * Plank heights above the desktop. The upper one was at 1.06 and clipped off
   * the top of the frame — the wall's visible band ends near y 1.3, and the
   * boards sit above the plank.
   */
  /**
   * Counterintuitively these sit BELOW the monitor's own height yet still render
   * above it: the wall is 1.7m further from the camera, and under a downward
   * view distant geometry projects higher. At y 0.30/0.60 the planks land at
   * screen y ~138/~74, while the monitor's top edge is at ~225.
   */
  levels: [0.3, 0.6],
};

/**
 * Die-cast toys. Woven-by-Toyota route only.
 *
 * Parked in the empty band between the keyboard and the monitor — z -0.25..0.0 is
 * bare desk, since the deskmat starts at z 0.02 and the monitor is up on its arm.
 *
 * The x values dodge two things that a plan view doesn't make obvious: the right
 * speaker occupies x 0.5..0.62 at desk level, and the monitor arm's base sits at
 * x ±0.05 / z -0.30..-0.24. Both were collisions in the first layout.
 *
 * Sizes are toy sizes, roughly 1:26 — deliberately not to a single consistent
 * scale, because a real shelf of die-casts never is.
 */
export const CARS = {
  sports: {
    x: 0.38,
    z: -0.16,
    yaw: -0.22,
    length: 0.17,
    width: 0.068,
    bodyHeight: 0.026,
    /**
     * Oversized on purpose. Scaled wheels make a small model look like a
     * miniature real car; chunky ones make it look like a toy, which is what
     * these are. It's also what stops them reading as dark tabs under a slab.
     */
    wheelRadius: 0.017,
    paint: "#a8323c",
  },
  suv: {
    x: 0.16,
    z: -0.185,
    yaw: 0.35,
    /**
     * Longer and lower than the first attempt. At 0.165 long and 0.074 tall it
     * was a 0.45 height-to-length ratio, which is a stubby box; a real 4×4 is
     * nearer 0.38, and the extra length is most of what turns the stack of tiers
     * into a vehicle.
     */
    length: 0.185,
    width: 0.076,
    bodyHeight: 0.032,
    wheelRadius: 0.021,
    paint: "#b3a785",
  },
};

/**
 * Single-board computer with a CAN interface stacked on it. Woven route only.
 *
 * Real board footprint (85 × 56mm), in front of the toys where the desk is clear
 * of the deskmat (which begins at z 0.02) and of the mouse.
 */
export const PI_BOARD = {
  x: 0.26,
  z: -0.04,
  yaw: 0.18,
  width: 0.085,
  depth: 0.056,
  /** Height of the stacked board above the desk, i.e. the standoff length. */
  hatY: 0.017,
};

/**
 * Phone, face-up on the desk. Rakuten route only.
 *
 * Real handset proportions (147 × 71 × 8mm). Placed right of the deskmat's edge
 * (which ends at x 0.45) and forward of the notebook, in the one patch of desk
 * that nothing else occupies — the mug is at x -0.4, the mouse at 0.3, the
 * notebook at 0.62 / z 0.25, the headphone stand at 0.72 / z -0.05.
 */
export const PHONE = {
  x: 0.5,
  z: 0.03,
  width: 0.071,
  height: 0.147,
  thickness: 0.008,
  /** Turned off-square: nobody sets a phone down parallel to the desk edge. */
  yaw: -0.32,
};

/**
 * The same handset, propped in a stand instead of lying flat. THECOO route only.
 *
 * Body size comes from PHONE — one handset shape, reused. Placed forward of the
 * right speaker (which occupies x 0.5..0.62 / z -0.24..-0.10) and right of the
 * monitor's silhouette, so a 13cm-tall object standing on the desk doesn't obscure
 * the screen behind it.
 */
export const APP_PHONE = {
  x: 0.47,
  z: -0.04,
  yaw: -0.35,
  /** Lean back from vertical, in radians. ~28°, which is what a desk stand gives. */
  lean: -0.49,
};

/**
 * Standards plaque. Rakuten route only.
 *
 * Grouped with the phone rather than parked on the far side of the desk: they are
 * two halves of the same story, and the right of the frame is also where this
 * route's text column isn't.
 *
 * The obvious spot — left of the monitor, behind the mug — was tried first and is
 * hidden behind the seated figure's HEAD from this route's camera. Ray-cast the
 * sightline instead of trusting the plan view: the head is 11cm across and sits
 * right on the line between the camera and that half of the desk.
 *
 * `yaw` points it roughly at the route's camera (~10° off the desk's z axis from
 * here), left slightly off-square so it reads as placed rather than staged.
 */
export const BADGE = {
  x: 0.45,
  z: -0.2,
  width: 0.1,
  height: 0.065,
  /** Leans back from vertical, resting in its wedge. */
  lean: -0.26,
  yaw: 0.25,
};

/**
 * Deskmat under the keyboard and mouse. Not requested, but no one who cares
 * about keyboards runs bare desk — and it gives the surface a tonal break.
 */
export const DESKMAT = {
  x: 0.05,
  z: 0.19,
  width: 0.8,
  depth: 0.34,
};

/**
 * 14" MacBook Pro (31.3 × 22.1 × 1.55cm) closed in a vertical stand — clamshell
 * mode, driving the ultrawide.
 *
 * Standing on its long edge, so it's 0.313 tall in its own axis and only 15.5mm
 * thick. Turned side-on (width running front-to-back) because that way it eats
 * ~2cm of desk width instead of 31, which is the whole reason people use these
 * stands.
 */
export const MACBOOK = {
  x: -0.78,
  z: -0.02,
  /** Long edge — vertical extent is the 22.1cm dimension. */
  length: 0.313,
  height: 0.221,
  thickness: 0.0155,
  standBaseHeight: 0.012,
};

/**
 * Seated proportions, derived from the desk rather than guessed. With a 0.74m
 * desktop and a ~0.45m seat: shoulders land ~1.05m off the floor and eye level
 * ~1.20m, which is +0.31 and +0.50 relative to the desktop. Getting this wrong
 * is what makes a figure read as a snowman instead of a person — the head has
 * to clear the desk by roughly half a metre, not a third.
 */
export const PERSON = {
  /** Seated position, in front of the desk. */
  z: 0.78,
  x: 0,
  headRadius: 0.112,
  /** Head centre, above the desktop. */
  headY: 0.52,
  neckY: 0.4,
  shoulderY: 0.3,
  shoulderHalfWidth: 0.21,
  torsoWidth: 0.44,
  torsoHeight: 0.6,
  torsoDepth: 0.27,
  /** Torso centre — spans the seat up to the shoulder line. */
  torsoY: 0.02,
  /** Palm centre. Sits at the keyboard's near edge, fingers reaching onto it. */
  handZ: 0.31,
  handSpread: 0.1,
  armRadius: 0.04,

  /**
   * Four fingers per hand, plus the thumb below.
   *
   * The thumb exists for exactly one reason: the figure can give a thumbs-up when
   * you tap it on the shoulder, and that gesture is unreadable without one. It
   * stays tucked alongside the hand the rest of the time.
   */
  fingerCount: 4,
  fingerRadius: 0.0075,
  fingerLength: 0.045,
  /** Knuckle row, where the finger groups pivot. */
  knuckleZ: 0.26,
  knuckleY: 0.021,
  fingerPitch: 0.021,

  /** Inset from the palm's centre toward the body's midline. */
  thumbX: 0.048,
  /**
   * CAPSULE MIDDLE SECTION, not the total length — CapsuleGeometry adds `radius`
   * at each end, so the thumb is really 0.034 + 2 × 0.009 = 5.2cm long and 1.8cm
   * thick. Worth stating, because reading these as totals is what made the first
   * attempt an 8.9cm, 2.4cm-thick thumb that was longer AND fatter than the
   * fingers next to it.
   *
   * Sized against a finger (6cm long, 1.5cm thick): shorter, and 20% thicker,
   * which is the proportion a real thumb has.
   *
   * The lower bound is not taste, it's visibility. A raised thumb has to project
   * past the closed fist or the gesture doesn't exist, and this hand is shallow —
   * projecting the joint chain through the actual camera, 5.2cm rooted at
   * `handZ - 0.042` puts the tip 11px clear of the folded fingers at the widest
   * shot. Much smaller than this and it disappears into the fist.
   */
  thumbLength: 0.034,
  thumbRadius: 0.009,
};

/**
 * Task chair. The seat sits 0.45m off the floor, which is -0.29 relative to the
 * 0.74m desktop, and the five-star base spreads at floor level.
 */
export const CHAIR = {
  /** Pedestal and seat centre, under the person. */
  z: 0.84,
  backZ: 1.0,
  seatY: -0.29,
  seatWidth: 0.46,
  seatDepth: 0.44,
  seatThickness: 0.07,
  backWidth: 0.4,
  backHeight: 0.36,
  columnRadius: 0.028,
  /** Hub height for the star base. */
  baseY: -0.68,
  legLength: 0.29,
  legCount: 5,
  casterRadius: 0.026,
};

/**
 * Hologram projector. Holocron Archive project only.
 *
 * Same free patch of desk as the stand phone: right of the monitor, in front
 * of the right speaker. The cube floats at `floatY` above the desk.
 */
export const HOLO = {
  x: 0.48,
  z: -0.02,
  baseRadius: 0.045,
  baseHeight: 0.022,
  cube: 0.07,
  floatY: 0.15,
};

/**
 * Model plane on a stand. Landfall project only.
 *
 * Where the toy cars sit on the Woven route: under the screen, between the
 * keyboard and the monitor arm. Nose toward the front left, so the camera
 * sees it side-on.
 */
export const PLANE = {
  x: 0.2,
  z: -0.15,
  yaw: Math.PI + 0.5,
  /** Height of the plane above the desk. */
  y: 0.1,
};

/**
 * Globe on top of the bookshelf, right of the helmet. Landfall project only.
 * Up there it is in view from the project camera; on the desk the seated
 * figure hides anything left of the keyboard.
 */
export const GLOBE = {
  x: SHELF.x + 0.31,
  z: SHELF.z + 0.01,
  /** Top of the bookshelf, in desk coordinates. */
  baseY: SHELF.height - DESK.height,
  radius: 0.08,
  /** Centre of the ball above its base. */
  centreY: 0.15,
  /** Earth's axial tilt. */
  tilt: 0.41,
};

/**
 * Glowing energy blade on a floor stand, left of the bookshelf. Holocron
 * Archive project only. Slightly forward of the shelf's front, so the shelf
 * does not hide it from the project camera.
 */
export const BLADE = {
  x: SHELF.x - SHELF.width / 2 - 0.14,
  z: SHELF.z + 0.2,
  /** Floor, in desk coordinates. */
  floorY: -DESK.height,
  /** Hilt bottom above the floor (the stand's cradle). */
  hiltY: 0.05,
  hiltLength: 0.26,
  bladeLength: 0.85,
};

/*
 * Music corner, left of the snowboards: a paper lantern, an electric guitar on
 * a stand wired to a small amp, and a plain round rug. It fills the dark left
 * side of the wide shot.
 *
 * Placed by projecting the landing shot: on wide screens they land around
 * screen x 0.15 to 0.4, below the easter egg card and above the headline.
 * Phones never see this corner.
 */

/** Paper lantern floor lamp. */
export const LANTERN = {
  x: -3.95,
  z: -1.25,
  /** Shade centre above the floor. Kept low, so the shade stays below the nav's dark band. */
  height: 0.85,
  radius: 0.2,
  /** The shade is an egg shape: this much taller than wide. */
  stretch: 1.35,
};

/** Solid body electric guitar on a floor stand. */
export const GUITAR = {
  x: -2.7,
  z: -0.5,
  /** Turned most of the way toward the camera. */
  yaw: 0.65,
  /** Leans back on the stand. */
  lean: 0.22,
  /** Bottom of the body to the tip of the long horn. */
  bodyLength: 0.45,
  bodyDepth: 0.045,
  /** Where the neck meets the body, up from the bottom. */
  neckJoint: 0.34,
  /** From the neck joint to the nut. */
  neckLength: 0.44,
  /** Bottom of the body above the floor, resting in the stand's cradle. */
  restY: 0.08,
};

/** Small practice amp to the right of the guitar, wired to it. */
export const AMP = {
  x: -2.3,
  z: -0.72,
  /** Faces the camera, turned a little toward the guitar. */
  yaw: 0.55,
  width: 0.3,
  height: 0.27,
  depth: 0.17,
};

/** Round rug under the corner. Big enough to hold the stand and the amp. */
export const RUG = {
  x: -2.9,
  z: -0.5,
  radius: 0.85,
  thickness: 0.008,
};
