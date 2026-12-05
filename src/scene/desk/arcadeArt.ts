import type { Rect } from "./arcade";
import { seededRandom } from "../../lib/random";

/**
 * Small moving pictures for the arcade menu, one per game. Drawn inside `r`
 * (pixels); `t` is seconds, for the motion. The caller clips to `r`.
 */

const rand = seededRandom(7);
const SKY_STARS = Array.from({ length: 60 }, () => ({ x: rand(), y: rand() * 0.5, r: rand() < 0.2 ? 3 : 1.8 }));
const SNOW = Array.from({ length: 70 }, () => ({ x: rand(), y: rand(), s: 0.04 + rand() * 0.06 }));
const WINDOWS = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), on: rand() < 0.55 }));
const BUILDINGS = Array.from({ length: 16 }, () => ({ w: 0.04 + rand() * 0.05, h: 0.08 + rand() * 0.2 }));

const wrap = (x: number) => ((x % 1) + 1) % 1;

/* -------------------------------------------------------------- snowboard */

export function drawSnowArt(ctx: CanvasRenderingContext2D, r: Rect, t: number): void {
  const { x, y, w, h } = r;

  // Night sky and stars.
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#0a1230");
  sky.addColorStop(1, "#33508c");
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (const s of SKY_STARS) ctx.fillRect(x + s.x * w, y + s.y * h, s.r, s.r);

  // Moon.
  ctx.fillStyle = "#f4f1dc";
  ctx.beginPath();
  ctx.arc(x + w * 0.82, y + h * 0.2, h * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Far mountains.
  ctx.fillStyle = "#1c2b55";
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.55);
  [0.12, 0.25, 0.38, 0.52, 0.66, 0.8, 0.93, 1].forEach((fx, i) => {
    ctx.lineTo(x + fx * w, y + h * (i % 2 === 0 ? 0.3 : 0.5));
  });
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();

  // The slope, falling to the right.
  const slopeY = (fx: number) => y + h * (0.5 + fx * 0.3);
  const snow = ctx.createLinearGradient(0, y + h * 0.5, 0, y + h);
  snow.addColorStop(0, "#eef4ff");
  snow.addColorStop(1, "#a9bde6");
  ctx.fillStyle = snow;
  ctx.beginPath();
  ctx.moveTo(x, slopeY(0));
  ctx.lineTo(x + w, slopeY(1));
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();

  // Pine trees sliding past (uphill = toward the left).
  for (let i = 0; i < 6; i++) {
    const fx = wrap(i / 6 - t * 0.12) * 1.2 - 0.1;
    const base = slopeY(fx) + h * (i % 2 === 0 ? 0.04 : 0.16);
    const size = h * (i % 2 === 0 ? 0.16 : 0.22);
    const tx = x + fx * w;
    ctx.fillStyle = "#1f4a44";
    ctx.beginPath();
    ctx.moveTo(tx, base - size);
    ctx.lineTo(tx - size * 0.38, base);
    ctx.lineTo(tx + size * 0.38, base);
    ctx.fill();
    ctx.fillStyle = "#f3f7ff";
    ctx.beginPath();
    ctx.moveTo(tx, base - size);
    ctx.lineTo(tx - size * 0.14, base - size * 0.62);
    ctx.lineTo(tx + size * 0.14, base - size * 0.62);
    ctx.fill();
  }

  // The rider, carving with a small bounce.
  const fx = 0.42 + Math.sin(t * 1.4) * 0.05;
  const angle = Math.atan2(h * 0.3, w);
  const rx = x + fx * w;
  const ry = slopeY(fx) - h * 0.02 - Math.abs(Math.sin(t * 2.8)) * h * 0.02;
  const u = h * 0.06;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(angle);
  // Spray behind the board.
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (let i = 0; i < 6; i++) {
    const k = wrap(t * 2 + i / 6);
    ctx.beginPath();
    ctx.arc(-u * (1.2 + k * 2), -k * u * 0.8, u * 0.18 * (1 - k), 0, Math.PI * 2);
    ctx.fill();
  }
  // Board.
  ctx.strokeStyle = "#ff5fa2";
  ctx.lineCap = "round";
  ctx.lineWidth = u * 0.32;
  ctx.beginPath();
  ctx.moveTo(-u * 1.1, 0);
  ctx.lineTo(u * 1.1, 0);
  ctx.stroke();
  // Legs, body and arms.
  ctx.strokeStyle = "#1b2440";
  ctx.lineWidth = u * 0.3;
  ctx.beginPath();
  ctx.moveTo(-u * 0.45, -u * 0.15);
  ctx.lineTo(-u * 0.1, -u * 1.0);
  ctx.lineTo(u * 0.45, -u * 0.15);
  ctx.moveTo(-u * 0.1, -u * 1.0);
  ctx.lineTo(0, -u * 1.9);
  ctx.moveTo(-u * 0.9, -u * 1.5);
  ctx.lineTo(u * 0.8, -u * 1.7);
  ctx.stroke();
  // Jacket and head.
  ctx.strokeStyle = "#6ee7ff";
  ctx.lineWidth = u * 0.42;
  ctx.beginPath();
  ctx.moveTo(-u * 0.08, -u * 1.05);
  ctx.lineTo(0, -u * 1.8);
  ctx.stroke();
  ctx.fillStyle = "#f2c9a0";
  ctx.beginPath();
  ctx.arc(u * 0.05, -u * 2.25, u * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Falling snow.
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (const s of SNOW) {
    const sx = x + wrap(s.x - t * 0.05) * w;
    const sy = y + wrap(s.y + t * s.s * 3) * h;
    ctx.fillRect(sx, sy, 4, 4);
  }
}

/* ----------------------------------------------------------------- flight */

export function drawFlightArt(ctx: CanvasRenderingContext2D, r: Rect, t: number): void {
  const { x, y, w, h } = r;

  // Sunset sky and sun.
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#1d1650");
  sky.addColorStop(0.6, "#b2477a");
  sky.addColorStop(1, "#ffae6b");
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  const sun = ctx.createRadialGradient(x + w * 0.7, y + h * 0.78, 0, x + w * 0.7, y + h * 0.78, h * 0.3);
  sun.addColorStop(0, "rgba(255,236,170,1)");
  sun.addColorStop(0.4, "rgba(255,200,120,0.8)");
  sun.addColorStop(1, "rgba(255,180,110,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(x, y, w, h);

  // City skyline scrolling left, with lit windows.
  let bx = x - wrap(t * 0.03) * w * 0.12;
  let i = 0;
  ctx.fillStyle = "#170f2c";
  while (bx < x + w) {
    const b = BUILDINGS[i % BUILDINGS.length];
    const bw = b.w * w;
    const bh = b.h * h;
    ctx.fillRect(bx, y + h - bh, bw - 4, bh);
    i++;
    bx += bw;
  }
  ctx.fillStyle = "rgba(255,214,140,0.85)";
  for (const win of WINDOWS) {
    if (win.on) ctx.fillRect(x + win.x * w, y + h * (1 - win.y * 0.16) - 6, 6, 6);
  }

  // Clouds drifting past at two speeds.
  const cloud = (cx: number, cy: number, s: number, alpha: number) => {
    ctx.fillStyle = `rgba(255,240,245,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 1.6, s * 0.55, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - s * 0.7, cy + s * 0.1, s * 0.9, s * 0.45, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + s * 0.8, cy + s * 0.12, s, s * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let c = 0; c < 4; c++) {
    cloud(x + (wrap(c / 4 - t * 0.04) * 1.4 - 0.2) * w, y + h * (0.2 + (c % 2) * 0.22), h * 0.08, 0.45);
  }

  // The plane, bobbing, with a trail behind it.
  const px = x + w * 0.4;
  const py = y + h * 0.42 + Math.sin(t * 1.6) * h * 0.04;
  const u = h * 0.07;
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = u * 0.12;
  ctx.beginPath();
  ctx.moveTo(px - u * 1.8, py);
  ctx.lineTo(x, py + Math.sin(t * 1.6 - 1) * h * 0.03);
  ctx.stroke();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.cos(t * 1.6) * 0.06);
  ctx.fillStyle = "#f5f7ff";
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, u * 1.9, u * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing and tail.
  ctx.beginPath();
  ctx.moveTo(-u * 0.2, 0);
  ctx.lineTo(-u * 0.9, u * 1.1);
  ctx.lineTo(-u * 0.3, u * 1.1);
  ctx.lineTo(u * 0.6, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-u * 1.5, 0);
  ctx.lineTo(-u * 1.95, -u * 0.95);
  ctx.lineTo(-u * 1.55, -u * 0.95);
  ctx.lineTo(-u * 1.0, 0);
  ctx.fill();
  // Stripe and windows.
  ctx.fillStyle = "#6ee7ff";
  ctx.fillRect(-u * 1.5, u * 0.05, u * 3, u * 0.1);
  ctx.fillStyle = "#26304f";
  for (let k = 0; k < 6; k++) ctx.fillRect(-u * 0.9 + k * u * 0.38, -u * 0.16, u * 0.18, u * 0.14);
  ctx.restore();
}
