import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { isReducedMotion } from "@/scene/quality";
import { markShadowsDirty } from "@/scene/shadowUpdates";
import { Chair } from "./Chair";
import { CHAIR } from "./dimensions";
import { Developer } from "./Developer";
import { spinState } from "./chairSpin";
import { aside, isGaming } from "./gaming";

/** How far the chair rolls back before spinning, so the hands clear the desk. */
const ROLL_BACK = 0.32;

/**
 * Gaming mode: the chair rolls to the right and a little back, then turns to
 * watch the screen. This clears the straight-on view of the monitor.
 */
const ASIDE_X = 0.85;
const ASIDE_Z = 0.25;
const ASIDE_TURN = 0.55;

const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * The chair and the person on it, as one group that can roll back and spin
 * around the chair's gas column.
 */
export function Seat() {
  const roll = useRef<Group>(null);
  const turn = useRef<Group>(null);

  useFrame((_state, delta) => {
    if (!roll.current || !turn.current) return;

    const target = isGaming() ? 1 : 0;
    if (isReducedMotion()) aside.level = target;
    else {
      aside.level += (target - aside.level) * (1 - Math.exp(-2.6 * delta));
      if (Math.abs(target - aside.level) < 0.001) aside.level = target;
    }
    const s = smooth(aside.level);

    const { back, turn: t } = spinState();
    const x = s * ASIDE_X;
    const z = CHAIR.z + back * ROLL_BACK + s * ASIDE_Z;
    const angle = t * Math.PI * 2 + s * ASIDE_TURN;

    if (
      roll.current.position.x !== x ||
      roll.current.position.z !== z ||
      turn.current.rotation.y !== angle
    ) {
      // Shadows are redrawn only a few times a second; ask for every frame
      // while the whole figure moves.
      markShadowsDirty();
      roll.current.position.x = x;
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
