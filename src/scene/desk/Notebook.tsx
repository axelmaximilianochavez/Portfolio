import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Matrix4, Quaternion, Vector3, type Group } from "three";
import { findEgg } from "@/store/eggs";
import { isReducedMotion } from "@/scene/quality";
import { NOTEBOOK } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { useNotebookPages } from "./useNotebookTexture";

const FLIP_TIME = 0.75;
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * Faces the back of the turning page downward, turned so its picture reads the
 * right way up once the page has flipped over to the left.
 */
const BACK_FACE = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, -1, 0)),
);

/**
 * Open A5 sketchbook with UI mockups on the pages, and a pen beside it.
 *
 * Click it and a page turns over to the next spread; click again to turn it
 * back. Spread A is UI sketches, spread B a to-do list and a doodle.
 *
 * The pages use a standard material, not emissive: paper should pick up the
 * screen bar's beam. Self-lit would read as a tablet, not paper.
 */
export function Notebook() {
  const pages = useNotebookPages();
  const leaf = useRef<Group>(null);
  const flip = useRef({ from: 0, to: 0, at: -Infinity });

  const half = NOTEBOOK.width / 2;
  const top = NOTEBOOK.thickness;

  useEffect(() => resetHover, []);

  useFrame(() => {
    if (!leaf.current) return;
    const { from, to, at } = flip.current;
    const t = isReducedMotion() ? 1 : Math.min(1, (performance.now() / 1000 - at) / FLIP_TIME);
    const q = from + (to - from) * smooth(t);
    leaf.current.rotation.z = q * Math.PI;
    // A small lift mid-turn so the page arcs instead of sliding flat.
    leaf.current.position.y = top + 0.0008 + Math.sin(q * Math.PI) * 0.004;
  });

  const turnPage = () => {
    const f = flip.current;
    const t = Math.min(1, (performance.now() / 1000 - f.at) / FLIP_TIME);
    const current = f.from + (f.to - f.from) * smooth(t);
    flip.current = { from: current, to: f.to === 1 ? 0 : 1, at: performance.now() / 1000 };
  };

  const pagePlane = useMemo(() => [half, NOTEBOOK.depth] as const, [half]);

  return (
    <group
      position={[NOTEBOOK.x, 0, NOTEBOOK.z]}
      rotation={[0, NOTEBOOK.yaw, 0]}
      onClick={(event) => {
        event.stopPropagation();
        turnPage();
        findEgg("notebook");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {/* Page block */}
      <mesh position={[0, top / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[NOTEBOOK.width, top, NOTEBOOK.depth]} />
        <meshStandardMaterial color="#e8e2d6" roughness={0.9} />
      </mesh>

      {/* Fixed pages: A's left, and B's right (under the turning page). */}
      <mesh position={[-half / 2, top + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={pagePlane} />
        <meshStandardMaterial map={pages.aLeft} roughness={0.92} />
      </mesh>
      <mesh position={[half / 2, top + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={pagePlane} />
        <meshStandardMaterial map={pages.bRight} roughness={0.92} />
      </mesh>

      {/* The turning page, hinged at the spine: A's right on the front, B's
          left on the back. */}
      <group ref={leaf} position={[0, top + 0.0008, 0]}>
        <mesh position={[half / 2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={pagePlane} />
          <meshStandardMaterial map={pages.aRight} roughness={0.92} />
        </mesh>
        <mesh position={[half / 2, -0.0002, 0]} quaternion={BACK_FACE} receiveShadow>
          <planeGeometry args={pagePlane} />
          <meshStandardMaterial map={pages.bLeft} roughness={0.92} />
        </mesh>
      </group>

      {/* Spine crease down the middle */}
      <mesh position={[0, top + 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.004, NOTEBOOK.depth * 0.97]} />
        <meshStandardMaterial color="#b9b0a0" roughness={0.95} />
      </mesh>

      {/* Bigger invisible hit area. */}
      <mesh position={[0, 0.01, 0]} visible={false}>
        <boxGeometry args={[NOTEBOOK.width + 0.03, 0.03, NOTEBOOK.depth + 0.03]} />
      </mesh>

      {/* Pen, on the desk beside the book so the turning page never hits it. */}
      <group position={[half + 0.03, 0.0052, 0.01]} rotation={[0, 0.12, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.0052, 0.0052, 0.125, 14]} />
          <meshStandardMaterial color="#1b1d22" roughness={0.35} metalness={0.35} />
        </mesh>
        {/* Tapered nose */}
        <mesh position={[0, 0, -0.072]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.0052, 0.02, 14]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.4} metalness={0.4} />
        </mesh>
        {/* Clip */}
        <mesh position={[0.005, 0.002, 0.042]} castShadow>
          <boxGeometry args={[0.002, 0.005, 0.026]} />
          <meshStandardMaterial color="#5a6070" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
