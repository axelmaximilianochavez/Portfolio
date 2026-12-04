import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * The phone's screen: a stylised payment app, drawn once to a canvas.
 *
 * Static like the sketchbook, not animated like the monitor — a payment screen
 * waiting to be scanned doesn't move, and this is one more canvas that would
 * otherwise cost a redraw every frame for no visible gain.
 *
 * Deliberately NOT a reproduction of the real app: the layout is the generic
 * grammar of a QR payment screen (header, code, balance, action) using this
 * route's own accent colour rather than brand assets. At the size this appears —
 * roughly 60px tall on screen — what survives is the silhouette of a payment UI,
 * so that is what's drawn.
 */

const W = 360;
const H = 740;

const BG = "#0d0f14";
const CARD = "#161a21";
const TEXT = "#f2f2f5";
const MUTED = "#7c8494";

/** Deterministic, so the code pattern is stable across reloads. */
function rand(seed: number) {
  return Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

/**
 * A QR-shaped block. Not a real encoding — it's 30 modules of deterministic
 * noise with the three finder squares that make the shape read as a QR code at a
 * glance. Encoding a genuine payload would be invisible at this size and would
 * put a scannable link into a portfolio, which is not something to do by
 * accident.
 */
function drawCode(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const modules = 30;
  const cell = size / modules;

  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x - 10, y - 10, size + 20, size + 20, 10);

  ctx.fillStyle = "#0d0f14";
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      const inFinder =
        (row < 8 && col < 8) || (row < 8 && col > modules - 9) || (row > modules - 9 && col < 8);
      if (inFinder) continue;
      if (rand(row * 31 + col * 17) > 0.52) {
        ctx.fillRect(x + col * cell, y + row * cell, cell * 0.92, cell * 0.92);
      }
    }
  }

  // Finder squares: concentric rings in the three corners.
  const finder = (fx: number, fy: number) => {
    ctx.fillStyle = "#0d0f14";
    ctx.fillRect(fx, fy, cell * 7, cell * 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(fx + cell, fy + cell, cell * 5, cell * 5);
    ctx.fillStyle = "#0d0f14";
    ctx.fillRect(fx + cell * 2, fy + cell * 2, cell * 3, cell * 3);
  };
  finder(x, y);
  finder(x + cell * (modules - 7), y);
  finder(x, y + cell * (modules - 7));
}

export function usePhoneTexture(accent: string): CanvasTexture {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    // Status bar.
    ctx.fillStyle = MUTED;
    ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("9:41", 26, 34);
    ctx.textAlign = "right";
    ctx.fillText("▮▮▮", W - 26, 34);
    ctx.textAlign = "left";

    // Header band in the route's accent.
    ctx.fillStyle = accent;
    roundRect(ctx, 0, 60, W, 120, 0);
    ctx.fillStyle = "#10131a";
    ctx.font = "700 34px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("Rakuten Pay", 26, 122);

    // The code, which is the thing that makes the screen legible as "payment".
    drawCode(ctx, 45, 235, 270);

    ctx.fillStyle = MUTED;
    ctx.font = "500 21px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Show this code to pay", W / 2, 570);

    // Balance card.
    ctx.fillStyle = CARD;
    roundRect(ctx, 26, 600, W - 52, 76, 14);
    ctx.textAlign = "left";
    ctx.fillStyle = MUTED;
    ctx.font = "600 17px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BALANCE", 46, 626);
    ctx.fillStyle = TEXT;
    ctx.font = "700 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("¥ 12,480", 46, 656);

    // Action button.
    ctx.fillStyle = accent;
    roundRect(ctx, 26, 692, W - 52, 30, 15);

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [accent]);

  useEffect(() => () => texture.dispose(), [texture]);

  return texture;
}
