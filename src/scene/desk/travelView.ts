/**
 * Landfall's trip view, for the right pane of the monitor on that project's
 * page: a dotted map with a plane flying the route, the live flight card, and
 * the next days of the trip. Shapes and text only.
 */

import { ROUTE_CITIES, isLand } from "./world";

const UI = "ui-sans-serif, system-ui, sans-serif";
const MONO = "ui-monospace, monospace";
const BONE = "#f7f5ee";
const GREEN = "#7cf29b";
const MUTED = "#8a9099";
const CARD = "#161a1e";
const LINE = "#262c33";

/* ------------------------------------------------------------------- map */

/** Map window, in degrees. Longitude is 0..360 east, so the Pacific is in the middle. */
const LON0 = 100;
const LON1 = 330;
const LAT0 = 64;
const LAT1 = -58;

const east = (lon: number) => (lon < 0 ? lon + 360 : lon);

/** Land dots, worked out once. */
const DOTS: [number, number][] = [];
for (let lat = LAT0; lat >= LAT1; lat -= 3.4) {
  for (let lon = LON0; lon <= LON1; lon += 3.4) {
    if (isLand(lon > 180 ? lon - 360 : lon, lat)) DOTS.push([lon, lat]);
  }
}

type Rect = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };

function project(map: Rect, lon: number, lat: number): Point {
  return {
    x: map.x + ((east(lon) - LON0) / (LON1 - LON0)) * map.w,
    y: map.y + ((LAT0 - lat) / (LAT0 - LAT1)) * map.h,
  };
}

/* ----------------------------------------------------------------- route */

const AIRPORTS = ROUTE_CITIES;

function airport(map: Rect, code: keyof typeof AIRPORTS) {
  const [lon, lat] = AIRPORTS[code];
  return project(map, lon, lat);
}

type Leg = {
  code: string;
  from: keyof typeof AIRPORTS;
  to: keyof typeof AIRPORTS;
  dep: string;
  arr: string;
  minutes: number;
};

const LEGS: Leg[] = [
  { code: "LF 012", from: "TYO", to: "LAX", dep: "17:05", arr: "10:05", minutes: 600 },
  { code: "LF 604", from: "LAX", to: "SCL", dep: "22:40", arr: "14:25", minutes: 645 },
];

/** Seconds: fly leg 1, wait, fly leg 2, wait, repeat. */
const FLY = 6.5;
const WAIT = 1.8;
const LOOP = (FLY + WAIT) * LEGS.length;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function legState(time: number) {
  const s = time % LOOP;
  const index = Math.min(LEGS.length - 1, Math.floor(s / (FLY + WAIT)));
  const local = s - index * (FLY + WAIT);
  return { index, t: ease(Math.min(1, local / FLY)), landed: local >= FLY };
}

/** Curve for a leg: a quadratic bend, to the north or to the west. */
function legCurve(map: Rect, leg: Leg) {
  const a = airport(map, leg.from);
  const b = airport(map, leg.to);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  // Normal pointing up/left of the direction of travel.
  let nx = dy / len;
  let ny = -dx / len;
  if (ny > 0 || (Math.abs(ny) < 0.3 && nx > 0)) {
    nx = -nx;
    ny = -ny;
  }
  const c = { x: mx + nx * len * 0.22, y: my + ny * len * 0.22 };
  return { a, b, c };
}

function bezier(p: { a: Point; b: Point; c: Point }, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * p.a.x + 2 * u * t * p.c.x + t * t * p.b.x,
    y: u * u * p.a.y + 2 * u * t * p.c.y + t * t * p.b.y,
  };
}

function tangent(p: { a: Point; b: Point; c: Point }, t: number) {
  const u = 1 - t;
  const x = 2 * u * (p.c.x - p.a.x) + 2 * t * (p.b.x - p.c.x);
  const y = 2 * u * (p.c.y - p.a.y) + 2 * t * (p.b.y - p.c.y);
  return Math.atan2(y, x);
}

function strokeCurve(ctx: CanvasRenderingContext2D, p: { a: Point; b: Point; c: Point }, t0: number, t1: number) {
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const pt = bezier(p, t0 + ((t1 - t0) * i) / 40);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
}

/** Top view of a plane, nose along +x. */
const PLANE_HALF: [number, number][] = [
  [20, 0], [6, -3.5], [-3, -18], [-9, -18], [-5, -3.5], [-14, -3.5], [-19, -9], [-23, -9], [-20, 0],
];

function drawPlane(ctx: CanvasRenderingContext2D, at: Point, angle: number, scale: number, glow: string) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.beginPath();
  PLANE_HALF.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  for (let i = PLANE_HALF.length - 1; i >= 0; i--) ctx.lineTo(PLANE_HALF[i][0], -PLANE_HALF[i][1]);
  ctx.closePath();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = BONE;
  ctx.fill();
  ctx.restore();
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function sun(ctx: CanvasRenderingContext2D, x: number, y: number, cloudy: boolean) {
  ctx.fillStyle = "#ffcf5a";
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  if (cloudy) {
    ctx.fillStyle = "#c9ced6";
    ctx.beginPath();
    ctx.arc(x + 6, y + 7, 9, 0, Math.PI * 2);
    ctx.arc(x + 16, y + 5, 8, 0, Math.PI * 2);
    ctx.arc(x - 2, y + 9, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ draw */

const DAYS = [
  { day: "SAT 21", title: "Hotel check-in", time: "15:00", temp: "26°", cloudy: false },
  { day: "SUN 22", title: "Valparaíso day trip", time: "09:30", temp: "23°", cloudy: true },
  { day: "MON 23", title: "Cajón del Maipo hike", time: "08:00", temp: "21°", cloudy: false },
];

export function drawTravel(
  ctx: CanvasRenderingContext2D,
  time: number,
  accent: string,
  x0: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.translate(x0, 0);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();

  ctx.fillStyle = "#0e1113";
  ctx.fillRect(0, 0, w, h);

  // ---- Browser chrome
  const chromeH = 78;
  ctx.fillStyle = "#16181d";
  ctx.fillRect(0, 0, w, chromeH);
  ctx.fillStyle = "#30363d";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(38 + i * 32, chromeH / 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#22262c";
  box(ctx, 138, 20, 520, 38, 19);
  ctx.fillStyle = "#6e7681";
  ctx.font = `22px ${MONO}`;
  ctx.fillText("localhost:8081/trip/santiago", 162, 47);

  const pad = 36;

  // ---- Trip header
  ctx.fillStyle = BONE;
  ctx.font = `700 40px ${UI}`;
  ctx.fillText("Trip to Santiago", pad, chromeH + 62);
  ctx.fillStyle = MUTED;
  ctx.font = `24px ${UI}`;
  ctx.fillText("Dec 20 – Jan 4 · 3 travellers", pad, chromeH + 98);
  const avatars = ["#4f8cff", "#ff8fb1", GREEN];
  avatars.forEach((color, i) => {
    const ax = w - pad - 30 - i * 40;
    ctx.fillStyle = "#0e1113";
    ctx.beginPath();
    ctx.arc(ax, chromeH + 66, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ax, chromeH + 66, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  // ---- Map
  const map: Rect = { x: pad, y: chromeH + 124, w: w - pad * 2, h: 360 };
  ctx.fillStyle = CARD;
  box(ctx, map.x, map.y, map.w, map.h, 18);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(map.x, map.y, map.w, map.h, 18);
  ctx.clip();

  ctx.fillStyle = "#3d4854";
  for (const [lon, lat] of DOTS) {
    const p = project(map, lon, lat);
    ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
  }

  const state = legState(time);
  LEGS.forEach((leg, i) => {
    const curve = legCurve(map, leg);
    const flown = i < state.index ? 1 : i === state.index ? state.t : 0;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = `${accent}66`;
    strokeCurve(ctx, curve, flown, 1);
    ctx.setLineDash([]);
    if (flown > 0) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      strokeCurve(ctx, curve, 0, flown);
    }
  });

  // Airports
  (Object.keys(AIRPORTS) as (keyof typeof AIRPORTS)[]).forEach((code) => {
    const p = airport(map, code);
    const isNext = LEGS[state.index].to === code;
    if (isNext) {
      const pulse = (time * 0.8) % 1;
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 1 - pulse;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8 + pulse * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = BONE;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `600 22px ${UI}`;
    const tw = ctx.measureText(code).width + 18;
    ctx.fillStyle = "rgba(14,17,19,0.85)";
    box(ctx, p.x - tw / 2, p.y + 14, tw, 32, 8);
    ctx.fillStyle = BONE;
    ctx.textAlign = "center";
    ctx.fillText(code, p.x, p.y + 38);
    ctx.textAlign = "left";
  });

  const curve = legCurve(map, LEGS[state.index]);
  drawPlane(ctx, bezier(curve, state.t), tangent(curve, Math.min(state.t, 0.999)), 1.5, accent);
  ctx.restore();

  // ---- Flight card
  const leg = LEGS[state.index];
  const card: Rect = { x: pad, y: map.y + map.h + 18, w: w - pad * 2, h: 150 };
  ctx.fillStyle = CARD;
  box(ctx, card.x, card.y, card.w, card.h, 18);

  ctx.fillStyle = MUTED;
  ctx.font = `22px ${MONO}`;
  ctx.fillText(leg.code, card.x + 26, card.y + 40);
  ctx.fillStyle = BONE;
  ctx.font = `700 34px ${UI}`;
  ctx.fillText(`${leg.from}  →  ${leg.to}`, card.x + 26, card.y + 82);

  const status = state.landed ? "Landed" : "In the air";
  ctx.font = `600 22px ${UI}`;
  const sw = ctx.measureText(status).width + 34;
  ctx.fillStyle = state.landed ? "#2a3038" : "#173322";
  box(ctx, card.x + card.w - 26 - sw, card.y + 22, sw, 36, 18);
  ctx.fillStyle = state.landed ? BONE : GREEN;
  ctx.fillText(status, card.x + card.w - 26 - sw + 17, card.y + 48);

  const left = Math.round(leg.minutes * (1 - state.t));
  ctx.fillStyle = MUTED;
  ctx.font = `22px ${UI}`;
  ctx.textAlign = "right";
  ctx.fillText(
    state.landed ? `Arrived ${leg.arr}` : `${Math.floor(left / 60)}h ${String(left % 60).padStart(2, "0")}m left`,
    card.x + card.w - 26,
    card.y + 84,
  );
  ctx.textAlign = "left";

  // Progress bar with the departure and arrival times.
  const bar = { x: card.x + 26, y: card.y + 110, w: card.w - 52 };
  ctx.fillStyle = LINE;
  box(ctx, bar.x, bar.y, bar.w, 6, 3);
  ctx.fillStyle = accent;
  box(ctx, bar.x, bar.y, Math.max(6, bar.w * state.t), 6, 3);
  ctx.fillStyle = MUTED;
  ctx.font = `20px ${MONO}`;
  ctx.fillText(leg.dep, bar.x, bar.y + 32);
  ctx.textAlign = "right";
  ctx.fillText(leg.arr, bar.x + bar.w, bar.y + 32);
  ctx.textAlign = "left";

  // ---- Next days
  let y = card.y + card.h + 44;
  ctx.fillStyle = MUTED;
  ctx.font = `600 20px ${UI}`;
  ctx.fillText("NEXT UP", pad, y);
  y += 14;
  for (const d of DAYS) {
    ctx.fillStyle = LINE;
    ctx.fillRect(pad, y, w - pad * 2, 2);
    ctx.fillStyle = MUTED;
    ctx.font = `20px ${MONO}`;
    ctx.fillText(d.day, pad, y + 42);
    ctx.fillStyle = BONE;
    ctx.font = `500 26px ${UI}`;
    ctx.fillText(d.title, pad + 120, y + 43);
    ctx.fillStyle = MUTED;
    ctx.font = `22px ${UI}`;
    ctx.textAlign = "right";
    ctx.fillText(d.temp, w - pad, y + 43);
    ctx.fillText(d.time, w - pad - 110, y + 43);
    ctx.textAlign = "left";
    sun(ctx, w - pad - 76, y + 34, d.cloudy);
    y += 62;
  }

  ctx.restore();
}
