import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * A phone screen showing one app: its icon, big, with the name under it.
 *
 * The icon is a real image file from `public/`, composited into the canvas rather
 * than drawn by hand. The earlier version had an abstract placeholder mark, for the
 * good reason that inventing a logo and presenting it as a company's own would be
 * fabricating a brand asset — but given the actual file, using it is both more
 * honest and more accurate than any approximation I'd draw.
 *
 * The placeholder is still here and still drawn FIRST, so a missing or failed image
 * degrades to a recognisable-but-clearly-generic tile instead of an empty black
 * square.
 */

const W = 360;
const H = 740;

/** Icon tile geometry, shared by the base paint and the image composite. */
const TILE = { size: 168, x: (W - 168) / 2, y: 250 };

function roundRectPath(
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
}

/** Fallback mark: a fan of arcs. Only visible if the icon file fails to load. */
function drawFallbackMark(ctx: CanvasRenderingContext2D, accent: string) {
  const size = TILE.size * 0.62;
  const origin = {
    x: TILE.x + TILE.size / 2 - size * 0.28,
    y: TILE.y + TILE.size / 2 + size * 0.3,
  };

  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = 1 - i * 0.16;
    ctx.lineWidth = size * 0.075;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, size * (0.2 + i * 0.16), -Math.PI / 2, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function useAppIconTexture(
  name: string,
  accent: string,
  iconUrl?: string,
  glow = "#f2724b",
): CanvasTexture {
  const screen = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#101319");
    bg.addColorStop(1, "#080a0e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Status bar.
    ctx.fillStyle = "#6f7788";
    ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("9:41", 26, 34);
    ctx.textAlign = "right";
    ctx.fillText("▮▮▮", W - 26, 34);
    ctx.textAlign = "left";

    /*
     * Glow behind the tile, in the ICON's warm palette rather than this route's
     * cyan accent. Everywhere else in the scene the accent is the right choice, but
     * a cyan halo around a pink-to-orange mark just looks like a rendering mistake.
     */
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 44;
    ctx.fillStyle = "#0b0d11";
    roundRectPath(ctx, TILE.x, TILE.y, TILE.size, TILE.size, 40);
    ctx.fill();
    ctx.restore();

    drawFallbackMark(ctx, accent);

    // App name, under the tile where a home screen puts it.
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2f2f5";
    ctx.font = "600 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(name, W / 2, TILE.y + TILE.size + 46);

    // Page dots, so this reads as a home screen rather than a splash.
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = i === 0 ? 0.85 : 0.3;
      ctx.fillStyle = "#f2f2f5";
      ctx.beginPath();
      ctx.arc(W / 2 + (i - 1) * 22, H - 74, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { texture, ctx };
  }, [name, accent, glow]);

  /**
   * Composite the real icon once it has loaded.
   *
   * In an effect rather than inside the memo, so the `alive` flag can cancel a
   * late-arriving image: this phone unmounts on any route change, and painting into
   * a disposed texture's canvas on the way out is the kind of thing that works
   * until it doesn't.
   */
  useEffect(() => {
    if (!iconUrl) return;

    let alive = true;
    const image = new Image();

    image.onload = () => {
      if (!alive) return;
      const { ctx, texture } = screen;

      // Contain-fit inside the tile: the source is 100×122, so stretching it to a
      // square would visibly squash the mark.
      const scale = Math.min(TILE.size / image.width, TILE.size / image.height);
      const w = image.width * scale;
      const h = image.height * scale;

      ctx.save();
      // Clipped to the tile so the artwork can't spill past the rounded corners.
      roundRectPath(ctx, TILE.x, TILE.y, TILE.size, TILE.size, 40);
      ctx.clip();
      ctx.fillStyle = "#0b0d11";
      ctx.fillRect(TILE.x, TILE.y, TILE.size, TILE.size);
      ctx.drawImage(
        image,
        TILE.x + (TILE.size - w) / 2,
        TILE.y + (TILE.size - h) / 2,
        w,
        h,
      );
      ctx.restore();

      texture.needsUpdate = true;
    };

    image.src = iconUrl;

    return () => {
      alive = false;
    };
  }, [screen, iconUrl]);

  useEffect(() => () => screen.texture.dispose(), [screen]);

  return screen.texture;
}
