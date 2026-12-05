import { PLANE } from "./dimensions";
import { useFocusable } from "@/scene/useFocusable";

const WHITE = "#eceae4";
const METAL = "#9aa1ad";

/**
 * A desk model of a jet on a stand. Landfall project only, tail in the
 * route's colour. An easter egg — click it to look closer.
 */
export function ModelPlane({ accent }: { accent: string }) {
  const focus = useFocusable("plane");
  const rod = PLANE.y - 0.01;

  return (
    <group position={[PLANE.x, 0, PLANE.z]} rotation={[0, PLANE.yaw, 0]} {...focus}>
      {/* Stand */}
      <mesh position={[0, 0.005, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.032, 0.036, 0.01, 24]} />
        <meshStandardMaterial color="#1a1d24" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.01 + rod / 2, 0]} castShadow>
        <cylinderGeometry args={[0.0028, 0.0028, rod, 8]} />
        <meshStandardMaterial color={METAL} roughness={0.3} metalness={0.8} />
      </mesh>

      {/* The plane, nose along +x, climbing a little and banking. */}
      <group position={[0, PLANE.y, 0]} rotation={[0.12, 0, 0.12]}>
        {/* Fuselage */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.011, 0.15, 6, 14]} />
          <meshStandardMaterial color={WHITE} roughness={0.35} metalness={0.1} />
        </mesh>
        {/* Window line */}
        <mesh position={[0.01, 0.0035, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0112, 0.0112, 0.11, 14, 1, true, Math.PI * 0.35, Math.PI * 0.3]} />
          <meshStandardMaterial color="#2a2f38" roughness={0.3} />
        </mesh>

        {/* Swept wings, one box per side */}
        {[1, -1].map((side) => (
          <mesh
            key={side}
            position={[-0.012, -0.004, side * 0.05]}
            rotation={[0, side * -0.45, 0]}
            castShadow
          >
            <boxGeometry args={[0.038, 0.003, 0.095]} />
            <meshStandardMaterial color={WHITE} roughness={0.35} />
          </mesh>
        ))}

        {/* Engines under the wings */}
        {[1, -1].map((side) => (
          <mesh
            key={side}
            position={[0.008, -0.012, side * 0.042]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.0065, 0.0055, 0.026, 12]} />
            <meshStandardMaterial color={METAL} roughness={0.35} metalness={0.6} />
          </mesh>
        ))}

        {/* Tail fin, in the accent colour */}
        <mesh position={[-0.078, 0.02, 0]} rotation={[0, 0, 0.45]} castShadow>
          <boxGeometry args={[0.03, 0.036, 0.0025]} />
          <meshStandardMaterial color={accent} roughness={0.4} />
        </mesh>
        {/* Tail wings */}
        {[1, -1].map((side) => (
          <mesh
            key={side}
            position={[-0.08, 0.002, side * 0.018]}
            rotation={[0, side * -0.4, 0]}
            castShadow
          >
            <boxGeometry args={[0.018, 0.002, 0.034]} />
            <meshStandardMaterial color={WHITE} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Hit volume for plane and stand together */}
      <mesh visible={false} position={[0, PLANE.y / 2 + 0.01, 0]}>
        <boxGeometry args={[0.2, PLANE.y + 0.04, 0.2]} />
      </mesh>
    </group>
  );
}
