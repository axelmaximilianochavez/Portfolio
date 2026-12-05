import { useEffect } from "react";
import { RoundedBox } from "@react-three/drei";
import { findEgg } from "../../store/eggs";
import { CHAIR, DESK } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { spinChair } from "./chairSpin";

const SHELL = "#101216";
const METAL = "#1a1d23";

/**
 * Task chair: back, seat pan, gas column, and a five-star base with casters.
 *
 * The base matters more than it sounds — without it the chair reads as a
 * floating slab, and at the low camera angle the floor and the wheels are
 * right in frame.
 */
export function Chair() {
  const legAngles = Array.from(
    { length: CHAIR.legCount },
    (_, i) => (i / CHAIR.legCount) * Math.PI * 2,
  );

  /** Casters rest on the floor, which is DESK.height below the desktop. */
  const casterY = -DESK.height + CHAIR.casterRadius;

  useEffect(() => resetHover, []);

  return (
    // Click the chair to spin it.
    <group
      position={[0, 0, CHAIR.z]}
      onClick={(event) => {
        event.stopPropagation();
        spinChair();
        findEgg("spin");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {/* Backrest, tilted back slightly. Kept below shoulder height so the
          figure's silhouette stays readable from behind. */}
      <RoundedBox
        args={[CHAIR.backWidth, CHAIR.backHeight, 0.05]}
        radius={0.025}
        smoothness={3}
        position={[0, -0.09, CHAIR.backZ - CHAIR.z]}
        rotation={[-0.08, 0, 0]}
        castShadow
      >
        <meshStandardMaterial color={SHELL} roughness={0.85} />
      </RoundedBox>

      {/* Seat pan */}
      <RoundedBox
        args={[CHAIR.seatWidth, CHAIR.seatThickness, CHAIR.seatDepth]}
        radius={0.03}
        smoothness={3}
        position={[0, CHAIR.seatY, 0]}
        castShadow
      >
        <meshStandardMaterial color={SHELL} roughness={0.85} />
      </RoundedBox>

      {/* Gas column, from under the seat down to the hub */}
      <mesh
        position={[0, (CHAIR.seatY - CHAIR.seatThickness / 2 + CHAIR.baseY) / 2, 0]}
        castShadow
      >
        <cylinderGeometry
          args={[
            CHAIR.columnRadius,
            CHAIR.columnRadius * 1.15,
            CHAIR.seatY - CHAIR.seatThickness / 2 - CHAIR.baseY,
            16,
          ]}
        />
        <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Hub */}
      <mesh position={[0, CHAIR.baseY, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.045, 20]} />
        <meshStandardMaterial color={METAL} roughness={0.45} metalness={0.5} />
      </mesh>

      {/* Five-star legs and casters */}
      {legAngles.map((angle) => {
        const mid = CHAIR.legLength / 2;

        return (
          <group key={angle} rotation={[0, angle, 0]}>
            {/* Leg tapers outward and downward from the hub */}
            <mesh
              position={[0, CHAIR.baseY - 0.022, mid]}
              rotation={[0.075, 0, 0]}
              castShadow
            >
              <boxGeometry args={[0.045, 0.03, CHAIR.legLength]} />
              <meshStandardMaterial color={METAL} roughness={0.45} metalness={0.5} />
            </mesh>
            {/* Caster wheel at the leg's end */}
            <mesh
              position={[0, casterY, CHAIR.legLength - 0.02]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry
                args={[CHAIR.casterRadius, CHAIR.casterRadius, 0.018, 14]}
              />
              <meshStandardMaterial color="#0c0d10" roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
