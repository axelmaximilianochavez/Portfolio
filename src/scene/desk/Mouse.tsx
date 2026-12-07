import { useEffect, useMemo, useSyncExternalStore } from "react";
import { RoundedBox } from "./RoundedBox";
import { Color } from "three";
import { MOUSE } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { isLofiPlaying, subscribeLofi, toggleLofi } from "./lofi";
import { findEgg } from "@/store/eggs";

const SHELL = "#1a1c21";

/**
 * MX Master-class mouse. What distinguishes it from a generic blob is the
 * silhouette: tall and back-heavy with a pronounced thumb shelf on the left
 * flank, plus the horizontal thumb wheel. A symmetric lozenge reads as a
 * cheap office mouse, so the body is scaled taller at the rear and the thumb
 * rest is modelled as a separate lobe.
 *
 * Clicking it toggles the music, like the speakers. The LED follows the music
 * itself, so it stays right when the speakers, the terminal or the command
 * menu start it.
 */
export function Mouse() {
  const playing = useSyncExternalStore(subscribeLofi, isLofiPlaying, () => false);

  // Off is dark grey rather than black so the LED still reads as a component
  // rather than a hole. On is above 1 so it clears PostFX's bloom threshold.
  const led = useMemo(
    () => (playing ? new Color(0.6, 2.6, 2.0) : new Color("#23262c")),
    [playing],
  );

  useEffect(() => resetHover, []);

  return (
    <group
      position={[MOUSE.x, 0, MOUSE.z]}
      rotation={[0, -0.08, 0]}
      onClick={(event) => {
        event.stopPropagation();
        toggleLofi();
        findEgg("lofi");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => {
        leaveHover();
      }}
    >
      {/* Body — the rear is taller, giving the humped profile */}
      <RoundedBox
        args={[MOUSE.width, MOUSE.height, MOUSE.length]}
        radius={0.019}
        smoothness={4}
        position={[0, MOUSE.height / 2 - 0.006, 0]}
        scale={[1, 1, 1]}
        castShadow
      >
        <meshStandardMaterial color={SHELL} roughness={0.5} metalness={0.15} />
      </RoundedBox>

      {/* Thumb shelf on the left flank */}
      <RoundedBox
        args={[0.022, 0.026, 0.055]}
        radius={0.009}
        smoothness={3}
        position={[-MOUSE.width / 2 - 0.004, 0.019, 0.012]}
        castShadow
      >
        <meshStandardMaterial color="#15171b" roughness={0.6} />
      </RoundedBox>

      {/* Scroll wheel, sunk into the top between the two main buttons */}
      <mesh
        position={[0, MOUSE.height - 0.004, -0.026]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.008, 0.008, 0.007, 14]} />
        <meshStandardMaterial color="#33373d" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* Thumb wheel, horizontal on the flank */}
      <mesh
        position={[-MOUSE.width / 2 - 0.006, 0.028, -0.012]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.006, 0.006, 0.005, 12]} />
        <meshStandardMaterial color="#33373d" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* Indicator LED on the palm rest — the only feedback that the music is
          running, since the mouse itself doesn't otherwise change. */}
      <mesh position={[0, MOUSE.height - 0.002, 0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.0055, 14]} />
        <meshBasicMaterial color={led} />
      </mesh>

      {/* Button split line */}
      <mesh position={[0, MOUSE.height + 0.0005, -0.036]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.0015, 0.045]} />
        <meshStandardMaterial color="#0d0e11" roughness={0.8} />
      </mesh>
    </group>
  );
}
