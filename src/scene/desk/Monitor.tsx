import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type MeshBasicMaterial } from "three";
import { findEgg } from "@/store/eggs";
import { clearFocus, focusPoi } from "@/scene/cameraFocus";
import { SCREEN } from "./dimensions";
import { hoverGamingScreen, isArcadeOn, isGaming, pointerGamingScreen, pressGamingScreen } from "./gaming";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { closeTerminal, getTerminal, openTerminal } from "./terminal";
import { useArcadeTexture } from "./useArcadeTexture";
import { useScreenTexture, type ScreenVariant } from "./useScreenTexture";

type MonitorProps = {
  /** Route accent, threaded into the dashboard on the right half. */
  accent: string;
  /**
   * Emissive multiplier. Must stay above 1 so the bright parts of the screen
   * exceed PostFX's bloom threshold and actually glow.
   */
  glow?: number;
  /** What the screen shows. "game" is the ChillRoom project. */
  variant?: ScreenVariant;
};

export function Monitor({ accent, glow = 2.15, variant = "web" }: MonitorProps) {
  const screen = useScreenTexture(accent, variant);
  const arcade = useArcadeTexture();
  const glass = useRef<MeshBasicMaterial>(null);

  // The arcade has its own small texture; swap it in while it is on.
  useFrame(() => {
    const material = glass.current;
    const map = isArcadeOn() ? arcade : screen;
    if (material && material.map !== map) material.map = map;
  });

  const panelW = SCREEN.width + SCREEN.bezel * 2;
  const panelH = SCREEN.height + SCREEN.bezel * 2;

  // A Color is allowed to exceed 1, and MeshBasicMaterial outputs
  // `color * map` — so this is what pushes the bright parts of the screen over
  // PostFX's bloom threshold. See the material note below.
  const tint = useMemo(() => new Color(glow, glow, glow), [glow]);

  useEffect(() => resetHover, []);

  return (
    <group position={[0, SCREEN.centreY, SCREEN.z]}>
      {/* Bezel */}
      <mesh castShadow>
        <boxGeometry args={[panelW, panelH, 0.028]} />
        <meshStandardMaterial color="#15161a" roughness={0.55} metalness={0.3} />
      </mesh>

      {/* The glass.
       *
       * MeshBasicMaterial, not Standard: a lit material puts a specular
       * hotspot right in the middle of the panel, because the spill light that
       * this screen is supposed to be *emitting* sits 0.35m in front of it and
       * reflects straight back. three has no per-object light exclusion in the
       * forward path (light layers are tested against the camera, not the
       * mesh), so the fix is a material that ignores lights altogether.
       *
       * Basic materials cap at the map's own values, hence the >1 tint above
       * to get HDR values for bloom. */}
      {/* Click the screen to open the terminal; click again to leave. */}
      <mesh
        position={[0, 0, 0.0155]}
        onClick={(event) => {
          event.stopPropagation();
          // In gaming mode the screen is the game: start, menu buttons, games.
          if (isGaming()) {
            pressGamingScreen(event.uv?.x, event.uv?.y);
            return;
          }
          if (getTerminal().open) {
            closeTerminal();
            clearFocus();
            return;
          }
          focusPoi("terminal");
          openTerminal();
          findEgg("terminal");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          enterHover();
        }}
        onPointerMove={(event) => {
          if (isGaming() && event.uv) hoverGamingScreen(event.uv.x, event.uv.y);
        }}
        onPointerDown={(event) => {
          if (isGaming() && event.uv) pointerGamingScreen(event.uv.x, event.uv.y, true);
        }}
        onPointerUp={(event) => {
          if (isGaming() && event.uv) pointerGamingScreen(event.uv.x, event.uv.y, false);
        }}
        onPointerOut={() => leaveHover()}
      >
        <planeGeometry args={[SCREEN.width, SCREEN.height]} />
        <meshBasicMaterial ref={glass} map={screen} color={tint} />
      </mesh>

    </group>
  );
}
