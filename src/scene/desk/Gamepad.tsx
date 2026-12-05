import { RoundedBox } from "@react-three/drei";

/** Console-style gamepad: body, two grips, sticks, d-pad. */
export function Gamepad({
  position = [0, 0, 0],
  rotation = 0,
  accent,
}: {
  position?: [number, number, number];
  rotation?: number;
  accent: string;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Body */}
      <RoundedBox
        args={[0.13, 0.032, 0.062]}
        radius={0.014}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color="#1e2228" roughness={0.55} />
      </RoundedBox>

      {/* Grips, splayed back and down */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[0.032, 0.028, 0.075]}
          radius={0.013}
          smoothness={3}
          position={[side * 0.046, -0.002, 0.052]}
          rotation={[0.35, side * -0.22, 0]}
          castShadow
        >
          <meshStandardMaterial color="#1e2228" roughness={0.55} />
        </RoundedBox>
      ))}

      {/* Thumbsticks */}
      {[-0.03, 0.026].map((dx, i) => (
        <mesh key={dx} position={[dx, 0.021, i === 0 ? -0.006 : 0.014]} castShadow>
          <cylinderGeometry args={[0.011, 0.012, 0.012, 14]} />
          <meshStandardMaterial color="#101318" roughness={0.7} />
        </mesh>
      ))}

      {/* Face buttons */}
      {[
        [0.05, 0.004],
        [0.062, -0.008],
        [0.038, -0.008],
        [0.05, -0.02],
      ].map(([dx, dz]) => (
        <mesh key={`${dx}:${dz}`} position={[dx, 0.018, dz]}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.005, 10]} />
          <meshStandardMaterial color={accent} roughness={0.5} />
        </mesh>
      ))}

      {/* Centre light */}
      <mesh position={[0, 0.018, -0.02]}>
        <circleGeometry args={[0.007, 12]} />
        <meshBasicMaterial color={[1.6, 1.8, 2.2]} />
      </mesh>
    </group>
  );
}
