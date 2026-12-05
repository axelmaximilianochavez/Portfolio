import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as z from "zod/mini";
import { LEVELS } from "../scene/desk/snowboard/info";
import { savedAs } from "./storage";

type ArcadeState = {
  /** Snowboarding: the level to start from, the furthest one reached. */
  snowboardLevel: number;
};

const Saved = z.object({
  snowboardLevel: z.int().check(z.minimum(1), z.maximum(LEVELS)),
});

/** Arcade progress, kept between visits. */
export const useArcade = create<ArcadeState>()(
  persist(() => ({ snowboardLevel: 1 }), savedAs<ArcadeState>("arcade", Saved)),
);

export function saveSnowboardLevel(level: number): void {
  useArcade.setState({ snowboardLevel: level });
}
