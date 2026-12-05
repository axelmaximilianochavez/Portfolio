import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Matrix4, type InstancedMesh } from "three";
import { KEYBOARD } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { playTypingBurst } from "./typingSound";
import { findEgg } from "../../store/eggs";

/**
 * Full-size layout, built as clusters rather than one uniform grid.
 *
 * A real board isn't a rectangle of identical keys: there's a function row set
 * back from the main block, a 3-wide navigation cluster, and a 4-wide numpad,
 * with visible gaps between them. Those gaps are most of what makes a keyboard
 * read as full-size rather than as a waffle — the numpad especially, since it's
 * the thing your eye uses to judge the width.
 *
 * Coordinates below are in key units (1 unit = KEYBOARD.pitch), measured from
 * the board's top-left, and converted to metres at the end.
 */
type Cluster = { col: number; row: number; cols: number; rows: number };

const CLUSTERS: Cluster[] = [
  // Function row: Esc plus F1–F12, sitting above the main block
  { col: 0, row: 0, cols: 15, rows: 1 },
  // Main alpha block
  { col: 0, row: 1.35, cols: 15, rows: 5 },
  // Navigation cluster — a 3-wide island
  { col: 15.6, row: 0, cols: 3, rows: 1 },
  { col: 15.6, row: 1.35, cols: 3, rows: 5 },
  // Numpad
  { col: 19.2, row: 1.35, cols: 4, rows: 5 },
];

/** Total width in key units, used to centre the whole layout. */
const UNITS_W = 23.2;
const UNITS_D = 6.35;

function buildKeys() {
  const keys: { x: number; z: number }[] = [];

  for (const c of CLUSTERS) {
    for (let r = 0; r < c.rows; r++) {
      for (let k = 0; k < c.cols; k++) {
        keys.push({ x: c.col + k + 0.5, z: c.row + r + 0.5 });
      }
    }
  }
  return keys;
}

export function Keyboard() {
  const keys = useRef<InstancedMesh>(null);
  const layout = useMemo(buildKeys, []);

  // Scale key units to the board's actual footprint so the clusters always fill
  // it, whatever KEYBOARD.width is set to.
  const scaleX = KEYBOARD.width / UNITS_W;
  const scaleZ = KEYBOARD.depth / UNITS_D;
  const keyW = scaleX - KEYBOARD.keyGap;
  const keyD = scaleZ - KEYBOARD.keyGap;

  useLayoutEffect(() => {
    if (!keys.current) return;

    const m = new Matrix4();
    layout.forEach((key, i) => {
      m.makeTranslation(
        -KEYBOARD.width / 2 + key.x * scaleX,
        0,
        -KEYBOARD.depth / 2 + key.z * scaleZ,
      );
      keys.current!.setMatrixAt(i, m);
    });
    keys.current.instanceMatrix.needsUpdate = true;
  }, [layout, scaleX, scaleZ]);

  /* Cursor feedback is the only discoverability cue the keyboard gets, so it
     matters. Cleared on unmount as well as on pointer-out — leaving the body in
     `cursor: pointer` after a route change would be a sticky bug. */
  useEffect(() => resetHover, []);

  return (
    <group
      position={[KEYBOARD.x, KEYBOARD.thickness, KEYBOARD.z]}
      onClick={(event) => {
        // Without this the click also hits the desk and anything else behind.
        event.stopPropagation();
        playTypingBurst();
        findEgg("typing");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => {
        leaveHover();
      }}
    >
      {/* Chassis, tilted very slightly toward the typist */}
      <mesh
        position={[0, -KEYBOARD.thickness / 2, 0]}
        rotation={[-0.03, 0, 0]}
        castShadow
      >
        <boxGeometry args={[KEYBOARD.width, KEYBOARD.thickness, KEYBOARD.depth]} />
        <meshStandardMaterial color="#16171b" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Keycaps are instanced — one draw call for all ~100 of them. */}
      <instancedMesh ref={keys} args={[undefined, undefined, layout.length]} castShadow>
        <boxGeometry args={[keyW, 0.006, keyD]} />
        <meshStandardMaterial color="#23252b" roughness={0.75} />
      </instancedMesh>
    </group>
  );
}
