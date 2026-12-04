import { useMemo } from "react";
import { CatmullRomCurve3, Vector3 } from "three";
import { ARM, MACBOOK } from "./dimensions";

const ALUMINIUM = "#3a3f47";
const DARK_ALU = "#22262c";
const CABLE = "#15171b";

/**
 * MacBook closed in a vertical stand, driving the ultrawide — clamshell mode.
 *
 * This is the answer to "nothing looks connected": an external monitor, keyboard
 * and mouse with no visible machine reads as a showroom mock-up. A closed laptop
 * in a stand is the most common way this setup actually exists, and it costs
 * about 2cm of desk width instead of the 31cm an open laptop would.
 *
 * The cable matters as much as the laptop. It's a TubeGeometry along a
 * CatmullRomCurve3 that sags off the rear edge and runs back toward the monitor
 * arm — without it the laptop is just another object on the desk rather than the
 * thing feeding the screen.
 */
export function Macbook() {
  /** Body sits on top of the stand's base plate. */
  const bodyY = MACBOOK.standBaseHeight + MACBOOK.height / 2;

  // Cable: laptop's rear-bottom corner → sagging across the desk → up behind the
  // monitor, where the arm's post is. Points are in the workspace's own space,
  // so this group must not be offset.
  const cable = useMemo(() => {
    const start = new Vector3(MACBOOK.x + 0.01, 0.012, MACBOOK.z - MACBOOK.length / 2);
    return new CatmullRomCurve3([
      start,
      new Vector3(MACBOOK.x + 0.12, 0.006, -0.26),
      new Vector3(MACBOOK.x + 0.3, 0.005, -0.31),
      new Vector3(-0.18, 0.006, -0.325),
      new Vector3(-0.04, 0.02, ARM.clampZ - 0.01),
      new Vector3(0, 0.07, ARM.clampZ - 0.015),
    ]);
  }, []);

  return (
    <group>
      {/* Slight yaw: dead-on we'd see only the broad flat face, which is what
          makes it look like a panel. Turning it a little shows the thin top edge
          and the lid/base gap along it. */}
      <group position={[MACBOOK.x, 0, MACBOOK.z]} rotation={[0, 0.22, 0]}>
        {/* Stand: base plate with two upright lips forming the slot */}
        <mesh position={[0, MACBOOK.standBaseHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.1, MACBOOK.standBaseHeight, MACBOOK.length * 1.06]} />
          <meshStandardMaterial color={DARK_ALU} roughness={0.4} metalness={0.55} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (MACBOOK.thickness / 2 + 0.009), 0.032, 0]}
            castShadow
          >
            <boxGeometry args={[0.008, 0.05, MACBOOK.length * 0.86]} />
            <meshStandardMaterial color={DARK_ALU} roughness={0.4} metalness={0.55} />
          </mesh>
        ))}

        {/* Closed body, modelled as TWO halves with a hairline gap between them
         *
         * A single slab this size reads as a small second monitor. The lid/base
         * split is the one cue that says "shut laptop", and because the halves
         * are stacked across the thickness the gap shows on every edge — top,
         * front and back — rather than only on the face we happen to see. */}
        {[
          { off: -(MACBOOK.thickness / 4 + 0.0004), tint: ALUMINIUM },
          { off: MACBOOK.thickness / 4 + 0.0004, tint: "#33383f" },
        ].map(({ off, tint }) => (
          <mesh key={off} position={[off, bodyY, 0]} castShadow>
            <boxGeometry
              args={[MACBOOK.thickness / 2 - 0.0008, MACBOOK.height, MACBOOK.length]}
            />
            <meshStandardMaterial color={tint} roughness={0.32} metalness={0.72} />
          </mesh>
        ))}
        {/* Port cutouts on the flank facing the desk's centre */}
        {[-0.06, -0.02, 0.02].map((dz) => (
          <mesh
            key={dz}
            position={[MACBOOK.thickness / 2 + 0.0008, bodyY - 0.055, dz]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <planeGeometry args={[0.012, 0.004]} />
            <meshStandardMaterial color="#0c0d10" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Cable to the monitor */}
      <mesh castShadow>
        <tubeGeometry args={[cable, 48, 0.0042, 8, false]} />
        <meshStandardMaterial color={CABLE} roughness={0.55} />
      </mesh>

      {/* Connector shell where it meets the arm's post */}
      <mesh position={[0, 0.075, ARM.clampZ - 0.015]} castShadow>
        <boxGeometry args={[0.012, 0.02, 0.01]} />
        <meshStandardMaterial color={DARK_ALU} roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  );
}
