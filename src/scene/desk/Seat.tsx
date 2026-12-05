import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { markShadowsDirty } from "../shadowUpdates";
import { Chair } from "./Chair";
import { CHAIR } from "./dimensions";
import { Developer } from "./Developer";
import { spinState } from "./chairSpin";

/** How far the chair rolls back before spinning, so the hands clear the desk. */
const ROLL_BACK = 0.32;

/**
 * The chair and the person on it, as one group that can roll back and spin
 * around the chair's gas column.
 */
export function Seat() {
  const roll = useRef<Group>(null);
  const turn = useRef<Group>(null);

  useFrame(() => {
    if (!roll.current || !turn.current) return;
    const { back, turn: t } = spinState();
    const z = CHAIR.z + back * ROLL_BACK;
    const angle = t * Math.PI * 2;

    if (roll.current.position.z !== z || turn.current.rotation.y !== angle) {
      // Shadows are redrawn only a few times a second; ask for every frame
      // while the whole figure moves.
      markShadowsDirty();
      roll.current.position.z = z;
      turn.current.rotation.y = angle;
    }
  });

  return (
    <group ref={roll} position={[0, 0, CHAIR.z]}>
      <group ref={turn}>
        <group position={[0, 0, -CHAIR.z]}>
          <Chair />
          <Developer />
        </group>
      </group>
    </group>
  );
}
