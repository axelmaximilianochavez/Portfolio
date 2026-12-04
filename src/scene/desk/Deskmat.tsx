import { DESKMAT } from "./dimensions";

/**
 * Deskmat under the keyboard and mouse.
 *
 * Not on the request list, but nobody who cares about mechanical keyboards runs
 * a bare desk, and it earns its place visually too: the desktop is one large
 * warm surface catching the whole screen-bar beam, and a dark mat breaks that up
 * and gives the keyboard something to sit on rather than float above.
 *
 * Modelled as a very thin box rather than a plane so it has a visible edge —
 * that stitched border is the whole look of these.
 */
export function Deskmat() {
  return (
    <group position={[DESKMAT.x, 0, DESKMAT.z]}>
      <mesh position={[0, 0.0015, 0]} receiveShadow>
        <boxGeometry args={[DESKMAT.width, 0.003, DESKMAT.depth]} />
        <meshStandardMaterial color="#191b20" roughness={0.94} />
      </mesh>

      {/* Stitched edge, slightly lighter and inset */}
      <mesh position={[0, 0.0032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[DESKMAT.width - 0.012, DESKMAT.depth - 0.012]} />
        <meshStandardMaterial color="#23262c" roughness={0.95} />
      </mesh>
    </group>
  );
}
