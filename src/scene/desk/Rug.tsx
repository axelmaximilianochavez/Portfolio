import { DESK, RUG } from "./dimensions";

/** Soft warm grey: calm next to the wood, and quiet behind the headline. */
const COLOR = "#382e27";

/**
 * Plain round rug under the music corner. One colour, a little thick so the
 * edge catches the lantern light.
 */
export function Rug() {
  return (
    <mesh position={[RUG.x, -DESK.height + RUG.thickness / 2, RUG.z]}>
      <cylinderGeometry args={[RUG.radius, RUG.radius, RUG.thickness, 64]} />
      <meshStandardMaterial color={COLOR} roughness={1} />
    </mesh>
  );
}
