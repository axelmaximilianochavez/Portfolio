import { useEffect, useRef } from "react";
import { RoundedBox } from "./RoundedBox";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { isReducedMotion } from "@/scene/quality";
import { DESK, SPEAKERS } from "./dimensions";
import { getLofiLevel, toggleLofi } from "./lofi";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { findEgg } from "@/store/eggs";

/** Music level below this is ignored, so only the kick and bass move things. */
const FLOOR = 0.6;

const CABINET = "#15171b";
/** Slightly lighter than the satellites so it separates from the dark floor. */
const SUB_CABINET = "#262a31";
const CONE = "#0e0f12";

/** Driver cone: a shallow dark disc with a dust-cap in the middle. */
function Driver({
  radius,
  position,
}: {
  radius: number;
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius * 0.82, 0.006, 20]} />
        <meshStandardMaterial color={CONE} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <sphereGeometry args={[radius * 0.3, 14, 10]} />
        <meshStandardMaterial color="#1b1d22" roughness={0.5} metalness={0.3} />
      </mesh>
    </group>
  );
}

/**
 * Logitech-style 2.1 set: two satellites on the desk flanking the monitor, and
 * the subwoofer on the FLOOR under the desk.
 *
 * The sub belongs on the floor, not the desktop — that's where these actually
 * get put, and a 24cm cube on the desk would dominate the surface. It also puts
 * something in the footwell, which reads as a real room rather than a display.
 *
 * Click any of them to turn the music on or off, same as the mouse.
 */
export function Speakers() {
  const satY = SPEAKERS.satHeight / 2;
  const sats = useRef<(Group | null)[]>([]);
  const sub = useRef<Group>(null);
  const level = useRef(0);

  // Pump to the beat while the lofi radio plays.
  useFrame((_state, delta) => {
    const raw = isReducedMotion() ? 0 : getLofiLevel();
    const hit = MathUtils.clamp((raw - FLOOR) / (1 - FLOOR), 0, 1);
    // Fast attack, slower release, like a speaker cone.
    level.current = hit > level.current ? hit : MathUtils.damp(level.current, hit, 10, delta);
    const l = level.current;

    for (const sat of sats.current) sat?.scale.setScalar(1 + l * 0.08);
    sub.current?.scale.setScalar(1 + l * 0.1);
  });

  useEffect(() => resetHover, []);

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        toggleLofi();
        findEgg("lofi");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {[-1, 1].map((side, i) => (
        <group
          key={side}
          ref={(node) => {
            sats.current[i] = node;
          }}
          position={[side * SPEAKERS.satelliteX, satY, SPEAKERS.satelliteZ]}
          // Toed in toward the listener, the way you'd actually aim them.
          rotation={[0, -side * 0.28, 0]}
        >
          <RoundedBox
            args={[SPEAKERS.satWidth, SPEAKERS.satHeight, SPEAKERS.satDepth]}
            radius={0.008}
            smoothness={3}
            castShadow
          >
            <meshStandardMaterial color={CABINET} roughness={0.65} />
          </RoundedBox>

          {/* Mid driver and tweeter on the front face */}
          <Driver radius={0.026} position={[0, -0.028, SPEAKERS.satDepth / 2 + 0.002]} />
          <Driver radius={0.013} position={[0, 0.045, SPEAKERS.satDepth / 2 + 0.002]} />
        </group>
      ))}

      {/* Subwoofer, on the floor */}
      <group
        ref={sub}
        position={[
          SPEAKERS.subX,
          -DESK.height + SPEAKERS.subSize / 2,
          SPEAKERS.subZ,
        ]}
        rotation={[0, 0.35, 0]}
      >
        <RoundedBox
          args={[SPEAKERS.subSize, SPEAKERS.subSize, SPEAKERS.subSize * 0.92]}
          radius={0.01}
          smoothness={3}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={SUB_CABINET} roughness={0.7} />
        </RoundedBox>

        {/* Side-firing driver plus its port. Driver faces +z by construction, so
            the whole group turns a quarter turn to aim it along +x. */}
        <group rotation={[0, Math.PI / 2, 0]}>
          <Driver radius={0.062} position={[0, 0.02, SPEAKERS.subSize / 2 + 0.002]} />
          <mesh position={[0, -0.075, SPEAKERS.subSize / 2 + 0.001]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.004, 18]} />
            <meshStandardMaterial color="#08090b" roughness={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
