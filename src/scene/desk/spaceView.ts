/**
 * Holocron Archive's view, for the right pane of the monitor on that
 * project's page: the app's starfield, a spiral galaxy, and a small ship
 * flying around it. An original ship shape, no film designs.
 */

const UI = "ui-sans-serif, system-ui, sans-serif";
const MONO = "ui-monospace, monospace";

/** Seeded random, so the stars are the same every frame. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rand = random(42);

/** Background stars: position 0..1, size, twinkle phase. */
const STARS = Array.from({ length: 140 }, () => ({
  x: rand(),
  y: rand(),
  r: rand() < 0.15 ? 2.6 : 1.4,
  phase: rand() * Math.PI * 2,
}));

/** Stars drifting past, for a sense of motion. */
const DRIFT = Array.from({ length: 40 }, () => ({ x: rand(), y: rand(), speed: 0.03 + rand() * 0.06 }));

/** Galaxy: two spiral arms of dots, as (radius 0..1, angle, colour). */
const GALAXY = Array.from({ length: 520 }, (_, i) => {
  const arm = i % 2;
  const r = rand() ** 0.7;
  const angle = arm * Math.PI + r * 5.2 + (rand() - 0.5) * 0.7;
  const color = r < 0.25 ? "#fff1d6" : rand() < 0.5 ? "#9fd3ff" : "#c9a8ff";
  return { r, angle, color, size: r < 0.2 ? 3.5 : 2.5 };
});

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Body outline, nose along +x. Mirrored for the other side. */
const HULL: [number, number][] = [[34, 0], [12, -5], [-8, -9], [-20, -7], [-24, -4]];
const WING: [number, number][] = [[4, -7], [-12, -26], [-20, -27], [-16, -8]];

function mirrored(ctx: CanvasRenderingContext2D, half: [number, number][]) {
  ctx.beginPath();
  half.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  for (let i = half.length - 1; i >= 0; i--) ctx.lineTo(half[i][0], -half[i][1]);
  ctx.closePath();
  ctx.fill();
}

function drawShip(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, scale: number, accent: string, time: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Engine glow
  const flicker = 1 + Math.sin(time * 40) * 0.08;
  const glow = ctx.createRadialGradient(-26, 0, 0, -26, 0, 22 * flicker);
  glow.addColorStop(0, "rgba(255,240,200,1)");
  glow.addColorStop(0.3, "rgba(255,190,80,0.8)");
  glow.addColorStop(1, "rgba(255,150,40,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(-26, 0, 22 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Wings, one each side
  ctx.fillStyle = "#6f7c8c";
  ctx.beginPath();
  WING.forEach(([wx, wy], i) => (i === 0 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy)));
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  WING.forEach(([wx, wy], i) => (i === 0 ? ctx.moveTo(wx, -wy) : ctx.lineTo(wx, -wy)));
  ctx.closePath();
  ctx.fill();
  // Wing tips in the accent colour
  ctx.fillStyle = accent;
  ctx.fillRect(-20, -28, 8, 3);
  ctx.fillRect(-20, 25, 8, 3);

  // Hull and cockpit
  ctx.fillStyle = "#d9dee6";
  mirrored(ctx, HULL);
  ctx.fillStyle = "#1d2a3a";
  ctx.beginPath();
  ctx.ellipse(12, 0, 8, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-14, -1.5, 18, 3);

  ctx.restore();
}

/** Ship path: an ellipse around the galaxy, tilted toward the viewer. */
function shipAt(time: number, cx: number, cy: number) {
  const a = time * 0.42;
  return {
    x: cx + Math.cos(a) * 400,
    y: cy + Math.sin(a) * 150,
    // Bigger at the front of the loop, smaller at the back.
    scale: 1.35 + Math.sin(a) * 0.45,
    angle: Math.atan2(Math.cos(a) * 150, -Math.sin(a) * 400),
    front: Math.sin(a) > 0,
  };
}

export function drawSpace(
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
  box(ctx, 138, 20, 420, 38, 19);
  ctx.fillStyle = "#6e7681";
  ctx.font = `22px ${MONO}`;
  ctx.fillText("localhost:5173", 162, 47);

  // ---- Space
  const top = chromeH;
  ctx.fillStyle = "#020309";
  ctx.fillRect(0, top, w, h - top);

  for (const s of STARS) {
    ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.2 + s.phase));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(s.x * w, top + s.y * (h - top), s.r, s.r);
  }
  // Drifting stars, streaking a little.
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = "#cfe6ff";
  for (const d of DRIFT) {
    const sx = (1 - ((d.x + time * d.speed) % 1)) * w;
    ctx.fillRect(sx, top + d.y * (h - top), 10 + d.speed * 120, 1.6);
  }
  ctx.globalAlpha = 1;

  // ---- Galaxy, turning slowly
  const cx = w * 0.52;
  const cy = top + (h - top) * 0.56;
  const ship = shipAt(time, cx, cy);
  if (!ship.front) drawShip(ctx, ship.x, ship.y, ship.angle, ship.scale, accent, time);

  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 230);
  core.addColorStop(0, "rgba(255,236,200,1)");
  core.addColorStop(0.25, "rgba(160,140,255,0.4)");
  core.addColorStop(1, "rgba(60,80,200,0)");
  ctx.fillStyle = core;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.45);
  ctx.beginPath();
  ctx.arc(0, 0, 230, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const spin = time * 0.12;
  for (const g of GALAXY) {
    const a = g.angle + spin;
    const gx = cx + Math.cos(a) * g.r * 350;
    const gy = cy + Math.sin(a) * g.r * 350 * 0.42;
    ctx.globalAlpha = 1 - g.r * 0.6;
    ctx.fillStyle = g.color;
    ctx.fillRect(gx, gy, g.size, g.size);
  }
  ctx.globalAlpha = 1;

  if (ship.front) drawShip(ctx, ship.x, ship.y, ship.angle, ship.scale, accent, time);

  // ---- App header over the scene
  ctx.fillStyle = "#f2f4f8";
  ctx.font = `700 38px ${UI}`;
  ctx.fillText("Holocron Archive", 36, top + 64);
  const tabs = ["Films", "People", "Planets", "Starships"];
  ctx.font = `500 22px ${UI}`;
  let tx = 36;
  tabs.forEach((tab, i) => {
    const tw = ctx.measureText(tab).width + 30;
    ctx.fillStyle = i === 3 ? accent : "rgba(255,255,255,0.08)";
    box(ctx, tx, top + 88, tw, 38, 19);
    ctx.fillStyle = i === 3 ? "#04121f" : "#c9d1d9";
    ctx.fillText(tab, tx + 15, top + 114);
    tx += tw + 10;
  });

  // Footer chip: what the background is.
  ctx.font = `20px ${MONO}`;
  const label = "<Starfield count={2500} />";
  const lw = ctx.measureText(label).width + 28;
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  box(ctx, 36, h - 70, lw, 40, 10);
  ctx.fillStyle = "#8b949e";
  ctx.fillText(label, 50, h - 43);

  ctx.restore();
}
