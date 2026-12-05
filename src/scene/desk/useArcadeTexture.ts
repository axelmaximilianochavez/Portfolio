import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";
import { isReducedMotion, lite } from "@/scene/quality";
import { LH, LW } from "./arcade";
import { drawArcade } from "./arcadeView";
import { MENU_DELAY, gamingLaunchTime, getArcade, getCartridge, getGamingVersion, isArcadeOn } from "./gaming";

/**
 * The monitor's picture while the arcade is on: a small canvas of its own
 * (3× the pixel grid, 2× on phones), so a game can redraw 60 times a second
 * without pushing the big 2400 × 1000 screen canvas to the GPU each time.
 */

const SCALE = lite ? 2 : 3;
const MENU_FPS = lite ? 15 : 30;
const GAME_FPS = lite ? 30 : 60;

export function useArcadeTexture(): CanvasTexture {
  const { texture, ctx } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = LW * SCALE;
    canvas.height = LH * SCALE;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return { texture: tex, ctx: canvas.getContext("2d")! };
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  const sinceDraw = useRef(Infinity);
  const version = useRef(-1);

  useFrame((_state, delta) => {
    if (!isArcadeOn()) return;
    const game = getCartridge();
    const playing = game !== null;
    const { loading } = getArcade();
    const moving = playing || loading === "busy" || loading === "done";
    const changed = getGamingVersion() !== version.current;
    const still = isReducedMotion();
    // With reduced motion the menu only redraws when something changes.
    // A game and the loading bar always keep moving.
    if (still && !moving && !changed) return;

    sinceDraw.current += delta;
    // A little slack, so 60 fps is not cut to 30 by timing noise.
    if (sinceDraw.current < 1 / (playing ? GAME_FPS : MENU_FPS) - 0.004 && !changed) return;
    sinceDraw.current = 0;
    version.current = getGamingVersion();

    game?.update();
    const t = still ? 10 : gamingLaunchTime() - MENU_DELAY;
    drawArcade(ctx, t, LW * SCALE, LH * SCALE, still);
    texture.needsUpdate = true;
  });

  return texture;
}
