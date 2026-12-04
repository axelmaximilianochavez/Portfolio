/**
 * ChillRoom's game view, for the right pane of the monitor on that project's
 * page: a cosy living room at night with three small players. Drawn with
 * shapes only, no engine logos or game art.
 */

const UI_FONT = "ui-sans-serif, system-ui, sans-serif";

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Same stars every frame. */
const STARS = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 73) % 100,
  y: (i * 41) % 100,
  r: i % 4 === 0 ? 2.6 : 1.6,
}));

const TREE_LIGHTS = ["#ff6b6b", "#ffd166", "#6ee7ff", "#b98cff", "#7ee787"];

const CHAT = [
  ["kai", "who brought snacks?"],
  ["nora", "me, pizza on the table"],
  ["axel", "TV is on, sit down"],
  ["kai", "this song is so chill"],
];

type Player = {
  name: string;
  body: string;
  hair: string;
  skin: string;
};

const PLAYERS: Player[] = [
  { name: "axel", body: "#4f8cff", hair: "#2a1d14", skin: "#e8b48f" },
  { name: "nora", body: "#ff8fb1", hair: "#5a2e1e", skin: "#f3cba5" },
  { name: "kai", body: "#7ee787", hair: "#151515", skin: "#c98f66" },
];

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  x: number,
  footY: number,
  bob: number,
  sitting: boolean,
  facing: 1 | -1,
) {
  const bodyH = sitting ? 62 : 92;
  const bodyW = 58;
  const top = footY - bodyH + bob;

  // Shadow
  if (!sitting) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(x, footY + 4, 38, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body
  ctx.fillStyle = p.body;
  box(ctx, x - bodyW / 2, top, bodyW, bodyH, 24);

  // Head
  const headY = top - 30;
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(x, headY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(x, headY - 4, 31, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();

  // Eyes, looking the way the player faces
  ctx.fillStyle = "#1b1424";
  for (const dx of [-9, 9]) {
    ctx.beginPath();
    ctx.arc(x + dx + facing * 6, headY + 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Name tag
  ctx.font = `600 24px ${UI_FONT}`;
  const tagW = ctx.measureText(p.name).width + 22;
  ctx.fillStyle = "rgba(10,8,16,0.7)";
  box(ctx, x - tagW / 2, headY - 78, tagW, 34, 17);
  ctx.fillStyle = "#f4efff";
  ctx.textAlign = "center";
  ctx.fillText(p.name, x, headY - 53);
  ctx.textAlign = "left";
}

export function drawGame(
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

  // ---- Tab bar: "Game" with a play icon, like a game view in an editor.
  const barH = 78;
  ctx.fillStyle = "#15131b";
  ctx.fillRect(0, 0, w, barH);
  ctx.fillStyle = "#231e2e";
  box(ctx, 18, 12, 190, barH - 24, 10);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(40, barH / 2 - 12);
  ctx.lineTo(40, barH / 2 + 12);
  ctx.lineTo(60, barH / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ece6f7";
  ctx.font = `500 30px ${UI_FONT}`;
  ctx.fillText("Game", 76, barH / 2 + 10);
  ctx.fillStyle = "#7d7590";
  ctx.font = `26px ${UI_FONT}`;
  ctx.textAlign = "right";
  ctx.fillText("1920 × 1080", w - 26, barH / 2 + 9);
  ctx.textAlign = "left";

  // ---- Room
  const top = barH;
  const floorY = top + (h - top) * 0.66;

  const wall = ctx.createLinearGradient(0, top, 0, floorY);
  wall.addColorStop(0, "#160f28");
  wall.addColorStop(1, "#2b1d46");
  ctx.fillStyle = wall;
  ctx.fillRect(0, top, w, floorY - top);

  const floor = ctx.createLinearGradient(0, floorY, 0, h);
  floor.addColorStop(0, "#33243f");
  floor.addColorStop(1, "#1b1422");
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const y = floorY + (h - floorY) * (i / 6) ** 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // LED strip under the ceiling, and its glow on the wall.
  const glow = ctx.createLinearGradient(0, top, 0, top + 260);
  glow.addColorStop(0, `${accent}55`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, top, w, 260);
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 28;
  ctx.fillStyle = accent;
  ctx.fillRect(0, top + 16, w, 7);
  ctx.restore();

  // Window with a night sky.
  const win = { x: 250, y: top + 90, w: 230, h: 220 };
  ctx.fillStyle = "#0b0a1a";
  ctx.fillRect(win.x, win.y, win.w, win.h);
  for (const s of STARS) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 2 + s.x);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(win.x + (s.x / 100) * win.w, win.y + (s.y / 100) * win.h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f5ecc8";
  ctx.beginPath();
  ctx.arc(win.x + win.w * 0.72, win.y + win.h * 0.3, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3a2b52";
  ctx.lineWidth = 12;
  ctx.strokeRect(win.x, win.y, win.w, win.h);
  ctx.beginPath();
  ctx.moveTo(win.x + win.w / 2, win.y);
  ctx.lineTo(win.x + win.w / 2, win.y + win.h);
  ctx.moveTo(win.x, win.y + win.h / 2);
  ctx.lineTo(win.x + win.w, win.y + win.h / 2);
  ctx.lineWidth = 6;
  ctx.stroke();

  // Christmas tree in the left corner, lights blinking.
  const tree = { x: 95, base: floorY + 30 };
  ctx.fillStyle = "#5a3b22";
  ctx.fillRect(tree.x - 12, tree.base - 40, 24, 40);
  ctx.fillStyle = "#1f6b4a";
  for (let i = 0; i < 3; i++) {
    const tw = 150 - i * 34;
    const ty = tree.base - 40 - i * 78;
    ctx.beginPath();
    ctx.moveTo(tree.x - tw / 2, ty);
    ctx.lineTo(tree.x + tw / 2, ty);
    ctx.lineTo(tree.x, ty - 120);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 14; i++) {
    const row = i % 4;
    const ly = tree.base - 60 - row * 60 - ((i * 17) % 20);
    const spread = 60 - row * 14;
    const lx = tree.x + (((i * 37) % 100) / 100 - 0.5) * spread * 2;
    const on = Math.floor(time * 2 + i) % 3 !== 0;
    ctx.fillStyle = TREE_LIGHTS[i % TREE_LIGHTS.length];
    ctx.globalAlpha = on ? 1 : 0.25;
    ctx.beginPath();
    ctx.arc(lx, ly, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(tree.x, tree.base - 40 - 2 * 78 - 120, 11, 0, Math.PI * 2);
  ctx.fill();

  // Sofa under the window.
  const sofa = { x: 200, y: floorY - 40, w: 330 };
  ctx.fillStyle = "#3f2a63";
  box(ctx, sofa.x, sofa.y - 70, sofa.w, 110, 22);
  ctx.fillStyle = "#4d347a";
  box(ctx, sofa.x + 20, sofa.y, sofa.w - 40, 60, 14);
  ctx.fillStyle = "#3a275c";
  box(ctx, sofa.x - 14, sofa.y - 20, 44, 84, 16);
  box(ctx, sofa.x + sofa.w - 30, sofa.y - 20, 44, 84, 16);

  // TV on a low cabinet, playing a cartoon.
  const tv = { x: 640, y: floorY - 250, w: 300, h: 170 };
  ctx.fillStyle = "#2a2032";
  box(ctx, tv.x - 10, floorY - 60, tv.w + 20, 80, 8);
  ctx.fillStyle = "#0c0a10";
  box(ctx, tv.x, tv.y, tv.w, tv.h, 8);
  const hue = (time * 40) % 360;
  ctx.fillStyle = `hsl(${hue} 70% 55%)`;
  ctx.fillRect(tv.x + 10, tv.y + 10, tv.w - 20, tv.h - 20);
  ctx.fillStyle = `hsl(${(hue + 150) % 360} 80% 65%)`;
  const ballX = tv.x + 40 + ((Math.sin(time * 1.7) + 1) / 2) * (tv.w - 80);
  const ballY = tv.y + tv.h - 40 - Math.abs(Math.sin(time * 3.4)) * 80;
  ctx.beginPath();
  ctx.arc(ballX, ballY, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0c0a10";
  ctx.fillRect(tv.x + tv.w / 2 - 6, tv.y + tv.h, 12, floorY - 60 - tv.y - tv.h);

  // Speaker on the cabinet, with notes floating up.
  const spk = { x: tv.x + tv.w - 40, y: floorY - 110 };
  ctx.fillStyle = "#1c1722";
  box(ctx, spk.x, spk.y, 36, 50, 6);
  ctx.font = `30px ${UI_FONT}`;
  for (let k = 0; k < 3; k++) {
    const p = (time * 0.35 + k / 3) % 1;
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = accent;
    ctx.fillText(k % 2 ? "♪" : "♫", spk.x + 10 + Math.sin(p * 6 + k) * 18, spk.y - 10 - p * 150);
  }
  ctx.globalAlpha = 1;

  // ---- Players
  const [p1, p2, p3] = PLAYERS;
  // Sitting on the sofa, nodding to the music.
  drawPlayer(ctx, p1, sofa.x + 110, sofa.y + 6, Math.sin(time * 4) * 2, true, 1);
  // Walking back and forth in front.
  const walk = Math.sin(time * 0.45);
  const walkX = 560 + walk * 260;
  const facing: 1 | -1 = Math.cos(time * 0.45) >= 0 ? 1 : -1;
  drawPlayer(ctx, p2, walkX, floorY + 210, -Math.abs(Math.sin(time * 6)) * 8, false, facing);
  // Dancing next to the TV.
  drawPlayer(ctx, p3, 860, floorY + 130, -Math.abs(Math.sin(time * 3.2)) * 14, false, -1);

  // ---- HUD
  ctx.fillStyle = "rgba(10,8,16,0.65)";
  box(ctx, 22, top + 44, 210, 46, 23);
  ctx.fillStyle = "#7ee787";
  ctx.beginPath();
  ctx.arc(48, top + 67, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4efff";
  ctx.font = `600 24px ${UI_FONT}`;
  ctx.fillText("Lobby · 3 / 5", 66, top + 76);

  // Chat, one new line every few seconds.
  const step = Math.floor(time / 3.5);
  ctx.fillStyle = "rgba(10,8,16,0.6)";
  box(ctx, 22, h - 128, 420, 104, 14);
  ctx.font = `24px ${UI_FONT}`;
  for (let i = 0; i < 2; i++) {
    const [who, text] = CHAT[(step + i) % CHAT.length];
    const y = h - 88 + i * 40;
    ctx.fillStyle = accent;
    ctx.fillText(who, 40, y);
    ctx.fillStyle = "#e9e3f5";
    ctx.fillText(text, 40 + ctx.measureText(`${who}  `).width, y);
  }

  ctx.restore();
}
