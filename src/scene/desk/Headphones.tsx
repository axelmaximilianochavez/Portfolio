import { HEADPHONES } from "./dimensions";

const METAL = "#22262d";
const SHELL = "#23262b";
const PAD = "#14171b";

/**
 * Headphones hanging on a desk stand.
 *
 * Two things decide whether this reads as headphones or as a lollipop:
 *
 * 1. The headband is a half-torus (`thetaLength: π`), not a full ring, and it
 *    is left UNROTATED so the arch lies in the XY plane — spanning left-right
 *    with the cups either side. Rotating it into the YZ plane makes the arch run
 *    front-to-back, and from this camera it's then seen edge-on and collapses
 *    into a couple of stacked discs.
 * 2. A half-torus arcs UP from its origin: the apex is `band` above the mesh
 *    position and the two ends sit level with it. So the origin drops by `band`
 *    for the apex to land on the hanger, and the cups hang at that same level.
 */
export function Headphones() {
  const { x, z, standHeight, cupRadius } = HEADPHONES;
  /** Headband arc radius — sets how far apart the cups hang. */
  const band = 0.085;
  const hookY = standHeight;
  const bandY = hookY - band + 0.008;

  return (
    <group position={[x, 0, z]} rotation={[0, -0.35, 0]}>
      {/* Weighted base and post */}
      <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.062, 0.07, 0.016, 28]} />
        <meshStandardMaterial color={METAL} roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[0, standHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[0.011, 0.011, standHeight, 18]} />
        <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Hanger: a padded cross-bar the band drapes over, spanning x so it
          supports the arch along its own axis. */}
      <mesh
        position={[0, hookY + 0.004, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.011, 0.011, 0.07, 16]} />
        <meshStandardMaterial color={METAL} roughness={0.5} metalness={0.5} />
      </mesh>

      {/* Headband */}
      <mesh position={[0, bandY, 0]} castShadow>
        <torusGeometry args={[band, 0.0105, 12, 44, Math.PI]} />
        <meshStandardMaterial color={SHELL} roughness={0.65} />
      </mesh>

      {/* Ear cups hanging at the band's two ends */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * band, bandY - 0.012, 0]}>
          {/* Yoke joining band end to cup */}
          <mesh position={[0, 0.012, 0]} castShadow>
            <boxGeometry args={[0.011, 0.026, 0.03]} />
            <meshStandardMaterial color={METAL} roughness={0.5} metalness={0.5} />
          </mesh>

          {/* Cup — axis along x so the opening faces inward, toward its pair */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[cupRadius, cupRadius * 0.9, 0.032, 26]} />
            <meshStandardMaterial color={SHELL} roughness={0.6} />
          </mesh>

          {/* Cushion on the inner face */}
          <mesh position={[-side * 0.018, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[cupRadius * 0.7, 0.012, 10, 24]} />
            <meshStandardMaterial color={PAD} roughness={0.92} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
