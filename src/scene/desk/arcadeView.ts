import { TOUCH } from "@/lib/device";
import { useArcade } from "@/store/arcade";
import { GAMES, LAYOUT, LH, LW, type Hit, type Rect } from "./arcade";
import { drawFlightArt, drawSnowArt } from "./arcadeArt";
import { FILL_TIME, getArcade, getCartridge } from "./gaming";
import { drawText, textWidth } from "./pixelFont";
import {
  BLUE_BOTTOM,
  BLUE_TOP,
  INK,
  WHITE,
  YELLOW,
  bands,
  copperBar,
  goldText,
  sparkle,
  windowBox,
  wrapText,
  type RGB,
} from "./pixelUi";
import { LEVELS } from "./snowboard/info";

/**
 * The arcade, drawn like a 90s arcade cabinet: everything goes on a small
 * LW × LH pixel grid, then it is scaled up with hard edges. Blue window boxes,
 * gold logo letters, a pixel starfield, and old-TV lines on top.
 */

const SKY_TOP: RGB = [0, 0, 16];
const SKY_BOTTOM: RGB = [18, 18, 76];
const BAND_DARK: RGB = [6, 6, 40];
const BAND_LIGHT: RGB = [22, 26, 104];

/** The game pictures are drawn this many times bigger, then shrunk into the grid. */
const ART_SCALE = 4;
/** Seconds for the old-TV "switch on" when a screen opens. */
const OPEN = 0.25;

const now = () => performance.now() / 1000;
const smooth = (x: number) => x * x * (3 - 2 * x);

/* --------------------------------------------------------------- canvases */

type Surface = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };

function surface(w: number, h: number): Surface {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d")! };
}

let screen: Surface | null = null;
let art: Surface | null = null;

/* ---------------------------------------------------------------- helpers */

/** A game picture, drawn big then shrunk so it looks pixelated. */
function drawArt(ctx: CanvasRenderingContext2D, index: number, r: Rect, t: number) {
  const w = r.w * ART_SCALE;
  const h = r.h * ART_SCALE;
  if (!art) art = surface(w, h);
  if (art.canvas.width !== w || art.canvas.height !== h) {
    art.canvas.width = w;
    art.canvas.height = h;
  }
  const draw = GAMES[index].id === "snowboard" ? drawSnowArt : drawFlightArt;
  art.ctx.save();
  draw(art.ctx, { x: 0, y: 0, w, h }, t);
  art.ctx.restore();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(art.canvas, r.x, r.y, r.w, r.h);
}

const isHover = (hover: Hit, kind: string, index?: number) =>
  !!hover && hover.kind === kind && (index === undefined || (hover as { index: number }).index === index);

function button(ctx: CanvasRenderingContext2D, r: Rect, label: string, focused: boolean, hovered: boolean) {
  if (focused) {
    windowBox(ctx, r, hovered ? [255, 252, 180] : [255, 240, 112], [232, 160, 0]);
  } else {
    windowBox(ctx, r, hovered ? [96, 128, 255] : BLUE_TOP, BLUE_BOTTOM);
  }
  drawText(ctx, label, r.x + r.w / 2, r.y + Math.floor((r.h - 7) / 2), 1, focused ? "#301800" : WHITE, {
    align: "center",
    shadow: focused ? undefined : INK,
  });
}

/* --------------------------------------------------------------- backdrop */

/** Two layers of stars drifting left: far ones slow and dim, near ones fast. */
const STARS = Array.from({ length: 140 }, () => ({
  x: Math.random() * LW,
  y: Math.floor(Math.random() * LH),
  near: Math.random() < 0.35,
  phase: Math.random() * Math.PI * 2,
}));

/** No stars behind the game info text, so they don't look like letters. */
const NO_STARS: Rect = { x: LAYOUT.preview.x - 3, y: 140, w: LAYOUT.preview.w + 6, h: 44 };

function drawBackdrop(ctx: CanvasRenderingContext2D, t: number) {
  bands(ctx, { x: 0, y: 0, w: LW, h: LH }, SKY_TOP, SKY_BOTTOM, 5);
  for (const s of STARS) {
    const x = Math.floor((((s.x - t * (s.near ? 16 : 5)) % LW) + LW) % LW);
    const r = NO_STARS;
    if (x >= r.x && x < r.x + r.w && s.y >= r.y && s.y < r.y + r.h) continue;
    if (s.near && Math.sin(t * 3 + s.phase) > 0.93) {
      sparkle(ctx, x, s.y, 1);
    } else {
      ctx.fillStyle = s.near ? "#d8e4ff" : "#4858a0";
      ctx.fillRect(x, s.y, 1, 1);
    }
  }
}

/** The bottom band: hints on the left, the credit counter on the right. */
function drawFooter(ctx: CanvasRenderingContext2D, t: number, hint: string) {
  copperBar(ctx, 184, LW, t);
  bands(ctx, { x: 0, y: 187, w: LW, h: LH - 187 }, BAND_LIGHT, BAND_DARK);
  drawText(ctx, hint, 12, 190, 1, "#c8d0ff", { shadow: INK });
  drawText(ctx, "CREDIT 01", LW - 12, 190, 1, WHITE, { align: "right", shadow: INK });
}

/* ------------------------------------------------------------------ menu */

function drawMenu(ctx: CanvasRenderingContext2D, t: number, still: boolean) {
  const { game, button: focus, hover } = getArcade();
  const cursorOn = still || Math.floor(t / 0.35) % 2 === 0;

  drawBackdrop(ctx, t);

  // Header: gold logo on the left, "GAME SELECT" on the right.
  bands(ctx, { x: 0, y: 0, w: LW, h: 30 }, BAND_DARK, BAND_LIGHT);
  copperBar(ctx, 30, LW, t);
  goldText(ctx, "ARCADE", 12, 9);
  // A twinkle hops along the logo.
  const beat = Math.floor(t / 2.4);
  const phase = (t % 2.4) / 0.45;
  if (!still && phase < 1) {
    sparkle(ctx, 14 + ((beat * 37) % 66), 9 + ((beat * 5) % 12), phase < 0.5 ? 1 : 2);
  }
  drawText(ctx, "GAME SELECT", LW - 12, 12, 1, WHITE, { align: "right", shadow: INK });

  // Game list.
  windowBox(ctx, LAYOUT.list);
  GAMES.forEach((g, i) => {
    const r = LAYOUT.rows[i];
    const selected = i === game;
    if (selected) {
      const glow = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 5);
      bands(ctx, r, [200 + glow * 55, 40 + glow * 40, 72], [120, 12, 48]);
    } else if (isHover(hover, "game", i)) {
      ctx.fillStyle = "rgba(120,150,255,0.35)";
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    if (selected && cursorOn) drawText(ctx, "▶", r.x + 4, r.y + 5, 1, YELLOW, { shadow: INK });
    drawText(ctx, g.title, r.x + 14, r.y + 5, 1, WHITE, { shadow: INK });
  });
  drawText(ctx, "MORE GAMES SOON", LAYOUT.rows[0].x + 14, LAYOUT.rows[0].y + 2 * 18 + 5, 1, "#7888d0");

  // Buttons.
  button(ctx, LAYOUT.play, "▶ PLAY", focus === 0, isHover(hover, "play"));
  button(ctx, LAYOUT.exit, "EXIT", focus === 1, isHover(hover, "exit"));

  // Preview of the chosen game, then its genre and a line about it.
  const p = LAYOUT.preview;
  const g = GAMES[game];
  windowBox(ctx, p);
  drawArt(ctx, game, { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 }, t);
  drawText(ctx, g.genre, p.x, 144, 1, YELLOW, { shadow: INK });
  const right = g.id === "snowboard" ? `LEVEL ${useArcade.getState().snowboardLevel}/${LEVELS}` : "1 PLAYER";
  drawText(ctx, right, p.x + p.w, 144, 1, WHITE, { align: "right", shadow: INK });
  wrapText(g.blurb, Math.floor(p.w / 6))
    .slice(0, 3)
    .forEach((line, i) => drawText(ctx, line, p.x, 155 + i * 9, 1, "#dfe4ff", { shadow: INK }));

  drawFooter(ctx, t, TOUCH ? "TAP A GAME, THEN PLAY" : "↑↓←→ MOVE  ENTER OK  ESC EXIT");
}

/* ------------------------------------------------------------------ card */

/** Seconds for the loading bar to get most of the way to 90% while it waits. */
const BAR_EASE = 1.5;
const BLOCKS = 24;
const BLOCK_W = 7;
const BLOCK_GAP = 2;
const GOLD_TOP: RGB = [255, 232, 120];
const GOLD_BOTTOM: RGB = [200, 96, 0];

/**
 * 0..1 for the loading bar. A download can't tell us how far it is, so the
 * bar eases toward 90% while it waits, then fills up when the game is ready.
 */
function loadingProgress(): number {
  const { loading, loadAt, doneAt } = getArcade();
  const waited = (until: number) => 0.9 * (1 - Math.exp(-(until - loadAt) / BAR_EASE));
  if (loading !== "done") return waited(now());
  const from = waited(doneAt);
  return from + (1 - from) * smooth(Math.min(1, (now() - doneAt) / FILL_TIME));
}

/** "LOADING..." and a framed bar of gold blocks, with the percent under it. */
function drawLoadingBar(ctx: CanvasRenderingContext2D, t: number, still: boolean) {
  const progress = loadingProgress();

  drawText(ctx, "LOADING", LW / 2, 74, 2, YELLOW, { align: "center", outline: INK });
  const dots = still ? 3 : Math.floor(t * 3) % 4;
  const dotsX = LW / 2 + textWidth("LOADING", 2) / 2 + 2;
  drawText(ctx, ".".repeat(dots), dotsX, 74, 2, YELLOW, { outline: INK });

  // The frame: dark edge, white line, dark inside.
  const w = BLOCKS * (BLOCK_W + BLOCK_GAP) - BLOCK_GAP;
  const x = Math.round((LW - w) / 2);
  const y = 98;
  const h = 8;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#e8ecff";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#0a0a3a";
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

  // Full blocks are gold. The next one blinks, so a slow load still moves.
  const full = Math.floor(progress * BLOCKS);
  for (let i = 0; i < BLOCKS; i++) {
    const block = { x: x + i * (BLOCK_W + BLOCK_GAP), y, w: BLOCK_W, h };
    if (i < full) {
      bands(ctx, block, GOLD_TOP, GOLD_BOTTOM);
      ctx.fillStyle = "#fff8d0";
      ctx.fillRect(block.x, block.y, block.w, 1);
    } else {
      const next = i === full && !still && Math.floor(t * 4) % 2 === 0;
      ctx.fillStyle = next ? "#8a5a10" : "#1c2470";
      ctx.fillRect(block.x, block.y, block.w, block.h);
    }
  }

  drawText(ctx, `${Math.floor(progress * 100)}%`, LW / 2, y + h + 6, 1, WHITE, { align: "center", shadow: INK });
}

/** A game that is not running: loading, failed to load, or coming soon. */
function drawCard(ctx: CanvasRenderingContext2D, index: number, t: number, still: boolean) {
  const { loading, hover } = getArcade();

  // The game's picture across the whole screen, darkened.
  drawArt(ctx, index, { x: 0, y: 0, w: LW, h: LH }, t);
  ctx.fillStyle = "rgba(0,0,24,0.55)";
  ctx.fillRect(0, 0, LW, LH);

  goldText(ctx, GAMES[index].title, LW / 2, 50, "center");

  if (loading === "busy" || loading === "done") {
    drawLoadingBar(ctx, t, still);
  } else {
    const [big, small] =
      loading === "failed"
        ? ["NO SIGNAL", "THE GAME COULD NOT LOAD"]
        : ["COMING SOON", "THIS GAME IS ON ITS WAY"];
    if (still || Math.floor(t / 0.5) % 2 === 0) {
      drawText(ctx, big, LW / 2, 78, 2, YELLOW, { align: "center", outline: INK });
    }
    drawText(ctx, small, LW / 2, 104, 1, WHITE, { align: "center", shadow: INK });
  }

  button(ctx, LAYOUT.back, "◀ BACK", true, isHover(hover, "back"));

  drawFooter(ctx, t, TOUCH ? "TAP BACK FOR THE MENU" : "ENTER OR ESC: MENU");
}

/* ------------------------------------------------------------------ draw */

/** Old-TV lines and dark corners, at full size. */
function drawCrt(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // One dark line under each row of the pixel grid.
  const row = h / LH;
  const line = Math.max(1, Math.round(row / 3));
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  for (let y = 0; y < LH; y++) ctx.fillRect(0, Math.round((y + 1) * row) - line, w, line);
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.6);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** The picture opens from a bright line in the middle, like an old TV. */
function drawOpen(ctx: CanvasRenderingContext2D, t: number, w: number, h: number) {
  if (t >= OPEN) return;
  const k = smooth(Math.max(0, t) / OPEN);
  const band = Math.max(4, h * k);
  const edge = (h - band) / 2;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, edge);
  ctx.fillRect(0, h - edge, w, edge);
  ctx.fillStyle = `rgba(255,255,255,${(1 - k) * 0.8})`;
  ctx.fillRect(0, edge, w, band);
}

/**
 * Draws the arcade (menu, a game, or a card) into `out`, which is
 * w × h pixels. `t` is seconds since the menu appeared; `still` (reduced
 * motion) stops the menu's motion.
 */
export function drawArcade(out: CanvasRenderingContext2D, t: number, w: number, h: number, still: boolean): void {
  if (!screen) screen = surface(LW, LH);
  const { ctx, canvas } = screen;
  const arcade = getArcade();
  const playing = arcade.playing >= 0;
  const since = still ? 10 : playing ? now() - arcade.playAt : t;

  const game = getCartridge();
  if (game) game.draw(ctx, still);
  else if (playing) drawCard(ctx, arcade.playing, since, still);
  else drawMenu(ctx, since, still);

  out.save();
  out.imageSmoothingEnabled = false;
  out.drawImage(canvas, 0, 0, w, h);
  drawCrt(out, w, h);
  drawOpen(out, still ? 10 : now() - arcade.switchAt, w, h);
  out.restore();
}
