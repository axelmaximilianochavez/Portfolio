import type { Cartridge } from "@/scene/desk/arcade";
import { releaseSnowKeys, snowKey, snowPointer, startSnow, stopSnow, updateSnow } from "./game";
import { drawSnow } from "./view";

/**
 * The snowboarding game, as the arcade loads it. This file is the start of
 * the game's own bundle (see `load` in arcade.ts).
 */
export const snowboard: Cartridge = {
  start: startSnow,
  stop: stopSnow,
  update: updateSnow,
  draw: drawSnow,
  key: snowKey,
  pointer: snowPointer,
  releaseKeys: releaseSnowKeys,
};
