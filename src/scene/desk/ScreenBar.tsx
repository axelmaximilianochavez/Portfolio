import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MathUtils, type MeshBasicMaterial, type SpotLight } from "three";
import { findEgg } from "@/store/eggs";
import { isReducedMotion } from "@/scene/quality";
import { BAR, SCREEN } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { lights, toggleLights } from "./lights";

const BEAM = 5.2;

/**
 * Monitor light bar, clamped to the top edge of the panel.
 *
 * The defining behaviour of these things is asymmetric output: the LED strip
 * faces down and forward so the beam lands on the desk and keyboard, and no
 * light goes back toward the viewer. That's modelled two ways here — the
 * emissive strip is on the bar's underside only, and the spotlight aims at the
 * scene origin, which in this coordinate system is the centre of the desk
 * surface. So it lights the desk, not the room.
 */
export function ScreenBar() {
  const panelTop = SCREEN.centreY + SCREEN.height / 2 + SCREEN.bezel;
  const y = panelTop + BAR.yGap + BAR.diameter / 2;
  const z = SCREEN.z + BAR.zOffset;

  // Above 1 so the strip clears PostFX's bloom threshold — same trick as the
  // screen. A plain #fff0d4 caps at 1.0 and produces no glow at all.
  const led = useMemo(() => new Color(2.6, 2.45, 2.1), []);
  const ledOff = useMemo(() => new Color("#2a2c31"), []);
  const strip = useRef<MeshBasicMaterial>(null);
  const beam = useRef<SpotLight>(null);

  useEffect(() => resetHover, []);

  // This component owns lights.level: the room lights ease toward on or off.
  useFrame((_state, delta) => {
    const target = lights.on ? 1 : 0;
    lights.level = isReducedMotion()
      ? target
      : MathUtils.damp(lights.level, target, 4, delta);
    if (Math.abs(lights.level - target) < 0.001) lights.level = target;

    if (beam.current) beam.current.intensity = BEAM * lights.level;
    strip.current?.color.copy(ledOff).lerp(led, lights.level);
  });

  return (
    // Click the light bar to switch the room lights.
    <group
      onClick={(event) => {
        event.stopPropagation();
        toggleLights();
        findEgg("lights");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {/* Housing — a horizontal cylinder lying along x */}
      <mesh position={[0, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[BAR.diameter / 2, BAR.diameter / 2, BAR.length, 20]} />
        <meshStandardMaterial color="#1c1f25" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* LED strip on the underside, angled down-forward like the real diffuser. */}
      <mesh position={[0, y - BAR.diameter / 2 + 0.002, z + 0.004]} rotation={[0.5, 0, 0]}>
        <planeGeometry args={[BAR.length * 0.88, 0.009]} />
        <meshBasicMaterial ref={strip} color={led} />
      </mesh>

      {/* Bigger invisible hit area: the bar is only 2.6cm thick. It grows
          upward only, so it never covers the screen below. */}
      <mesh position={[0, y + 0.028, z - 0.02]} visible={false}>
        <boxGeometry args={[BAR.length + 0.08, 0.085, 0.11]} />
      </mesh>

      {/* Clamp: an arm reaching back over the panel's top edge, then down behind. */}
      <mesh position={[0, y - 0.004, SCREEN.z + 0.018]} castShadow>
        <boxGeometry args={[0.07, 0.014, BAR.zOffset]} />
        <meshStandardMaterial color="#1c1f25" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, panelTop - 0.028, SCREEN.z - 0.016]} castShadow>
        <boxGeometry args={[0.07, 0.07, 0.012]} />
        <meshStandardMaterial color="#1c1f25" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* The beam. No explicit target: three aims spotlights at the world origin
          by default, which here is the middle of the desktop — exactly where a
          screen bar points. */}
      <spotLight
        ref={beam}
        position={[0, y - 0.01, z]}
        angle={1.0}
        penumbra={0.9}
        intensity={BEAM}
        distance={3}
        decay={1.5}
        color="#ffe9c8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
      />
    </group>
  );
}
