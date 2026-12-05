import { seededRandom } from "@/lib/random";
import type { RGB } from "@/scene/desk/pixelUi";
import { LEVELS } from "./info";

/**
 * The 10 levels of the snowboarding game. Each level is made of small
 * hand-made pieces ("chunks"), picked with a seeded random so a level is the
 * same every time. Later levels use more and harder pieces. The last level
 * ends at the onsen instead of a goal gate.
 */

export const TILE = 16;
/** World height in tiles. The ground is the bottom two rows. */
export const ROWS = 12;

/** Tile types. */
export const EMPTY = 0;
export const GROUND = 1;
/** A log you can jump up through and land on. */
export const PLATFORM = 2;
export const SPIKES = 3;
export const ICE = 4;

export type Palette = {
  skyTop: RGB;
  skyBottom: RGB;
  far: RGB;
  near: RGB;
  trees: string;
  snowTop: string;
  snowBody: string;
  snowDark: string;
  /** Falling snow, 0..1, and how hard the wind blows it left. */
  snow: number;
  wind: number;
  stars: boolean;
  /** Sun or moon on the screen. */
  orb?: { x: number; y: number; r: number; color: string };
};

export type Level = {
  n: number;
  name: string;
  cols: number;
  tiles: Uint8Array;
  enemies: { x: number; y: number; hop: boolean }[];
  flakes: { x: number; y: number }[];
  springs: { x: number; y: number }[];
  trees: { x: number; y: number }[];
  /** World x of the goal gate, or -1. */
  goalX: number;
  /** World x of the onsen (last level only), or -1. */
  onsenX: number;
  palette: Palette;
};

/* --------------------------------------------------------------- palettes */

// Colors are kept a bit dark: the monitor's glow brightens them a lot.
const DAY: Palette = {
  skyTop: [40, 92, 200],
  skyBottom: [124, 168, 228],
  far: [100, 126, 182],
  near: [70, 98, 154],
  trees: "#1f5a48",
  snowTop: "#e2ebfa",
  snowBody: "#7890c4",
  snowDark: "#5a72a6",
  snow: 0.15,
  wind: 0,
  stars: false,
  orb: { x: 400, y: 38, r: 12, color: "#ffeaa0" },
};

const FROZEN: Palette = {
  ...DAY,
  skyTop: [52, 116, 216],
  skyBottom: [140, 192, 236],
  far: [112, 146, 198],
  near: [80, 114, 172],
  trees: "#1f4a5a",
};

const STORM: Palette = {
  ...DAY,
  skyTop: [66, 72, 100],
  skyBottom: [128, 134, 158],
  far: [100, 106, 134],
  near: [78, 84, 112],
  trees: "#22363e",
  snowTop: "#dce0ec",
  snowBody: "#78809c",
  snowDark: "#5e6686",
  snow: 1,
  wind: 70,
  orb: undefined,
};

const SUNSET: Palette = {
  ...DAY,
  skyTop: [46, 26, 90],
  skyBottom: [204, 104, 80],
  far: [102, 64, 116],
  near: [66, 44, 90],
  trees: "#22224a",
  snowTop: "#f2d6ce",
  snowBody: "#9a7a9e",
  snowDark: "#7e5e84",
  snow: 0.1,
  orb: { x: 300, y: 112, r: 22, color: "#ff9a5a" },
};

const NIGHT: Palette = {
  ...DAY,
  skyTop: [4, 6, 26],
  skyBottom: [28, 40, 96],
  far: [40, 52, 100],
  near: [26, 34, 72],
  trees: "#10203a",
  snowTop: "#b8c8ec",
  snowBody: "#5a6a9c",
  snowDark: "#44527e",
  snow: 0.3,
  stars: true,
  orb: { x: 404, y: 34, r: 10, color: "#f4f1dc" },
};

const DUSK_STORM: Palette = {
  ...NIGHT,
  skyTop: [36, 36, 76],
  skyBottom: [110, 88, 124],
  far: [96, 90, 130],
  near: [70, 64, 104],
  trees: "#1c2a40",
  snowTop: "#d8d8ee",
  snowBody: "#8a88b0",
  snowDark: "#6c6a94",
  snow: 0.9,
  wind: 45,
  stars: false,
  orb: undefined,
};

const EVENING: Palette = {
  ...NIGHT,
  skyTop: [20, 20, 60],
  skyBottom: [168, 98, 114],
  far: [90, 70, 120],
  near: [60, 48, 92],
  trees: "#1a2238",
  snowTop: "#f0dce8",
  snowBody: "#9a8ab4",
  snowDark: "#7c6c98",
  snow: 0.25,
};

const NAMES = [
  "FIRST TRACKS",
  "PINE FOREST",
  "HYRAX HILL",
  "FROZEN LAKE",
  "SNOWSTORM",
  "ICE BRIDGES",
  "SUNSET RIDGE",
  "NIGHT RUN",
  "AVALANCHE PASS",
  "ONSEN VALLEY",
];
const PALETTES = [DAY, DAY, DAY, FROZEN, STORM, FROZEN, SUNSET, NIGHT, DUSK_STORM, EVENING];

export function levelName(n: number): string {
  return NAMES[n - 1];
}

/* ----------------------------------------------------------------- chunks */

/**
 * The bottom 8 rows of the world (the top 4 are always sky).
 * # ground   = log   A ice spikes   I ice block   h hyrax   j hopping hyrax
 * * snowflake   ^ spring   T tree   G goal gate   O onsen
 */
type Chunk = { hard: 1 | 2 | 3; rows: string[] };

/* prettier-ignore */
const CHUNKS: Chunk[] = [
  { hard: 1, rows: [
    "..........",
    "..........",
    "..........",
    "...***....",
    "..........",
    "T.......T.",
    "##########",
    "##########",
  ] },
  { hard: 1, rows: [
    "..........",
    "..........",
    "..........",
    "....**....",
    "..........",
    "..........",
    "####..####",
    "####..####",
  ] },
  { hard: 1, rows: [
    "............",
    "............",
    "............",
    "............",
    "............",
    "T......h....",
    "############",
    "############",
  ] },
  { hard: 1, rows: [
    "............",
    "............",
    "......**....",
    "............",
    ".....###....",
    "...#####....",
    "############",
    "############",
  ] },
  { hard: 2, rows: [
    "..............",
    "..............",
    ".....*.*......",
    "....=====.....",
    "..............",
    "..............",
    "###......#####",
    "###......#####",
  ] },
  { hard: 2, rows: [
    "............",
    "............",
    "............",
    ".....**.....",
    "............",
    "....AAA.....",
    "############",
    "############",
  ] },
  { hard: 2, rows: [
    "..............",
    "..............",
    "..............",
    "..............",
    "..............",
    "...h.....h....",
    "##############",
    "##############",
  ] },
  { hard: 2, rows: [
    "..............",
    "......***.....",
    "..............",
    "..............",
    "..............",
    "..^...........",
    "####......####",
    "####......####",
  ] },
  { hard: 2, rows: [
    "..............",
    "......**......",
    "..............",
    ".....IIII.....",
    "..............",
    "..........h...",
    "##############",
    "##############",
  ] },
  { hard: 2, rows: [
    "............",
    "............",
    "............",
    "............",
    "............",
    "......j.....",
    "############",
    "############",
  ] },
  { hard: 3, rows: [
    "................",
    "................",
    "................",
    "......h.........",
    ".....=====......",
    "................",
    "###..........###",
    "###..........###",
  ] },
  { hard: 3, rows: [
    "..................",
    "..................",
    "..................",
    "......*....*......",
    "..................",
    "...AA....AA....AA.",
    "##################",
    "##################",
  ] },
  { hard: 3, rows: [
    "..................",
    "..................",
    "...........***....",
    "..........IIII....",
    "......III.........",
    "..III.............",
    "##..............##",
    "##..............##",
  ] },
  { hard: 3, rows: [
    "....................",
    "....................",
    "...........**.......",
    "..........=====.....",
    "....................",
    "...h....j.....h.....",
    "####################",
    "####################",
  ] },
  { hard: 3, rows: [
    ".................",
    ".................",
    "....*.....*....*.",
    ".................",
    "...###..###..###.",
    "...###..###..###.",
    "##.###..###..###.",
    "##.###..###..###.",
  ] },
];

/* prettier-ignore */
const START = [
  "..............",
  "..............",
  "..............",
  "..............",
  "..............",
  ".T.......T....",
  "##############",
  "##############",
];

/* prettier-ignore */
const GOAL = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "..T....G.....T..",
  "################",
  "################",
];

/* prettier-ignore */
const ONSEN = [
  "..............................",
  "..............................",
  "..............................",
  "..............................",
  "..............................",
  "..T.....T.........O...........",
  "##############################",
  "##############################",
];

/** Flat ground between chunks, for a breath. */
const FILLER = ["...", "...", "...", "...", "...", "...", "###", "###"];

/* ------------------------------------------------------------------ build */

const TILE_OF: Record<string, number> = { "#": GROUND, "=": PLATFORM, A: SPIKES, I: ICE };

export function buildLevel(n: number): Level {
  const rand = seededRandom(n * 7919 + 17);
  const hardest = n <= 2 ? 1 : n <= 5 ? 2 : 3;
  const count = 4 + n;

  // Pick the chunks: mostly the hardest allowed, never the same one twice in a row.
  const parts: string[][] = [START];
  let last = -1;
  for (let i = 0; i < count; i++) {
    const pool = CHUNKS.flatMap((c, index) =>
      c.hard > hardest || index === last ? [] : Array<number>(c.hard === hardest ? 3 : 1).fill(index),
    );
    last = pool[Math.floor(rand() * pool.length)];
    const filler = rand() < 0.4 ? FILLER.map((row, r) => (r === 5 ? ".T." : row)) : FILLER;
    parts.push(filler, CHUNKS[last].rows);
  }
  parts.push(FILLER, n === LEVELS ? ONSEN : GOAL);

  const cols = parts.reduce((sum, part) => sum + part[0].length, 0);
  const level: Level = {
    n,
    name: levelName(n),
    cols,
    tiles: new Uint8Array(cols * ROWS),
    enemies: [],
    flakes: [],
    springs: [],
    trees: [],
    goalX: -1,
    onsenX: -1,
    palette: PALETTES[n - 1],
  };

  let x0 = 0;
  for (const part of parts) {
    part.forEach((line, r) => {
      const row = r + ROWS - part.length;
      [...line].forEach((ch, c) => {
        const col = x0 + c;
        const x = col * TILE;
        const y = row * TILE;
        if (TILE_OF[ch]) level.tiles[row * cols + col] = TILE_OF[ch];
        else if (ch === "h" || ch === "j") {
          // From level 6 some walkers hop too.
          level.enemies.push({ x: x + 2, y: y + TILE - 10, hop: ch === "j" || (n >= 6 && rand() < 0.3) });
        } else if (ch === "*") level.flakes.push({ x: x + TILE / 2, y: y + TILE / 2 });
        else if (ch === "^") level.springs.push({ x, y });
        else if (ch === "T") level.trees.push({ x: x + TILE / 2, y: y + TILE });
        else if (ch === "G") level.goalX = x;
        else if (ch === "O") level.onsenX = x;
      });
    });
    x0 += part[0].length;
  }
  return level;
}

export function tileAt(level: Level, col: number, row: number): number {
  if (col < 0 || col >= level.cols || row < 0 || row >= ROWS) return EMPTY;
  return level.tiles[row * level.cols + col];
}

/** Walls at both ends of the level; open sky above and a pit below. */
export function isSolid(level: Level, col: number, row: number): boolean {
  if (col < 0 || col >= level.cols) return true;
  const t = tileAt(level, col, row);
  return t === GROUND || t === ICE;
}
