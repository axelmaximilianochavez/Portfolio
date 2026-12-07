import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * Draws once on a canvas and returns it as a colour texture. Freed on unmount.
 * Pass a `draw` function defined outside the component, so it is built once.
 */
export function useCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
): CanvasTexture {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d")!, width, height);

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [width, height, draw]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
