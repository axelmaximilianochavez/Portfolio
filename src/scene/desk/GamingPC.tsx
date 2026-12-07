import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type Group, type Mesh, type MeshBasicMaterial, type PointLight } from "three";
import { findEgg } from "@/store/eggs";
import { isReducedMotion, lite } from "@/scene/quality";
import { DESK, PC } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { isGaming } from "./gaming";
import { darkBoost } from "./lights";

const CASE = "#12141a";
const GLASS = "#1b2028";

/** Base hues for the three intake fans, spread around the wheel. */
const FAN_HUES = [0.52, 0.78, 0.62];

/**
 * RGB modes, switched by clicking the case.
 * calm: slow drift. party: fast rainbow wave. sync: all fans one colour, breathing.
 */
const MODES = ["calm", "party", "sync"] as const;
/** Blade spin speed per mode, radians per second. */
const FAN_SPEED = { calm: 3, party: 24, sync: 8 };

/**
 * Gaming tower under the desk, with a glass side panel and RGB intake fans.
 *
 * The RGB is doing real work, not just decoration. Everything else in the
 * footwell was invisible — the desktop blocks the screen bar's beam and the dim
 * room light leaves any albedo near-black, which is why the subwoofer had to move
 * out from under here. A case that emits its own light solves that for itself
 * and throws some colour onto the floor and the desk's underside as a bonus.
 *
 * Fan rings are MeshBasicMaterial with >1 colours so they clear PostFX's bloom
 * threshold, same approach as the monitor and the light bar.
 */
export function GamingPC() {
  const fans = useRef<(Mesh | null)[]>([]);
  const blades = useRef<(Group | null)[]>([]);
  const glow = useRef<PointLight>(null);
  const scratch = useRef(new Color());
  const mode = useRef(0);

  useEffect(() => resetHover, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const name = isGaming() ? "party" : MODES[mode.current];
    const boost = darkBoost(0.9);

    const hueAt = (i: number) =>
      name === "party"
        ? (i * 0.18 + t * 0.45) % 1
        : name === "sync"
          ? 0.92
          : (FAN_HUES[i] + t * 0.035) % 1;
    // Sync mode breathes: brightness rises and falls together.
    const bright = (name === "sync" ? 1.4 + Math.sin(t * 2.4) * 1.1 : name === "party" ? 2.8 : 2.3) * boost;

    fans.current.forEach((fan, i) => {
      if (!fan) return;
      scratch.current.setHSL(hueAt(i), 0.85, 0.5).multiplyScalar(bright);
      (fan.material as MeshBasicMaterial).color.copy(scratch.current);
    });

    if (!isReducedMotion()) {
      for (const blade of blades.current) {
        if (blade) blade.rotation.z += FAN_SPEED[name] * delta;
      }
    }

    // The spill light follows the fans.
    if (glow.current) {
      glow.current.color.setHSL((hueAt(0) + 0.05) % 1, 0.5, 0.55);
      glow.current.intensity = (0.95 + Math.sin(t * 1.7) * 0.08) * (name === "party" ? 1.5 : 1) * boost;
    }
  });

  const floorY = -DESK.height;
  /** Fan positions up the front face. */
  const fanYs = [0.1, 0.22, 0.34];

  return (
    // Click the case to switch the RGB mode.
    <group
      position={[PC.x, floorY, PC.z]}
      onClick={(event) => {
        event.stopPropagation();
        mode.current = (mode.current + 1) % MODES.length;
        findEgg("rgb");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {/* Chassis */}
      <mesh position={[0, PC.height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[PC.width, PC.height, PC.depth]} />
        <meshStandardMaterial color={CASE} roughness={0.45} metalness={0.35} />
      </mesh>

      {/* Tempered-glass side panel, facing the camera side.
          Simple transparency rather than real transmission — a physical glass
          material here would cost a screen-space pass for a prop that occupies a
          few hundred pixels. */}
      <mesh position={[PC.width / 2 + 0.002, PC.height / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[PC.depth * 0.9, PC.height * 0.88]} />
        <meshStandardMaterial
          color={GLASS}
          roughness={0.12}
          metalness={0.2}
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Intake fans on the front face (+z), seen through the glass edge */}
      {fanYs.map((y, i) => (
        <group key={y} position={[0, y, PC.depth / 2 + 0.003]}>
          {/* Ring */}
          <mesh
            ref={(node) => {
              fans.current[i] = node;
            }}
          >
            <torusGeometry args={[0.036, 0.006, 10, 28]} />
            <meshBasicMaterial />
          </mesh>
          {/* Hub and blades, dark so the ring reads as the light source */}
          <mesh>
            <cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
            <meshStandardMaterial color="#0c0e12" roughness={0.7} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.033, 0.033, 0.004, 20]} />
            <meshStandardMaterial color="#15181e" roughness={0.75} />
          </mesh>
          {/* Blades, a little lighter than the disc so the spin shows. */}
          <group
            position={[0, 0, 0.003]}
            ref={(node) => {
              blades.current[i] = node;
            }}
          >
            {[0, 1, 2, 3, 4].map((b) => (
              <mesh key={b} rotation={[0, 0, (b / 5) * Math.PI * 2]} position={[0, 0, 0]}>
                <boxGeometry args={[0.009, 0.06, 0.002]} />
                <meshStandardMaterial color="#2a2f38" roughness={0.6} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* GPU: a slab across the interior with its own lit edge */}
      <mesh position={[0, PC.height * 0.55, -0.02]} castShadow>
        <boxGeometry args={[PC.width * 0.82, 0.045, PC.depth * 0.62]} />
        <meshStandardMaterial color="#181b21" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[PC.width / 2 - 0.008, PC.height * 0.55 + 0.024, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.006, PC.depth * 0.5]} />
        <meshBasicMaterial color={[2.0, 2.4, 3.0]} />
      </mesh>

      {/* Front power LED */}
      <mesh position={[0, PC.height - 0.03, PC.depth / 2 + 0.003]}>
        <circleGeometry args={[0.005, 12]} />
        <meshBasicMaterial color={[2.6, 2.6, 2.8]} />
      </mesh>

      {/* Feet */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (PC.width / 2 - 0.03), 0.006, 0]} castShadow>
          <boxGeometry args={[0.03, 0.012, PC.depth * 0.8]} />
          <meshStandardMaterial color="#0b0d10" roughness={0.8} />
        </mesh>
      ))}

      {/* Colour spill onto the floor and the desk's underside. Skipped on
          phones: every light adds work to every pixel. */}
      {!lite && (
        <pointLight
          ref={glow}
          position={[PC.width * 0.7, PC.height * 0.5, PC.depth * 0.55]}
          distance={1.5}
          decay={1.7}
        />
      )}
    </group>
  );
}
