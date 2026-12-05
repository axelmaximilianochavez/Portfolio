import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * The open sketchbook's two pages, drawn once to a canvas.
 *
 * Static, unlike the monitor: it's built in useMemo and never touched again, so
 * there's no per-frame cost. A second spread is shown after a page flip.
 *
 * The content is deliberately wireframe grammar rather than legible detail — at
 * the scale this appears on screen (a few dozen pixels) individual strokes are
 * sub-pixel, so what has to survive is the *silhouette* of UI sketching: boxes
 * with crossed placeholder images, stacks of ruled text lines, circles, arrows
 * between screens, and annotations in the margin.
 */

const W = 1024;
const H = 720;

const PAPER = "#efeae0";
const RULE = "#dcd5c7";
const INK = "#4a4f5c";
const INK_SOFT = "#8b8f9c";
const ACCENT = "#9aa4c4";

/** Deterministic jitter, so strokes look hand-drawn but never change. */
function wobble(seed: number, amount = 2) {
  return (Math.sin(seed * 12.9898) * 43758.5453 % 1) * amount;
}

function strokeRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed = 1,
) {
  ctx.beginPath();
  ctx.moveTo(x + wobble(seed), y + wobble(seed + 1));
  ctx.lineTo(x + w + wobble(seed + 2), y + wobble(seed + 3));
  ctx.lineTo(x + w + wobble(seed + 4), y + h + wobble(seed + 5));
  ctx.lineTo(x + wobble(seed + 6), y + h + wobble(seed + 7));
  ctx.closePath();
  ctx.stroke();
}

/** A stack of short ruled lines standing in for body copy. */
function textLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  count: number,
  gap = 13,
) {
  ctx.strokeStyle = INK_SOFT;
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i++) {
    const len = w * (0.6 + ((i * 37) % 40) / 100);
    ctx.beginPath();
    ctx.moveTo(x, y + i * gap);
    ctx.lineTo(x + len, y + i * gap);
    ctx.stroke();
  }
}

function drawPages(ctx: CanvasRenderingContext2D) {
  // Paper
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Faint ruling across both pages
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  for (let y = 40; y < H; y += 26) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(W - 24, y);
    ctx.stroke();
  }

  // Spine shadow down the middle
  const spine = ctx.createLinearGradient(W / 2 - 34, 0, W / 2 + 34, 0);
  spine.addColorStop(0, "rgba(120,110,95,0)");
  spine.addColorStop(0.5, "rgba(120,110,95,0.30)");
  spine.addColorStop(1, "rgba(120,110,95,0)");
  ctx.fillStyle = spine;
  ctx.fillRect(W / 2 - 34, 0, 68, H);

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  /* ------------------------------------------------- left page: layout mocks */

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  // Browser frame mock
  strokeRect(ctx, 56, 60, 380, 250, 3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 92);
  ctx.lineTo(436, 92);
  ctx.stroke();
  [70, 86, 102].forEach((cx) => {
    ctx.beginPath();
    ctx.arc(cx, 76, 4, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Hero image placeholder with the classic crossed box
  ctx.lineWidth = 2.5;
  strokeRect(ctx, 76, 110, 150, 100, 11);
  ctx.beginPath();
  ctx.moveTo(76, 110);
  ctx.lineTo(226, 210);
  ctx.moveTo(226, 110);
  ctx.lineTo(76, 210);
  ctx.stroke();

  // Copy block beside it
  textLines(ctx, 246, 124, 170, 6);

  // Card row along the bottom of the mock
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    strokeRect(ctx, 76 + i * 120, 232, 100, 60, 20 + i);
  }

  // Second sketch: a mobile frame
  ctx.lineWidth = 3;
  strokeRect(ctx, 80, 350, 130, 250, 31);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(145, 372, 6, 0, Math.PI * 2);
  ctx.stroke();
  strokeRect(ctx, 96, 392, 98, 70, 37);
  textLines(ctx, 96, 486, 98, 5, 12);
  // Bottom tab bar
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(114 + i * 31, 578, 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Flow arrow between the two sketches
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(240, 420);
  ctx.bezierCurveTo(300, 400, 320, 470, 268, 500);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(268, 500);
  ctx.lineTo(282, 486);
  ctx.moveTo(268, 500);
  ctx.lineTo(284, 504);
  ctx.stroke();

  // Margin annotations
  textLines(ctx, 250, 540, 170, 4, 14);

  /* --------------------------------------- right page: notes and a flow chart */

  const rx = W / 2 + 46;

  // Heading rule
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rx, 74);
  ctx.lineTo(rx + 210, 74);
  ctx.stroke();

  textLines(ctx, rx, 104, 380, 4);

  // Boxes-and-arrows flow
  const nodes: [number, number][] = [
    [rx + 10, 180],
    [rx + 190, 180],
    [rx + 100, 300],
    [rx + 280, 300],
  ];
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  nodes.forEach(([nx, ny], i) => strokeRect(ctx, nx, ny, 120, 70, 51 + i));

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2.6;
  const link = (a: number, b: number) => {
    const [ax, ay] = nodes[a];
    const [bx, by] = nodes[b];
    ctx.beginPath();
    ctx.moveTo(ax + 60, ay + 70);
    ctx.lineTo(bx + 60, by);
    ctx.stroke();
  };
  link(0, 2);
  link(1, 2);
  link(1, 3);

  // Checklist
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const y = 420 + i * 34;
    strokeRect(ctx, rx, y, 18, 18, 71 + i);
    if (i < 2) {
      // Ticked
      ctx.beginPath();
      ctx.moveTo(rx + 4, y + 10);
      ctx.lineTo(rx + 8, y + 15);
      ctx.lineTo(rx + 15, y + 4);
      ctx.stroke();
    }
    textLines(ctx, rx + 32, y + 12, 300, 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Circled emphasis in the corner
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(rx + 300, 620, 74, 40, -0.12, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * The next spread, shown after clicking the notebook: a to-do list on the left
 * and a doodle on the right. Written big so it reads when the camera is close.
 */
function drawSecondSpread(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  for (let y = 40; y < H; y += 26) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(W - 24, y);
    ctx.stroke();
  }

  const spine = ctx.createLinearGradient(W / 2 - 34, 0, W / 2 + 34, 0);
  spine.addColorStop(0, "rgba(120,110,95,0)");
  spine.addColorStop(0.5, "rgba(120,110,95,0.30)");
  spine.addColorStop(1, "rgba(120,110,95,0)");
  ctx.fillStyle = spine;
  ctx.fillRect(W / 2 - 34, 0, 68, H);

  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const hand = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';

  /* ---------------------------------------------------- left page: to-do */
  ctx.fillStyle = INK;
  ctx.font = `700 64px ${hand}`;
  ctx.fillText("TODO", 64, 112);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, 128);
  ctx.lineTo(236, 122);
  ctx.stroke();

  const items: [string, boolean][] = [
    ["ship portfolio", true],
    ["hide easter eggs", true],
    ["teach chair to spin", true],
    ["say hi to you", false],
  ];
  ctx.font = `44px ${hand}`;
  items.forEach(([text, done], i) => {
    const y = 210 + i * 104;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    strokeRect(ctx, 64, y - 34, 38, 38, 20 + i);
    if (done) {
      ctx.strokeStyle = "#3f8f5a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(70, y - 16);
      ctx.lineTo(82, y - 2);
      ctx.lineTo(108, y - 42);
      ctx.stroke();
    }
    ctx.fillStyle = done ? INK_SOFT : INK;
    ctx.fillText(text, 124, y);
    if (done) {
      ctx.strokeStyle = INK_SOFT;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(120, y - 14);
      ctx.lineTo(124 + ctx.measureText(text).width, y - 16);
      ctx.stroke();
    }
  });

  // Arrow from the open item toward the right page.
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(400, 540);
  ctx.quadraticCurveTo(470, 600, 540, 560);
  ctx.moveTo(522, 548);
  ctx.lineTo(542, 560);
  ctx.lineTo(526, 578);
  ctx.stroke();

  /* ---------------------------------------------- right page: smiley doodle */
  const cx = 768;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, 280, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx - 45, 245, 13, 0, Math.PI * 2);
  ctx.arc(cx + 45, 245, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, 285, 72, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.font = `46px ${hand}`;
  ctx.textAlign = "center";
  ctx.fillText("thanks for", cx, 500);
  ctx.fillText("clicking around!", cx, 560);
  ctx.textAlign = "left";

  // Little heart.
  ctx.fillStyle = "#d9607a";
  ctx.beginPath();
  ctx.moveTo(cx + 150, 640);
  ctx.bezierCurveTo(cx + 150, 615, cx + 115, 612, cx + 115, 632);
  ctx.bezierCurveTo(cx + 115, 650, cx + 140, 662, cx + 150, 676);
  ctx.bezierCurveTo(cx + 160, 662, cx + 185, 650, cx + 185, 632);
  ctx.bezierCurveTo(cx + 185, 612, cx + 150, 615, cx + 150, 640);
  ctx.fill();
}

function spread(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  draw(canvas.getContext("2d")!);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** One page (left or right half) of a spread, sharing its canvas. */
function page(tex: CanvasTexture, side: 0 | 1) {
  const half = tex.clone();
  half.repeat.set(0.5, 1);
  half.offset.set(side * 0.5, 0);
  half.needsUpdate = true;
  return half;
}

/** Both spreads, split into the four pages the page-flip needs. */
export function useNotebookPages() {
  const pages = useMemo(() => {
    const a = spread(drawPages);
    const b = spread(drawSecondSpread);
    return {
      aLeft: page(a, 0),
      aRight: page(a, 1),
      bLeft: page(b, 0),
      bRight: page(b, 1),
      sources: [a, b],
    };
  }, []);

  useEffect(
    () => () => {
      for (const tex of [pages.aLeft, pages.aRight, pages.bLeft, pages.bRight, ...pages.sources]) {
        tex.dispose();
      }
    },
    [pages],
  );

  return pages;
}
