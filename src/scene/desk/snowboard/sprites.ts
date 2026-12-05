/**
 * Pixel sprites for the snowboarding game, as text: one letter per pixel,
 * "." is clear. Each sprite is drawn once into a small canvas and reused.
 */

type Colors = Record<string, string>;

const RIDER_COLORS: Colors = {
  r: "#e8364a", // beanie
  R: "#a81e34",
  w: "#ffffff",
  k: "#2a1c14", // hair
  s: "#f2c09a", // skin
  G: "#1a1a2e", // goggle strap
  g: "#ffd400", // goggles
  c: "#38c8f0", // jacket
  C: "#1a88b8",
  m: "#ffb030", // mittens
  p: "#2a2f5a", // pants
  P: "#1a1d3a",
  o: "#1a1a2e", // boots
  b: "#ff5fa2", // board
  B: "#b02a6a",
};

/* prettier-ignore */
const RIDE_A = [
  "......rrrr......",
  ".....rrrrrR.....",
  ".....wwwwww.....",
  ".....kssGgg.....",
  ".....ksssss.....",
  "......sss.......",
  ".....ccccc.mm...",
  "....cccccccm....",
  "...mcCcccc......",
  "....cccccc......",
  ".....pppPp......",
  "....pp...pp.....",
  "...pp.....pp....",
  "...oo.....oo....",
  "..bbbbbbbbbbbb..",
  "...BBBBBBBBBB...",
];

/** Knees bent a bit more, for a small bounce while riding. */
const RIDE_B = ["................", ...RIDE_A.slice(0, 11), ...RIDE_A.slice(12)];

/* prettier-ignore */
const JUMP = [
  "......rrrr......",
  ".....rrrrrR.....",
  ".m...wwwwww...m.",
  ".c...kssGgg...c.",
  ".cc..ksssss..cc.",
  "..cc..sss...cc..",
  "...cccccccccc...",
  "....ccCccccc....",
  ".....cccccc.....",
  ".....pppPpp.....",
  "....pp....pp....",
  "....oo....oo....",
  "...bbbbbbbbbb...",
  "....BBBBBBBBB...",
  "................",
  "................",
];

const HYRAX_COLORS: Colors = {
  k: "#2a1a10",
  h: "#9a6a44",
  H: "#6e4a2c",
  l: "#d8b080",
  e: "#000000",
  w: "#ffffff",
  n: "#1a0e08",
};

/* prettier-ignore */
const HYRAX_A = [
  "....kk..kk......",
  "...khhkkhhk.....",
  "..khhhhhhhhkkk..",
  ".khewhhhhhhhhhk.",
  ".khhhhhhhhhhhhhk",
  "knhhhhhhhHhhhhhk",
  ".klllhhhhHHhhhhk",
  "..kllllhhhhhhhk.",
  "...kkkkkkkkkkk..",
  "...kk......kk...",
];
const HYRAX_B = [...HYRAX_A.slice(0, 9), "....kk....kk...."];

/* prettier-ignore */
const HYRAX_FLAT = [
  "...kkkkkkkkkk...",
  "..khhhhhhhhhhk..",
  ".kekhhhhhhhhhhk.",
  "knllllhhhhhhhhhk",
  ".kkkkkkkkkkkkkk.",
];

/* prettier-ignore */
const FLAKE = [
  "...w...",
  ".w.c.w.",
  "..wcw..",
  "wccwccw",
  "..wcw..",
  ".w.c.w.",
  "...w...",
];

/** The hot spring sign: a bowl with three wavy lines of steam. */
/* prettier-ignore */
const ONSEN_MARK = [
  ".r..r..r.",
  "r..r..r..",
  ".r..r..r.",
  "r..r..r..",
  ".........",
  "r.......r",
  "r.......r",
  ".r.....r.",
  "..rrrrr..",
];

/** Axel in the hot water, with a towel on his head. */
/* prettier-ignore */
const AXEL_BATH = [
  "....wwwwww....",
  "...wWWWWWWw...",
  "...kkkkkkkk...",
  "..kssssssssk..",
  "..sseesseess..",
  "..ssssssssss..",
  "..srrssssrrs..",
  "...ssseessss..",
  "....ssssss....",
  "..ssssssssss..",
];

export const SPRITES = {
  rideA: { rows: RIDE_A, colors: RIDER_COLORS },
  rideB: { rows: RIDE_B, colors: RIDER_COLORS },
  jump: { rows: JUMP, colors: RIDER_COLORS },
  hyraxA: { rows: HYRAX_A, colors: HYRAX_COLORS },
  hyraxB: { rows: HYRAX_B, colors: HYRAX_COLORS },
  hyraxFlat: { rows: HYRAX_FLAT, colors: HYRAX_COLORS },
  flake: { rows: FLAKE, colors: { w: "#ffffff", c: "#9ee8ff" } },
  onsenMark: { rows: ONSEN_MARK, colors: { r: "#e8364a" } },
  axelBath: { rows: AXEL_BATH, colors: { ...RIDER_COLORS, W: "#d8e0f0", e: "#2a1c14", r: "#ff9090" } },
};

export type SpriteName = keyof typeof SPRITES;

const cache = new Map<string, HTMLCanvasElement>();

function render(name: SpriteName, flipX: boolean, flipY: boolean): HTMLCanvasElement {
  const { rows, colors } = SPRITES[name];
  const w = rows[0].length;
  const h = rows.length;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  rows.forEach((line, r) => {
    for (let c = 0; c < w; c++) {
      const ch = line[c];
      if (ch === ".") continue;
      ctx.fillStyle = colors[ch as keyof typeof colors];
      ctx.fillRect(flipX ? w - 1 - c : c, flipY ? h - 1 - r : r, 1, 1);
    }
  });
  return canvas;
}

/** Draws a sprite with its top-left at x, y, `scale` times bigger. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: SpriteName,
  x: number,
  y: number,
  flipX = false,
  flipY = false,
  scale = 1,
): void {
  const key = `${name}:${flipX}:${flipY}`;
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = render(name, flipX, flipY);
    cache.set(key, canvas);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, Math.round(x), Math.round(y), canvas.width * scale, canvas.height * scale);
}

export function spriteSize(name: SpriteName): { w: number; h: number } {
  const { rows } = SPRITES[name];
  return { w: rows[0].length, h: rows.length };
}
