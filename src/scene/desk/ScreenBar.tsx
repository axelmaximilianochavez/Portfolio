import { useMemo } from "react";
import { Color } from "three";
import { BAR, SCREEN } from "./dimensions";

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

  return (
    <group>
      {/* Housing — a horizontal cylinder lying along x */}
      <mesh position={[0, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[BAR.diameter / 2, BAR.diameter / 2, BAR.length, 20]} />
        <meshStandardMaterial color="#1c1f25" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* LED strip on the underside, angled down-forward like the real diffuser. */}
      <mesh position={[0, y - BAR.diameter / 2 + 0.002, z + 0.004]} rotation={[0.5, 0, 0]}>
        <planeGeometry args={[BAR.length * 0.88, 0.009]} />
        <meshBasicMaterial color={led} />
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
        position={[0, y - 0.01, z]}
        angle={1.0}
        penumbra={0.9}
        intensity={5.2}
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
