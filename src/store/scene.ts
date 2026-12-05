import { create } from "zustand";

/**
 * Whether the 3D scene is on screen yet: its first frame, or the still poster
 * if it failed. The loading skeleton hides when this turns true. Not saved.
 */
export const useSceneStatus = create(() => ({ shown: false }));

export function markSceneShown(): void {
  useSceneStatus.setState({ shown: true });
}
