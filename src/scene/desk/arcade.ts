/**
 * The arcade menu on the monitor in gaming mode: the games and where things
 * sit on the screen.
 *
 * The menu is drawn on a small LW × LH pixel grid, then scaled up so it looks
 * like an old arcade screen. Positions are in those pixels, from the top-left,
 * so the drawing and the click test share one layout. No three.js here.
 */

/** Size of the low-res pixel screen (the same shape as the monitor). */
export const LW = 480;
export const LH = 200;

/** Phones get other hints: there is no keyboard. */
export const TOUCH = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/** What a key or tap did. "quit" means go back to the arcade menu. */
export type InputResult = "quit" | "handled" | "ignored";

/** What a game gives the arcade, once its bundle has loaded. */
export type Cartridge = {
  start(): void;
  stop(): void;
  /** Moves the game forward to now. Called before each draw. */
  update(): void;
  /** Draws onto the LW × LH pixel screen. */
  draw(ctx: CanvasRenderingContext2D, still: boolean): void;
  key(key: string, down: boolean): InputResult;
  /** A press or release, at fractions (0..1) from the top-left. */
  pointer(fx: number, fy: number, down: boolean): InputResult;
  /** Forget held keys, e.g. when the window loses focus. */
  releaseKeys(): void;
};

export type Game = {
  id: string;
  title: string;
  genre: string;
  blurb: string;
  /**
   * Loads the game. Each game is its own bundle, downloaded only when you
   * press PLAY. No `load` means "coming soon".
   */
  load?: () => Promise<Cartridge>;
};

/** Snowboarding is playable; Flight shows a "coming soon" screen for now. */
export const GAMES: readonly Game[] = [
  {
    id: "snowboard",
    title: "SNOWBOARDING",
    genre: "ACTION",
    blurb: "Ride 10 levels down the mountain to the onsen. Jump on the hyraxes!",
    load: () => import("./snowboard/snowboard").then((m) => m.snowboard),
  },
  {
    id: "flight",
    title: "FLIGHT",
    genre: "FLIGHT",
    blurb: "Take off and fly above the clouds with Axel.",
  },
];

export type Rect = { x: number; y: number; w: number; h: number };

export const LAYOUT = {
  list: { x: 12, y: 42, w: 216, h: 80 } as Rect,
  rows: GAMES.map((_, i): Rect => ({ x: 14, y: 48 + i * 18, w: 212, h: 16 })),
  play: { x: 12, y: 132, w: 104, h: 20 } as Rect,
  exit: { x: 124, y: 132, w: 104, h: 20 } as Rect,
  preview: { x: 244, y: 42, w: 224, h: 94 } as Rect,
  /** On the "coming soon" screen. */
  back: { x: 188, y: 132, w: 104, h: 20 } as Rect,
};

export type Hit =
  | { kind: "game"; index: number }
  | { kind: "play" }
  | { kind: "exit" }
  | { kind: "back" }
  | null;

const inside = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/**
 * What is under a point on the screen. `fx, fy` are fractions (0..1) from the
 * top-left. `playing` is the "coming soon" screen.
 */
export function hitTest(fx: number, fy: number, playing: boolean): Hit {
  const x = fx * LW;
  const y = fy * LH;
  if (playing) return inside(LAYOUT.back, x, y) ? { kind: "back" } : null;
  const index = LAYOUT.rows.findIndex((r) => inside(r, x, y));
  if (index >= 0) return { kind: "game", index };
  if (inside(LAYOUT.play, x, y)) return { kind: "play" };
  if (inside(LAYOUT.exit, x, y)) return { kind: "exit" };
  return null;
}

export function sameHit(a: Hit, b: Hit): boolean {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind) return false;
  return a.kind !== "game" || a.index === (b as { index: number }).index;
}
