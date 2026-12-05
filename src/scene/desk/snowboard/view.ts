import { TOUCH } from "@/lib/device";
import { seededRandom } from "@/lib/random";
import { LH, LW } from "@/scene/desk/arcade";
import { drawText } from "@/scene/desk/pixelFont";
import { INK, WHITE, YELLOW, bands, goldText, mix, sparkle, windowBox, type RGB } from "@/scene/desk/pixelUi";
import { QUIT_BOX, SAY_TIME, getSnow, phaseTime, type Hyrax, type SnowState } from "./game";
import { LEVELS } from "./info";
import {
  GROUND,
  ICE,
  PLATFORM,
  ROWS,
  SPIKES,
  TILE,
  isSolid,
  levelName,
  tileAt,
  type Level,
  type Palette,
} from "./levels";
import { drawSprite } from "./sprites";

/** The world sits at the bottom of the screen; the HUD uses the strip above. */
const VIEW_Y = LH - ROWS * TILE;
const GROUND_Y = (ROWS - 2) * TILE;

const rand = seededRandom(31);
const STARS = Array.from({ length: 70 }, () => ({ x: rand() * LW, y: rand() * 110, p: rand() * 6 }));
const SNOW = Array.from({ length: 160 }, () => ({ x: rand(), y: rand(), z: 0.3 + rand() * 0.7 }));

const rgb = (c: RGB) => mix(c, c, 0);

/* --------------------------------------------------------------- backdrop */

/** 0..1 triangle wave with period 1, for pointy mountain tops. */
const tri = (x: number) => 1 - Math.abs((((x % 1) + 1) % 1) * 2 - 1);

function drawRange(ctx: CanvasRenderingContext2D, offset: number, baseY: number, amp: number, color: RGB, cap: string, seed: number) {
  const body = rgb(color);
  for (let sx = 0; sx < LW; sx += 2) {
    const x = sx + offset;
    const h = (0.6 * tri(x / 180 + seed) + 0.4 * tri(x / 74 + seed * 3)) * amp;
    const top = Math.round(baseY - h);
    ctx.fillStyle = body;
    ctx.fillRect(sx, top, 2, LH - top);
    if (h > amp * 0.6) {
      ctx.fillStyle = cap;
      ctx.fillRect(sx, top, 2, Math.round((h - amp * 0.6) * 0.6) + 1);
    }
  }
}

/** A small pine silhouette or a snowy pine, base at x, y. */
function drawPine(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, snow?: string) {
  ctx.fillStyle = "#4a3020";
  ctx.fillRect(x - 1, y - 3, 2, 3);
  for (let i = 0; i < size; i++) {
    const half = Math.round(1 + (i % Math.ceil(size / 3)) * 1.4 + Math.floor(i / Math.ceil(size / 3)));
    const row = y - 3 - size + i;
    ctx.fillStyle = color;
    ctx.fillRect(x - half, row, half * 2, 1);
    if (snow && i % Math.ceil(size / 3) === 0) {
      ctx.fillStyle = snow;
      ctx.fillRect(x - half, row, half * 2, 1);
    }
  }
}

function drawOrb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(x - half, y + dy, half * 2, 1);
  }
}

function drawSky(ctx: CanvasRenderingContext2D, p: Palette, cam: number, t: number) {
  bands(ctx, { x: 0, y: 0, w: LW, h: LH }, p.skyTop, p.skyBottom, 4);
  if (p.stars) {
    for (const s of STARS) {
      ctx.fillStyle = Math.sin(t * 2 + s.p) > 0.6 ? "#ffffff" : "#8890c0";
      ctx.fillRect(Math.round((((s.x - cam * 0.02) % LW) + LW) % LW), Math.round(s.y), 1, 1);
    }
  }
  if (p.orb) drawOrb(ctx, p.orb.x, p.orb.y, p.orb.r, p.orb.color);
  drawRange(ctx, cam * 0.1, 150, 78, p.far, p.snowTop, 0.3);
  drawRange(ctx, cam * 0.25, 176, 48, p.near, p.snowTop, 0.7);
  // A row of far pines on the hills.
  const gap = 23;
  const first = Math.floor((cam * 0.4) / gap) - 1;
  for (let i = first; i < first + LW / gap + 3; i++) {
    const h = (i * 7919) % 5;
    drawPine(ctx, Math.round(i * gap - cam * 0.4 + h * 3), 176 + (h % 3) * 2, 8 + h * 2, p.trees);
  }
}

function drawSnowfall(ctx: CanvasRenderingContext2D, p: Palette, t: number) {
  const count = Math.round(SNOW.length * p.snow);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < count; i++) {
    const s = SNOW[i];
    const x = (((s.x * LW - t * (p.wind + 6) * s.z + Math.sin(t + i) * 4) % LW) + LW) % LW;
    const y = (s.y * LH + t * (16 + 30 * s.z)) % LH;
    const size = s.z > 0.75 ? 2 : 1;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
}

/* ------------------------------------------------------------------ world */

/** Same small number for a tile every frame, for its speckles. */
const hash = (c: number, r: number) => ((c * 73856093) ^ (r * 19349663)) >>> 0;

function drawTiles(ctx: CanvasRenderingContext2D, level: Level, cam: number) {
  const p = level.palette;
  const c0 = Math.max(0, Math.floor(cam / TILE));
  const c1 = Math.min(level.cols - 1, Math.floor((cam + LW) / TILE));
  for (let c = c0; c <= c1; c++) {
    for (let r = 0; r < ROWS; r++) {
      const tile = tileAt(level, c, r);
      if (!tile) continue;
      const x = c * TILE;
      const y = r * TILE;
      const h = hash(c, r);
      const open = !isSolid(level, c, r - 1);

      if (tile === GROUND) {
        ctx.fillStyle = p.snowBody;
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = p.snowDark;
        ctx.fillRect(x + (h % 12) + 1, y + ((h >> 4) % 10) + 5, 3, 1);
        ctx.fillRect(x + ((h >> 8) % 12) + 1, y + ((h >> 12) % 10) + 5, 2, 1);
        if (!isSolid(level, c - 1, r)) ctx.fillRect(x, y, 1, TILE);
        if (!isSolid(level, c + 1, r)) ctx.fillRect(x + TILE - 1, y, 1, TILE);
        if (open) {
          ctx.fillStyle = p.snowTop;
          ctx.fillRect(x, y, TILE, 5);
          ctx.fillRect(x + (h % 10) + 2, y - 1, 4, 1);
          ctx.fillRect(x + ((h >> 5) % 12), y + 5, 2, 2);
        }
      } else if (tile === ICE) {
        ctx.fillStyle = "#9fe0ff";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#4aa0d0";
        ctx.fillRect(x, y + TILE - 2, TILE, 2);
        ctx.fillRect(x + TILE - 2, y, 2, TILE);
        ctx.fillStyle = "#e8fbff";
        ctx.fillRect(x + 1, y + 1, TILE - 4, 1);
        ctx.fillRect(x + 1, y + 1, 1, TILE - 4);
        ctx.fillRect(x + 4 + (h % 6), y + 5 + ((h >> 3) % 5), 2, 2);
        if (open) {
          ctx.fillStyle = p.snowTop;
          ctx.fillRect(x, y, TILE, 2);
        }
      } else if (tile === PLATFORM) {
        ctx.fillStyle = "#8a5a30";
        ctx.fillRect(x, y + 2, TILE, 6);
        ctx.fillStyle = "#5a3818";
        ctx.fillRect(x, y + 7, TILE, 1);
        ctx.fillRect(x + 7, y + 3, 1, 4);
        ctx.fillStyle = p.snowTop;
        ctx.fillRect(x, y, TILE, 3);
      } else if (tile === SPIKES) {
        for (let i = 0; i < 3; i++) {
          for (let k = 0; k < 8; k++) {
            const half = Math.floor(k / 3);
            ctx.fillStyle = k < 2 ? "#ffffff" : "#bfeaff";
            ctx.fillRect(x + i * 5 + 2 - half, y + 8 + k, 1 + half * 2, 1);
          }
          ctx.fillStyle = "#6ab8e0";
          ctx.fillRect(x + i * 5 + 3, y + 11, 1, 5);
        }
      }
    }
  }
}

function drawSpring(ctx: CanvasRenderingContext2D, x: number, y: number, pressed: boolean) {
  const top = pressed ? y + 12 : y + 9;
  ctx.fillStyle = "#3a3a4a";
  ctx.fillRect(x + 2, y + 14, 12, 2);
  ctx.fillStyle = "#c8c8d8";
  for (let yy = top + 2; yy < y + 14; yy += 2) ctx.fillRect(x + (yy % 4 === 0 ? 4 : 6), yy, 6, 1);
  ctx.fillStyle = "#e8364a";
  ctx.fillRect(x + 1, top, 14, 2);
  ctx.fillStyle = "#ff8a9a";
  ctx.fillRect(x + 1, top, 14, 1);
}

function drawGoal(ctx: CanvasRenderingContext2D, x: number, t: number) {
  const top = GROUND_Y - 52;
  for (const px of [x, x + 36]) {
    for (let y = top; y < GROUND_Y; y += 4) {
      ctx.fillStyle = ((y - top) / 4) % 2 === 0 ? "#e8364a" : "#ffffff";
      ctx.fillRect(px, y, 3, 4);
    }
  }
  // The banner waves a little.
  const wave = Math.round(Math.sin(t * 4));
  windowBox(ctx, { x: x + 3, y: top + 2 + wave, w: 33, h: 11 }, [255, 236, 96], [232, 150, 0]);
  drawText(ctx, "GOAL", x + 20, top + 4 + wave, 1, "#301800", { align: "center" });
}

/** A wooden "♨ ONSEN" sign on a post, standing on `ground` at x. */
function drawOnsenSign(ctx: CanvasRenderingContext2D, x: number, ground: number) {
  ctx.fillStyle = "#5a3818";
  ctx.fillRect(x + 21, ground - 30, 3, 30);
  windowBox(ctx, { x, y: ground - 46, w: 46, h: 20 }, [240, 222, 180], [204, 172, 120]);
  drawSprite(ctx, "onsenMark", x + 4, ground - 41);
  drawText(ctx, "ONSEN", x + 15, ground - 39, 1, "#4a2810");
}

/** The onsen at the end of level 10: a sign, a steaming pool among rocks. */
function drawOnsenSpot(ctx: CanvasRenderingContext2D, x: number, t: number) {
  drawOnsenSign(ctx, x - 52, GROUND_Y);
  drawPool(ctx, x + 4, GROUND_Y - 8, 76, 10, t);
}

/** A pool of hot water with rocks around it and steam rising. */
function drawPool(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, steam = 8) {
  ctx.fillStyle = "#6a6a7a";
  ctx.fillRect(x - 4, y - 2, w + 8, h + 4);
  ctx.fillStyle = "#8a8a9c";
  for (let rx = x - 4; rx < x + w + 4; rx += 7) ctx.fillRect(rx, y - 3, 5, 3);
  ctx.fillStyle = "#3ab8c0";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#8ae8e0";
  for (let i = 0; i < w; i += 9) ctx.fillRect(x + ((i + Math.floor(t * 10)) % w), y + 2 + (i % 3) * 2, 4, 1);
  // Steam puffs float up and fade.
  for (let i = 0; i < steam; i++) {
    const k = (t * 0.35 + i / steam) % 1;
    const sx = x + 6 + ((i * 37) % (w - 12)) + Math.round(Math.sin(t * 2 + i) * 3);
    ctx.fillStyle = `rgba(255,255,255,${(1 - k) * 0.55})`;
    const size = 2 + Math.round(k * 3);
    ctx.fillRect(sx, Math.round(y - 4 - k * 40), size, size);
  }
}

function drawHyrax(ctx: CanvasRenderingContext2D, h: Hyrax, t: number) {
  const flip = h.dir > 0;
  if (h.squashAt >= 0) {
    drawSprite(ctx, "hyraxFlat", h.x - 1, h.y + h.h - 5, flip);
    return;
  }
  drawSprite(ctx, Math.floor(t * 6) % 2 === 0 ? "hyraxA" : "hyraxB", h.x - 1, h.y, flip);
}

/** A speech bubble: "AWAWA!" when a hyrax comes on screen. */
function drawBubble(ctx: CanvasRenderingContext2D, cx: number, bottom: number, text: string, cam = 0) {
  const w = text.length * 6 + 5;
  const x = Math.max(cam + 2, Math.min(cam + LW - w - 2, Math.round(cx - w / 2)));
  const y = bottom - 12;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, w + 2, 12);
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, w, 10);
  // Tail toward the speaker.
  ctx.fillRect(Math.round(cx) - 1, y + 10, 3, 1);
  ctx.fillRect(Math.round(cx), y + 11, 1, 1);
  drawText(ctx, text, x + 3, y + 2, 1, "#201010");
}

function drawPlayer(ctx: CanvasRenderingContext2D, s: SnowState) {
  const p = s.player;
  const x = p.x - 3;
  const y = p.y + p.h - 16;
  if (s.phase === "dead") drawSprite(ctx, "jump", x, y, false, true);
  else if (!p.ground) drawSprite(ctx, "jump", x, y);
  else drawSprite(ctx, Math.floor(s.clock * 8) % 2 === 0 || p.vx < 10 ? "rideA" : "rideB", x, y);
}

/* -------------------------------------------------------------------- HUD */

function drawHud(ctx: CanvasRenderingContext2D, s: SnowState) {
  ctx.fillStyle = "rgba(0,0,30,0.45)";
  ctx.fillRect(0, 0, LW, 13);
  drawText(ctx, `LEVEL ${s.level.n}/${LEVELS}`, 6, 3, 1, WHITE, { shadow: INK });
  drawSprite(ctx, "flake", 92, 3);
  drawText(ctx, `X ${String(s.flakes).padStart(2, "0")}`, 102, 3, 1, WHITE, { shadow: INK });
  drawText(ctx, s.level.name, LW / 2, 3, 1, "#c8d0ff", { align: "center", shadow: INK });
  drawText(ctx, `SCORE ${String(s.score).padStart(6, "0")}`, QUIT_BOX.x - 8, 3, 1, WHITE, {
    align: "right",
    shadow: INK,
  });
  const q = QUIT_BOX;
  windowBox(ctx, q, [232, 60, 80], [140, 20, 40]);
  drawText(ctx, "X", q.x + q.w / 2, q.y + 2, 1, WHITE, { align: "center" });
}

function card(ctx: CanvasRenderingContext2D, y: number, h: number) {
  windowBox(ctx, { x: 110, y, w: LW - 220, h });
}

function drawOverlay(ctx: CanvasRenderingContext2D, s: SnowState, still: boolean) {
  const t = phaseTime();
  if (s.phase === "intro") {
    if (s.retry) {
      card(ctx, 78, 30);
      goldText(ctx, "TRY AGAIN", LW / 2, 86, "center");
      return;
    }
    card(ctx, 56, 84);
    goldText(ctx, `LEVEL ${s.level.n}`, LW / 2, 64, "center");
    drawText(ctx, s.level.name, LW / 2, 86, 1, WHITE, { align: "center", shadow: INK });
    // Touch screens get ← → ↑ buttons (components/GameButtons.tsx).
    drawText(ctx, TOUCH ? "TAP OR ↑ TO JUMP" : "SPACE JUMP", LW / 2, 102, 1, YELLOW, { align: "center", shadow: INK });
    drawText(ctx, "→ FAST  ← SLOW", LW / 2, 112, 1, "#c8d0ff", { align: "center", shadow: INK });
    drawText(ctx, "LAND ON HYRAXES!", LW / 2, 122, 1, "#c8d0ff", { align: "center", shadow: INK });
  } else if (s.phase === "clear" && t > 0.4) {
    card(ctx, 60, 64);
    goldText(ctx, "LEVEL CLEAR!", LW / 2, 68, "center");
    drawText(ctx, `SNOWFLAKES ${s.flakes}`, LW / 2, 92, 1, WHITE, { align: "center", shadow: INK });
    drawText(ctx, `NEXT: ${levelName(s.level.n + 1)}`, LW / 2, 106, 1, YELLOW, { align: "center", shadow: INK });
  } else if (s.phase === "onsen" && t > 0.3) {
    goldText(ctx, "THE ONSEN!", LW / 2, 40, "center");
  } else if (s.phase === "dead" && (still || t < 1.2)) {
    goldText(ctx, "OUCH!", LW / 2, 40, "center");
  }
}

/* ----------------------------------------------------------------- ending */

function drawEnding(ctx: CanvasRenderingContext2D, s: SnowState, still: boolean) {
  const t = phaseTime();
  const clock = s.clock;
  bands(ctx, { x: 0, y: 0, w: LW, h: LH }, [8, 10, 40], [70, 56, 120], 4);
  for (const st of STARS) {
    ctx.fillStyle = Math.sin(clock * 2 + st.p) > 0.6 ? "#ffffff" : "#8890c0";
    ctx.fillRect(Math.round(st.x), Math.round(st.y * 0.9), 1, 1);
  }
  drawOrb(ctx, 420, 34, 11, "#f4f1dc");
  drawRange(ctx, 0, 150, 70, [70, 60, 112], "#e8e0f4", 0.5);
  bands(ctx, { x: 0, y: 140, w: LW, h: LH - 140 }, [210, 220, 244], [140, 152, 200], 3);

  // The pool, with Axel and two hyrax friends in the water, all 2× big.
  const px = 120;
  const py = 136;
  drawPool(ctx, px, py, 240, 34, clock, 14);
  const bob = (k: number) => Math.round(Math.sin(clock * 2 + k));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LW, py + 5);
  ctx.clip();
  drawSprite(ctx, "axelBath", px + 50, py - 18 + bob(0), false, false, 2);
  drawSprite(ctx, "hyraxA", px + 120, py - 14 + bob(1), false, false, 2);
  drawSprite(ctx, "hyraxA", px + 166, py - 13 + bob(2), true, false, 2);
  ctx.restore();
  // They take turns saying it.
  const turn = Math.floor(clock / 1.6) % 2;
  if (clock % 1.6 < 1.1) drawBubble(ctx, px + (turn ? 182 : 136), py - 17, "AWAWA!");

  // The snowboard stuck in the snow, and the sign.
  ctx.fillStyle = "#ff5fa2";
  ctx.fillRect(px - 34, py - 34, 8, 40);
  ctx.fillStyle = "#b02a6a";
  ctx.fillRect(px - 27, py - 34, 1, 40);
  drawOnsenSign(ctx, px + 250, py + 6);

  goldText(ctx, "YOU MADE IT TO THE ONSEN!", LW / 2, 14, "center");
  drawText(ctx, "THANKS FOR PLAYING", LW / 2, 40, 1, WHITE, { align: "center", shadow: INK });
  drawText(ctx, `SCORE ${String(s.score).padStart(6, "0")}`, LW / 2, 52, 1, YELLOW, { align: "center", shadow: INK });
  if (t > 1.5 && (still || Math.floor(t / 0.5) % 2 === 0)) {
    drawText(ctx, TOUCH ? "TAP TO FINISH" : "PRESS ENTER", LW / 2, 186, 1, "#201040", { align: "center" });
  }
}

/* ------------------------------------------------------------------- draw */

/** Draws the game on the arcade's pixel screen. */
export function drawSnow(ctx: CanvasRenderingContext2D, still: boolean): void {
  const s = getSnow();
  if (s.phase === "ending") {
    drawEnding(ctx, s, still);
    return;
  }
  const level = s.level;
  const cam = Math.round(s.camX);
  const t = s.clock;

  drawSky(ctx, level.palette, cam, t);

  ctx.save();
  ctx.translate(-cam, VIEW_Y);
  for (const tree of level.trees) {
    if (tree.x > cam - 20 && tree.x < cam + LW + 20) drawPine(ctx, tree.x, tree.y, 18, "#2a6a58", level.palette.snowTop);
  }
  drawTiles(ctx, level, cam);
  if (level.goalX >= 0) drawGoal(ctx, level.goalX, t);
  if (level.onsenX >= 0) drawOnsenSpot(ctx, level.onsenX, t);
  for (const sp of s.springs) drawSpring(ctx, sp.x, sp.y, t - sp.pressedAt < 0.15);
  for (const f of s.flakeList) {
    if (!f.taken) drawSprite(ctx, "flake", f.x - 3, f.y - 3 + Math.round(Math.sin(t * 3 + f.x) * 1.5));
  }
  for (const h of s.hyraxes) if (!h.gone && h.awake) drawHyrax(ctx, h, t);
  drawPlayer(ctx, s);
  for (const p of s.puffs) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, 1 - (t - p.at) / p.life);
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
  }
  ctx.globalAlpha = 1;
  for (const pop of s.popups) {
    drawText(ctx, pop.text, pop.x, Math.round(pop.y - (t - pop.at) * 20), 1, YELLOW, { align: "center", shadow: INK });
  }
  for (const h of s.hyraxes) {
    if (!h.gone && h.awake && h.squashAt < 0 && t - h.saidAt < SAY_TIME) drawBubble(ctx, h.x + h.w / 2, h.y - 2, "AWAWA!", cam);
  }
  if (s.phase === "dead" && !still) sparkle(ctx, Math.round(s.player.x + 5), Math.round(s.player.y - 4), 2);
  ctx.restore();

  drawSnowfall(ctx, level.palette, t);
  drawHud(ctx, s);
  drawOverlay(ctx, s, still);
}
