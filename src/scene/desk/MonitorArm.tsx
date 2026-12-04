import { ARM, DESK, SCREEN } from "./dimensions";

const METAL = "#181b21";

/**
 * Monitor arm — rear clamp, vertical post, forward boom, VESA head.
 *
 * Replaces the pedestal stand. Worth noting what this buys beyond looks: the
 * pedestal's base plate occupied ~0.33 × 0.22m of desk directly behind the
 * keyboard, and clamping to the rear edge gives all of that back. It's also why
 * SCREEN.centreY could rise to 0.36 — an arm holds the panel at eye level
 * instead of resting it on the surface.
 */
export function MonitorArm() {
  const postBase = -DESK.thickness;
  /** Boom runs from the post forward to just behind the panel. */
  const boomZ = (ARM.clampZ + SCREEN.z) / 2;

  return (
    <group>
      {/* Desk clamp: a block on top of the rear edge with a jaw underneath */}
      <mesh position={[0, 0.019, ARM.clampZ]} castShadow>
        <boxGeometry args={[ARM.clampWidth, 0.038, 0.055]} />
        <meshStandardMaterial color={METAL} roughness={0.45} metalness={0.55} />
      </mesh>
      <mesh position={[0, -DESK.thickness - 0.016, ARM.clampZ]} castShadow>
        <boxGeometry args={[ARM.clampWidth * 0.8, 0.03, 0.05]} />
        <meshStandardMaterial color={METAL} roughness={0.45} metalness={0.55} />
      </mesh>

      {/* Vertical post */}
      <mesh position={[0, postBase + ARM.postHeight / 2, ARM.clampZ]} castShadow>
        <cylinderGeometry args={[ARM.postRadius, ARM.postRadius, ARM.postHeight, 20]} />
        <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Boom, horizontal along z. Cylinders are built along Y, so this is
          rotated a quarter turn about X to lie front-to-back. */}
      <mesh
        position={[0, SCREEN.centreY, boomZ]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry
          args={[ARM.boomRadius, ARM.boomRadius, ARM.clampZ - SCREEN.z, 18]}
        />
        <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Elbow where the boom meets the post */}
      <mesh position={[0, SCREEN.centreY, ARM.clampZ]} castShadow>
        <sphereGeometry args={[ARM.boomRadius * 1.5, 18, 14]} />
        <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* VESA head against the panel's back */}
      <mesh position={[0, SCREEN.centreY, SCREEN.z - 0.024]} castShadow>
        <boxGeometry args={[0.09, 0.09, 0.022]} />
        <meshStandardMaterial color={METAL} roughness={0.5} metalness={0.5} />
      </mesh>
    </group>
  );
}
