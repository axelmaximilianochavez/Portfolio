import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, type Group, type PointLight } from "three";
import { BLADE } from "./dimensions";
import { lite, useReducedMotion } from "@/scene/quality";
import { useFocusable } from "@/scene/useFocusable";

const GOLD = "#ffa91a";
const DARK = "#2b2f36";
const SILVER = "#a9b0ba";

/** Hilt sections, bottom to top: [length, radius, colour]. An original design. */
const HILT: [number, number, string][] = [
  [0.03, 0.017, DARK],
  [0.12, 0.0155, "#121417"],
  [0.05, 0.016, SILVER],
  [0.06, 0.018, SILVER],
];

/**
 * A glowing gold energy blade, standing in a floor display stand beside the
 * bookshelf. Holocron Archive project only. Generic sci-fi, not a film prop.
 * An easter egg — click it to look closer.
 */
export function EnergyBlade() {
  const light = useRef<PointLight>(null);
  const glow = useRef<Group>(null);
  const still = useReducedMotion();
  const focus = useFocusable("blade");

  // Above 1, so the core glows in the bloom pass.
  const core = useMemo(() => new Color("#ffe39a").multiplyScalar(2.6), []);
  const bladeBase = BLADE.hiltY + BLADE.hiltLength;

  // A low hum: the light and the glow shimmer a little.
  useFrame((state) => {
    if (still) return;
    const t = state.clock.elapsedTime;
    const hum = 1 + Math.sin(t * 31) * 0.03 + Math.sin(t * 7.3) * 0.025;
    if (light.current) light.current.intensity = 2.6 * hum;
    if (glow.current) glow.current.scale.set(hum, 1, hum);
  });

  let y = BLADE.hiltY;

  return (
    <group position={[BLADE.x, BLADE.floorY, BLADE.z]} {...focus}>
      {/* Stand: a round base and a cradle cup */}
      <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.09, 0.1, 0.02, 32]} />
        <meshStandardMaterial color="#15171c" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.02 + (BLADE.hiltY + 0.03 - 0.02) / 2, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.03, BLADE.hiltY + 0.03 - 0.02, 20]} />
        <meshStandardMaterial color="#15171c" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* Hilt */}
      {HILT.map(([length, radius, color], i) => {
        const centre = y + length / 2;
        y += length;
        return (
          <mesh key={i} position={[0, centre, 0]} castShadow>
            <cylinderGeometry args={[radius, radius, length, 20]} />
            <meshStandardMaterial
              color={color}
              roughness={color === SILVER ? 0.25 : 0.6}
              metalness={color === "#121417" ? 0.2 : 0.85}
            />
          </mesh>
        );
      })}
      {/* Grip ribs */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[0, BLADE.hiltY + 0.045 + i * 0.019, 0]}>
          <cylinderGeometry args={[0.0168, 0.0168, 0.004, 20]} />
          <meshStandardMaterial color="#3a3f47" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
      {/* Gold switch and a lit dot on the control section */}
      <mesh position={[0, BLADE.hiltY + 0.175, 0.017]}>
        <boxGeometry args={[0.008, 0.014, 0.006]} />
        <meshStandardMaterial color="#d9a441" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh position={[0, BLADE.hiltY + 0.195, 0.0165]}>
        <sphereGeometry args={[0.0025, 8, 6]} />
        <meshBasicMaterial color={core} toneMapped={false} />
      </mesh>
      {/* Dark ring at the emitter's mouth */}
      <mesh position={[0, bladeBase - 0.003, 0]}>
        <cylinderGeometry args={[0.0185, 0.0185, 0.006, 20]} />
        <meshStandardMaterial color={DARK} roughness={0.5} metalness={0.8} />
      </mesh>

      {/* Blade: a bright core with two soft gold layers around it */}
      <group position={[0, bladeBase + BLADE.bladeLength / 2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.009, 0.009, BLADE.bladeLength, 16]} />
          <meshBasicMaterial color={core} toneMapped={false} />
        </mesh>
        <mesh position={[0, BLADE.bladeLength / 2, 0]}>
          <sphereGeometry args={[0.009, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshBasicMaterial color={core} toneMapped={false} />
        </mesh>
        <group ref={glow}>
          {[
            [0.02, 0.6],
            [0.038, 0.22],
          ].map(([radius, opacity]) => (
            <mesh key={radius}>
              <capsuleGeometry args={[radius, BLADE.bladeLength, 6, 16]} />
              <meshBasicMaterial
                color={GOLD}
                transparent
                opacity={opacity}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
        {!lite && (
          <pointLight ref={light} color="#ffb84a" intensity={2.6} distance={2.2} decay={1.6} />
        )}
      </group>

      {/* Hit volume for stand, hilt and blade */}
      <mesh visible={false} position={[0, (bladeBase + BLADE.bladeLength) / 2, 0]}>
        <boxGeometry args={[0.2, bladeBase + BLADE.bladeLength + 0.04, 0.2]} />
      </mesh>
    </group>
  );
}
