import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  type Group,
  type Mesh,
} from "three";
import { HOLO } from "./dimensions";
import { lite, useReducedMotion } from "@/scene/quality";
import { useFocusable } from "@/scene/useFocusable";

/** Deep blue for the see-through parts, so they tint instead of turning white. */
const SHELL = "#1f6fe0";

/** Tilt that stands a cube on one corner. */
const CORNER_TILT = Math.atan(1 / Math.SQRT2);

/**
 * A small projector with a glowing cube floating above it. Holocron Archive
 * project only. Generic sci-fi: a data cube, no film props or logos.
 * An easter egg — click it to look closer.
 */
export function Hologram({ accent }: { accent: string }) {
  const spin = useRef<Group>(null);
  const core = useRef<Mesh>(null);
  const still = useReducedMotion();
  const focus = useFocusable("holocube");

  // Above 1, so the bright parts glow in the bloom pass.
  const bright = useMemo(() => new Color(accent).multiplyScalar(2.2), [accent]);

  const edges = useMemo(() => {
    const box = new BoxGeometry(HOLO.cube, HOLO.cube, HOLO.cube);
    const lines = new EdgesGeometry(box);
    box.dispose();
    return lines;
  }, []);
  useEffect(() => () => edges.dispose(), [edges]);

  useFrame((state, delta) => {
    if (still || !spin.current) return;
    const t = state.clock.elapsedTime;
    spin.current.rotation.y += delta * 0.5;
    spin.current.position.y = HOLO.floatY + Math.sin(t * 1.4) * 0.006;
    if (core.current) {
      core.current.rotation.y -= delta * 1.3;
      core.current.rotation.x += delta * 0.7;
    }
  });

  const beamHeight = HOLO.floatY - HOLO.cube * 0.85 - HOLO.baseHeight;

  return (
    <group position={[HOLO.x, 0, HOLO.z]} {...focus}>
      {/* Projector base: dark puck with a lit ring on top. */}
      <mesh position={[0, HOLO.baseHeight / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[HOLO.baseRadius * 0.85, HOLO.baseRadius, HOLO.baseHeight, 32]} />
        <meshStandardMaterial color="#15181f" roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh position={[0, HOLO.baseHeight + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[HOLO.baseRadius * 0.45, HOLO.baseRadius * 0.62, 32]} />
        <meshBasicMaterial color={bright} toneMapped={false} />
      </mesh>
      <mesh position={[0, HOLO.baseHeight + 0.0006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[HOLO.baseRadius * 0.18, 20]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>

      {/* Light beam from the lens up to the cube. */}
      <mesh position={[0, HOLO.baseHeight + beamHeight / 2, 0]}>
        <cylinderGeometry args={[HOLO.cube * 0.55, HOLO.baseRadius * 0.18, beamHeight, 24, 1, true]} />
        <meshBasicMaterial
          color={SHELL}
          transparent
          opacity={0.1}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* The cube, standing on one corner and turning slowly. */}
      <group ref={spin} position={[0, HOLO.floatY, 0]}>
        <group rotation={[CORNER_TILT, 0, Math.PI / 4]}>
          <mesh>
            <boxGeometry args={[HOLO.cube, HOLO.cube, HOLO.cube]} />
            <meshBasicMaterial
              color={SHELL}
              transparent
              opacity={0.28}
              depthWrite={false}
              side={DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <lineSegments geometry={edges}>
            <lineBasicMaterial color={bright} toneMapped={false} />
          </lineSegments>
        </group>

        {/* Bright core. */}
        <mesh ref={core}>
          <octahedronGeometry args={[HOLO.cube * 0.2, 0]} />
          <meshBasicMaterial color={bright} toneMapped={false} />
        </mesh>

        {!lite && <pointLight color={accent} intensity={0.5} distance={0.7} decay={2} />}
      </group>

      {/* Hit volume for base, beam and cube together. */}
      <mesh visible={false} position={[0, (HOLO.floatY + HOLO.cube) / 2, 0]}>
        <boxGeometry args={[0.12, HOLO.floatY + HOLO.cube, 0.12]} />
      </mesh>
    </group>
  );
}
