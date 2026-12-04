import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * Spine artwork for the titled books, one small canvas each.
 *
 * Deliberately NOT one atlas texture cloned per book: Texture.clone() gets a
 * fresh uuid, so three uploads the full atlas once per clone. Seven clones of an
 * 896×640 atlas is ~16MB on the GPU, whereas seven 100×700 canvases is ~2MB
 * total. Small textures beat a shared atlas here.
 */

const CELL_W = 100;
const CELL_H = 700;

export type BookSpine = {
  title: string;
  /** Spine background. */
  color: string;
  /** Title colour. */
  ink: string;
  /** Spine thickness in metres — thicker books get more presence. */
  thickness: number;
};

export const BOOKS: BookSpine[] = [
  { title: "JAVASCRIPT", color: "#d8ad24", ink: "#221c05", thickness: 0.042 },
  { title: "TYPESCRIPT", color: "#2f6fb4", ink: "#eef4fb", thickness: 0.034 },
  { title: "REACT", color: "#1d2027", ink: "#61dafb", thickness: 0.028 },
  { title: "CLEAN CODE", color: "#7d2320", ink: "#f2e6e2", thickness: 0.031 },
  { title: "AGILE", color: "#2c6b4f", ink: "#eaf5ee", thickness: 0.027 },
  { title: "AWS", color: "#222c3a", ink: "#ff9c33", thickness: 0.036 },
  { title: "GCP", color: "#e6e9ec", ink: "#2a5fb0", thickness: 0.03 },
];

function drawSpine(ctx: CanvasRenderingContext2D, book: BookSpine) {
  ctx.fillStyle = book.color;
  ctx.fillRect(0, 0, CELL_W, CELL_H);

  // Publisher bands top and bottom — the thing that makes a spine read as a
  // book rather than a coloured stick.
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(0, 24, CELL_W, 8);
  ctx.fillRect(0, CELL_H - 96, CELL_W, 8);

  // Slight edge shading so the spine looks curved
  const shade = ctx.createLinearGradient(0, 0, CELL_W, 0);
  shade.addColorStop(0, "rgba(0,0,0,0.35)");
  shade.addColorStop(0.35, "rgba(0,0,0,0)");
  shade.addColorStop(0.75, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.4)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, CELL_W, CELL_H);

  // Title, running bottom-to-top the way most spines are set
  ctx.save();
  ctx.translate(CELL_W / 2, CELL_H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = book.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Shrink the longest titles so they never overrun the spine
  const size = book.title.length > 8 ? 48 : 58;
  ctx.font = `700 ${size}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText(book.title, 0, 2);
  ctx.restore();

  // Small publisher mark near the foot
  ctx.fillStyle = book.ink;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(CELL_W / 2 - 14, CELL_H - 70, 28, 20);
  ctx.globalAlpha = 1;
}

export function useBookSpines() {
  const textures = useMemo(
    () =>
      BOOKS.map((book) => {
        const canvas = document.createElement("canvas");
        canvas.width = CELL_W;
        canvas.height = CELL_H;
        drawSpine(canvas.getContext("2d")!, book);

        const tex = new CanvasTexture(canvas);
        tex.colorSpace = SRGBColorSpace;
        return tex;
      }),
    [],
  );

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  return textures;
}
