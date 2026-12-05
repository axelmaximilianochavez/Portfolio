import type { Rect } from "./arcade";
import { drawText } from "./pixelFont";

/**
 * Small drawing helpers for the arcade's pixel screen, shared by the menu and
 * the games: hard-step gradients, blue window boxes, gold title letters.
 */

export type RGB = readonly [number, number, number];

export const GOLD = ["#fff8d0", "#ffe878", "#ffd030", "#f8b018", "#e88808", "#c86000", "#ffc838"];
export const YELLOW = "#ffd400";
export const WHITE = "#ffffff";
/** Text shadow and outline. */
export const INK = "#000030";

export const BLUE_TOP: RGB = [48, 80, 248];
export const BLUE_BOTTOM: RGB = [12, 20, 112];

export const mix = (a: RGB, b: RGB, k: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;

/** A gradient in hard steps of `step` rows, like old hardware. */
export function bands(ctx: CanvasRenderingContext2D, r: Rect, top: RGB, bottom: RGB, step = 2): void {
  for (let i = 0; i < r.h; i += step) {
    ctx.fillStyle = mix(top, bottom, r.h <= step ? 0 : i / (r.h - step));
    ctx.fillRect(r.x, r.y + i, r.w, Math.min(step, r.h - i));
  }
}

/** A window box: drop shadow, dark edge, white frame, blue inside. */
export function windowBox(ctx: CanvasRenderingContext2D, r: Rect, top = BLUE_TOP, bottom = BLUE_BOTTOM): void {
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(r.x + 2, r.y + 2, r.w, r.h);
  ctx.fillStyle = INK;
  ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
  ctx.fillStyle = "#e8ecff";
  ctx.fillRect(r.x, r.y, r.w, r.h);
  bands(ctx, { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, top, bottom);
}

/** A small twinkle: a dot that grows into a plus. */
export function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y, 1, 1);
  ctx.fillStyle = "#fff8d0";
  for (let i = 1; i <= size; i++) {
    ctx.fillRect(x - i, y, 1, 1);
    ctx.fillRect(x + i, y, 1, 1);
    ctx.fillRect(x, y - i, 1, 1);
    ctx.fillRect(x, y + i, 1, 1);
  }
}

/** Gold letters with a dark edge and a drop behind, for titles. */
export function goldText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: "left" | "center" = "left",
  scale = 2,
): void {
  drawText(ctx, text, x + 2, y + 2, scale, INK, { align, outline: INK });
  drawText(ctx, text, x, y, scale, GOLD, { align, outline: "#2a1000" });
}

/** A gold bar across the screen with a shine running along it. */
export function copperBar(ctx: CanvasRenderingContext2D, y: number, width: number, t: number): void {
  ["#7a3800", "#ffe070", "#c86000"].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, y + i, width, 1);
  });
  const x = Math.floor(((t * 120) % (width + 60)) - 30);
  ctx.fillStyle = "#fff8d0";
  ctx.fillRect(x - 4, y + 1, 18, 1);
  ctx.fillStyle = WHITE;
  ctx.fillRect(x, y + 1, 10, 1);
}

/** Splits text into lines of at most `max` characters, at spaces. */
export function wrapText(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + 1 + word.length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}
