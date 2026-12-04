import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { takeShadowsDirty } from "./shadowUpdates";

/**
 * Redraws the shadow map a few times a second instead of every frame.
 *
 * The scene is mostly still, and the shadow pass draws every caster again,
 * so doing it each frame costs a lot for nothing. Small moving parts (typing
 * hands) still update, just at this lower rate. When the whole diorama moves,
 * markShadowsDirty() asks for a redraw on the next frame.
 */
const HZ = 12;

export function ShadowThrottle() {
  const gl = useThree((state) => state.gl);
  const since = useRef(0);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  useFrame((_state, delta) => {
    since.current += delta;
    if (!takeShadowsDirty() && since.current < 1 / HZ) return;
    gl.shadowMap.needsUpdate = true;
    since.current = 0;
  });

  return null;
}
