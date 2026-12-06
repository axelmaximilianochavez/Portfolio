import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LEVELS } from "@/scene/desk/snowboard/info";
import { savedAs, savedField } from "./storage";

type ArcadeState = {
  /** Snowboarding: the level to start from, the furthest one reached. */
  snowboardLevel: number;
};

/** Arcade progress, kept between visits. */
export const useArcade = create<ArcadeState>()(
  persist(
    () => ({ snowboardLevel: 1 }),
    savedAs<ArcadeState>("arcade", (saved) => {
      const level = savedField(saved, "snowboardLevel");
      const valid = typeof level === "number" && Number.isInteger(level) && level >= 1 && level <= LEVELS;
      return valid ? { snowboardLevel: level } : null;
    }),
  ),
);

export function saveSnowboardLevel(level: number): void {
  useArcade.setState({ snowboardLevel: level });
}
