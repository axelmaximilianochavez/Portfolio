import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { lite } from "../quality";
import { KB_SHELF, ROOM } from "./dimensions";

const PLANK = "#2b241e";
const BRACKET = "#191c21";

/**
 * One shared keycap-grid texture for every display board.
 *
 * Instancing real keycaps for four background boards would be ~350 extra
 * matrices for props that occupy a few hundred pixels each. A tiled grid texture
 * on the top face reads identically at this distance for a fraction of the cost.
 */
function useKeycapTexture() {
  const texture = useMemo(() => {
    const cell = 32;
    const canvas = document.createElement("canvas");
    canvas.width = cell;
    canvas.height = cell;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#14161a";
    ctx.fillRect(0, 0, cell, cell);
    ctx.fillStyle = "#2f333b";
    ctx.beginPath();
    ctx.roundRect(2.5, 2.5, cell - 5, cell - 5, 4);
    ctx.fill();
    // Top bevel, so caps read as sculpted rather than flat tiles
    ctx.fillStyle = "#3c414a";
    ctx.beginPath();
    ctx.roundRect(4.5, 4, cell - 9, cell - 10, 3);
    ctx.fill();

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    return tex;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Display boards: different sizes, the way a collection actually looks. */
const BOARDS = [
  { width: 0.29, depth: 0.105, cols: 15, rows: 5, case: "#2a3038", label: "65%" },
  { width: 0.36, depth: 0.115, cols: 18, rows: 6, case: "#3f2f2a", label: "TKL" },
  { width: 0.24, depth: 0.1, cols: 12, rows: 5, case: "#25303a", label: "60%" },
  { width: 0.32, depth: 0.11, cols: 16, rows: 5, case: "#332b3a", label: "75%" },
];

/** A keyboard propped at an angle against the wall, as if on a display stand. */
function DisplayBoard({
  board,
  position,
  keycaps,
}: {
  board: (typeof BOARDS)[number];
  position: [number, number, number];
  keycaps: CanvasTexture;
}) {
  // Each board gets its own texture view so the grid density matches its size.
  const caps = useMemo(() => {
    const t = keycaps.clone();
    t.needsUpdate = true;
    t.repeat.set(board.cols, board.rows);
    return t;
  }, [keycaps, board.cols, board.rows]);

  useEffect(() => () => caps.dispose(), [caps]);

  return (
    /* POSITIVE rotation about X. Negative tilts the top face toward -z — i.e.
       at the wall — so the keycaps face away and the boards read as blank
       slabs. Rotating +1.05 points the face up-and-toward the camera, which is
       how a display stand actually presents a board. */
    <group position={position} rotation={[1.05, 0, 0]}>
      {/* Case */}
      <RoundedBox
        args={[board.width, 0.026, board.depth]}
        radius={0.005}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color={board.case} roughness={0.5} metalness={0.25} />
      </RoundedBox>

      {/* Keycap field on the top face */}
      <mesh position={[0, 0.0145, 0.002]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[board.width * 0.93, board.depth * 0.88]} />
        <meshStandardMaterial map={caps} roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Console-style gamepad: body, two grips, sticks, d-pad. */
function Controller({
  position,
  rotation = 0,
  accent,
}: {
  position: [number, number, number];
  rotation?: number;
  accent: string;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Body */}
      <RoundedBox
        args={[0.13, 0.032, 0.062]}
        radius={0.014}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color="#1e2228" roughness={0.55} />
      </RoundedBox>

      {/* Grips, splayed back and down */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[0.032, 0.028, 0.075]}
          radius={0.013}
          smoothness={3}
          position={[side * 0.046, -0.002, 0.052]}
          rotation={[0.35, side * -0.22, 0]}
          castShadow
        >
          <meshStandardMaterial color="#1e2228" roughness={0.55} />
        </RoundedBox>
      ))}

      {/* Thumbsticks */}
      {[-0.03, 0.026].map((dx, i) => (
        <mesh key={dx} position={[dx, 0.021, i === 0 ? -0.006 : 0.014]} castShadow>
          <cylinderGeometry args={[0.011, 0.012, 0.012, 14]} />
          <meshStandardMaterial color="#101318" roughness={0.7} />
        </mesh>
      ))}

      {/* Face buttons */}
      {[
        [0.05, 0.004],
        [0.062, -0.008],
        [0.038, -0.008],
        [0.05, -0.02],
      ].map(([dx, dz]) => (
        <mesh key={`${dx}:${dz}`} position={[dx, 0.018, dz]}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.005, 10]} />
          <meshStandardMaterial color={accent} roughness={0.5} />
        </mesh>
      ))}

      {/* Centre light */}
      <mesh position={[0, 0.018, -0.02]}>
        <circleGeometry args={[0.007, 12]} />
        <meshBasicMaterial color={[1.6, 1.8, 2.2]} />
      </mesh>
    </group>
  );
}

/**
 * Two floating wall planks above the monitor, showing off the keyboard
 * collection and a couple of controllers.
 *
 * Above the monitor rather than beside it: the panel is 0.89m wide and its top
 * edge sits at y ≈ 0.55, so anything on the wall at desk height behind it is
 * simply hidden. The wall only has usable space above that line.
 */
export function KeyboardShelf() {
  const keycaps = useKeycapTexture();
  const [lowY, highY] = KB_SHELF.levels;
  const z = ROOM.wallZ + KB_SHELF.depth / 2 + 0.01;

  return (
    <group>
      {KB_SHELF.levels.map((y) => (
        <group key={y}>
          {/* Plank */}
          <mesh position={[KB_SHELF.x, y, z]} castShadow receiveShadow>
            <boxGeometry args={[KB_SHELF.width, KB_SHELF.thickness, KB_SHELF.depth]} />
            <meshStandardMaterial color={PLANK} roughness={0.75} />
          </mesh>
          {/* Brackets underneath */}
          {[-0.34, 0.34].map((f) => (
            <mesh
              key={f}
              position={[KB_SHELF.x + KB_SHELF.width * f, y - 0.03, z - 0.02]}
              castShadow
            >
              <boxGeometry args={[0.018, 0.045, KB_SHELF.depth * 0.6]} />
              <meshStandardMaterial color={BRACKET} roughness={0.5} metalness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Lower plank: two boards and a controller */}
      <DisplayBoard
        board={BOARDS[0]}
        position={[KB_SHELF.x - 0.26, lowY + 0.055, z + 0.012]}
        keycaps={keycaps}
      />
      <DisplayBoard
        board={BOARDS[1]}
        position={[KB_SHELF.x + 0.09, lowY + 0.055, z + 0.012]}
        keycaps={keycaps}
      />
      <Controller
        position={[KB_SHELF.x + 0.34, lowY + 0.028, z + 0.01]}
        rotation={0.4}
        accent="#6ee7ff"
      />

      {/* Upper plank: two more boards and a second controller */}
      <DisplayBoard
        board={BOARDS[2]}
        position={[KB_SHELF.x - 0.28, highY + 0.055, z + 0.012]}
        keycaps={keycaps}
      />
      <DisplayBoard
        board={BOARDS[3]}
        position={[KB_SHELF.x + 0.04, highY + 0.055, z + 0.012]}
        keycaps={keycaps}
      />
      <Controller
        position={[KB_SHELF.x + 0.33, highY + 0.028, z + 0.01]}
        rotation={-0.3}
        accent="#ff8ab5"
      />

      {/* Dim fill so the display is legible — same reasoning as the bookshelf's
          lamp: every other light in the scene points at the desk. Skipped on
          phones to save per-pixel work. */}
      {!lite && (
        <pointLight
          position={[KB_SHELF.x, (lowY + highY) / 2, z + 0.62]}
          intensity={1.7}
          distance={1.9}
          decay={1.6}
          color="#ffeacb"
        />
      )}
    </group>
  );
}
