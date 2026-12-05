import { TOUCH } from "@/lib/device";
import { lite } from "@/scene/quality";
import { INTRO_TIME, LOADING, POWER_ON, gamingHue } from "./gaming";

/**
 * The monitor in gaming mode. Fills the whole screen.
 *
 * 1. Power on, like an old TV.
 * 2. Loading: we fly through a galaxy, faster and faster, stars stretching
 *    into lines.
 * 3. Ready: we slow down, "GAMING MODE" and "PRESS ENTER".
 * 4. Launched: the title flies past and we speed up again.
 * 5. The arcade takes over, on its own texture (see useArcadeTexture.ts).
 */

const SANS = "ui-sans-serif, system-ui, sans-serif";
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

const hsl = (h: number, s: number, l: number, a = 1) =>
  `hsla(${Math.round((((h % 1) + 1) % 1) * 360)}, ${s}%, ${l}%, ${a})`;

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/* -------------------------------------------------------------- starfield */

type Star = { x: number; y: number; z: number; tint: number };

/** Star colours: mostly white, some blue, a few purple. */
const TINTS = ["255,255,255", "190,220,255", "215,195,255"];

const stars: Star[] = Array.from({ length: lite ? 260 : 560 }, () => spawn({ x: 0, y: 0, z: 0, tint: 0 }, Math.random()));

/** Places a star at depth `z` (1 = far), anywhere across the screen. */
function spawn(star: Star, z: number): Star {
  star.x = (Math.random() * 2 - 1) * 2.45;
  star.y = (Math.random() * 2 - 1) * 1.1;
  star.z = Math.max(0.05, z);
  const r = Math.random();
  star.tint = r < 0.7 ? 0 : r < 0.9 ? 1 : 2;
  return star;
}

/** Current speed, eased toward a target so changes are smooth. */
let speed = 0;
let lastTime = 0;

/** Where the flight speed is heading at this moment. */
function targetSpeed(t: number, launch: number): number {
  // Fast after launch, until the menu takes over.
  if (launch >= 0) return 1.7;
  if (t < POWER_ON) return 0;
  if (t < INTRO_TIME) {
    const p = (t - POWER_ON) / LOADING;
    return 0.1 + 2.6 * p * p * p;
  }
  return 0.1;
}

function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number) {
  const cx = w / 2;
  const cy = h / 2;
  const f = h * 0.5;
  // Streak length, in depth units: long at warp speed, a dot when cruising.
  const trail = Math.min(0.3, speed * 0.07);

  ctx.lineCap = "round";
  for (const s of stars) {
    s.z -= speed * dt;
    let x1 = cx + (s.x / s.z) * f;
    let y1 = cy + (s.y / s.z) * f;
    if (s.z <= 0.03 || x1 < -50 || x1 > w + 50 || y1 < -50 || y1 > h + 50) {
      spawn(s, 1);
      x1 = cx + (s.x / s.z) * f;
      y1 = cy + (s.y / s.z) * f;
    }
    const z0 = Math.min(1.2, s.z + trail);
    const x0 = cx + (s.x / z0) * f;
    const y0 = cy + (s.y / z0) * f;

    const near = clamp01(1 - s.z);
    ctx.strokeStyle = `rgba(${TINTS[s.tint]},${0.25 + near * 0.75})`;
    ctx.lineWidth = 1.5 + near * near * 6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

/** Deep space with two slow, coloured clouds. */
function drawSpace(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, hue: number) {
  ctx.fillStyle = "#03030a";
  ctx.fillRect(0, 0, w, h);

  const clouds: [number, number, number, number][] = [
    [0.3, 0.35, hue, 0.32],
    [0.72, 0.65, hue + 0.22, 0.26],
  ];
  for (const [fx, fy, ch, alpha] of clouds) {
    const x = w * fx + Math.sin(t * 0.15 + fx * 9) * w * 0.04;
    const y = h * fy + Math.cos(t * 0.12 + fy * 7) * h * 0.05;
    const g = ctx.createRadialGradient(x, y, 0, x, y, h * 0.85);
    g.addColorStop(0, hsl(ch, 75, 40, alpha));
    g.addColorStop(1, hsl(ch, 75, 30, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Bright core in the middle at warp speed.
  const core = clamp01(speed / 2.6);
  if (core > 0.02) {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.6);
    g.addColorStop(0, `rgba(220,235,255,${core * 0.55})`);
    g.addColorStop(1, "rgba(220,235,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

/* ------------------------------------------------------------------ draw */

/**
 * `time` is seconds since gaming mode started, `launch` seconds since Enter
 * (-1 before). `still` (reduced motion) skips the intro and stops all motion.
 */
export function drawGaming(
  ctx: CanvasRenderingContext2D,
  time: number,
  launch: number,
  w: number,
  h: number,
  still: boolean,
): void {
  const t = still ? INTRO_TIME + 2 : time;
  const hue = gamingHue();

  // A new session starts from rest.
  const dt = time < lastTime ? 0 : Math.min(0.1, time - lastTime);
  if (time < lastTime) speed = 0;
  lastTime = time;
  if (still) speed = 0;
  else speed += (targetSpeed(t, launch) - speed) * (1 - Math.exp(-(launch >= 0 ? 3 : 4) * dt));

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (t < POWER_ON) {
    drawPowerOn(ctx, t / POWER_ON, w, h);
  } else {
    drawSpace(ctx, still ? 0 : t, w, h, hue);
    drawStars(ctx, w, h, still ? 0 : dt);
    if (t < INTRO_TIME) drawLoading(ctx, t - POWER_ON, w, h, hue);
    else if (launch < 0) drawReady(ctx, t - INTRO_TIME, w, h, hue, still);
    else drawLaunch(ctx, launch, w, h, hue);
  }

  ctx.restore();
}

/** Old-TV style: a bright line that opens up to the full screen. */
function drawPowerOn(ctx: CanvasRenderingContext2D, k: number, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const band = Math.max(6, h * k * k * k);
  ctx.fillStyle = `rgba(255,255,255,${1 - k * 0.7})`;
  ctx.fillRect(0, (h - band) / 2, w, band);
}

function drawLoading(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, hue: number) {
  const dots = ".".repeat(Math.floor(t * 3) % 4);

  ctx.font = `800 118px ${SANS}`;
  ctx.shadowColor = hsl(hue, 90, 60);
  ctx.shadowBlur = 40;
  ctx.fillStyle = "#fff";
  // Measured without the dots, so the text does not jump as they appear.
  const title = "ENTERING GAMING MODE";
  const tw = ctx.measureText(title).width;
  ctx.textAlign = "left";
  ctx.fillText(title + dots, (w - tw) / 2, h * 0.34);
  ctx.textAlign = "center";
  ctx.shadowBlur = 0;

  const p = smooth(clamp01(t / LOADING));
  const bw = 1300;
  const bh = 40;
  const bx = (w - bw) / 2;
  const by = h * 0.5;
  ctx.fillStyle = "rgba(3,3,10,0.55)";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);
  const fill = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  fill.addColorStop(0, hsl(hue, 95, 60));
  fill.addColorStop(1, hsl(hue + 0.35, 95, 60));
  ctx.fillStyle = fill;
  ctx.fillRect(bx + 8, by + 8, (bw - 16) * p, bh - 16);

  ctx.font = `500 44px ${MONO}`;
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText(`${Math.round(p * 100)}%`, w / 2, by + bh + 60);
}

function drawTitle(ctx: CanvasRenderingContext2D, w: number, h: number, hue: number, scale = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(w / 2, h * 0.38);
  ctx.scale(scale, scale);
  ctx.font = `900 200px ${SANS}`;
  const title = "GAMING MODE";
  const tw = ctx.measureText(title).width;
  const grad = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
  grad.addColorStop(0, hsl(hue, 95, 62));
  grad.addColorStop(0.5, hsl(hue + 0.18, 95, 66));
  grad.addColorStop(1, hsl(hue + 0.36, 95, 62));
  ctx.shadowColor = hsl(hue + 0.18, 95, 60);
  ctx.shadowBlur = 50;
  ctx.fillStyle = grad;
  ctx.fillText(title, 0, 0);
  ctx.restore();
}

function drawReady(
  ctx: CanvasRenderingContext2D,
  t: number,
  w: number,
  h: number,
  hue: number,
  still: boolean,
) {
  drawTitle(ctx, w, h, hue);

  // Blinks, like an arcade waiting for a player.
  if (still || Math.floor(t / 0.55) % 2 === 0) {
    ctx.font = `700 64px ${MONO}`;
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(255,255,255,0.6)";
    ctx.shadowBlur = 18;
    ctx.fillText(TOUCH ? "TAP TO START" : "PRESS ENTER", w / 2, h * 0.6);
    ctx.shadowBlur = 0;
  }

  // White flash as the loading ends.
  if (!still && t < 0.25) {
    ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.25})`;
    ctx.fillRect(0, 0, w, h);
  }
}

/** The title grows and fades, as if we fly past it. */
function drawLaunch(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, hue: number) {
  const k = clamp01(t / 0.7);
  if (k < 1) drawTitle(ctx, w, h, hue, 1 + k * 1.6, 1 - k);
}
