import { useMemo } from "react";
import { DESK, SHELF } from "./dimensions";
import { CapedFigure, DroidFigure, SnowHelmet } from "./Figurines";
import { BOOKS, useBookSpines } from "./useBookSpines";

const CARCASS = "#2b241e";
const BACK_PANEL = "#1b1712";

/** Typical tech-book block: 23cm tall, 19cm deep on the shelf. */
const BOOK_H = 0.23;
const BOOK_D = 0.19;
const BOOK_GAP = 0.004;

/** Filler books with no legible title, to stop the shelf looking curated. */
const FILLERS = [
  { color: "#3a3f4a", thickness: 0.03, height: 0.21 },
  { color: "#4a3b34", thickness: 0.038, height: 0.245 },
  { color: "#2f3b45", thickness: 0.026, height: 0.2 },
  { color: "#463a48", thickness: 0.033, height: 0.225 },
  { color: "#35443a", thickness: 0.029, height: 0.215 },
];

export function Bookshelf() {
  const spines = useBookSpines();

  /** Y of each bay's floor, measured from the shelf's base. */
  const bays = useMemo(() => {
    const inner = SHELF.height - SHELF.boardThickness * (SHELF.bays + 1);
    const bayH = inner / SHELF.bays;
    return Array.from({ length: SHELF.bays }, (_, i) => ({
      floorY: SHELF.boardThickness * (i + 1) + bayH * i,
      height: bayH,
    }));
  }, []);

  const innerW = SHELF.width - SHELF.boardThickness * 2;
  const leftEdge = -innerW / 2;

  return (
    <group position={[SHELF.x, -DESK.height, SHELF.z]}>
      {/*
       * Soft fill for the shelf.
       *
       * The desk's own lights all point at the desk — the screen bar aims down at
       * the surface and the screen faces away from here — so the shelf received
       * almost nothing but the dim room light and its contents were unreadable. Rather
       * than raise the room light (which would flatten the screen glow that
       * carries the whole scene), this is a local low-intensity lamp standing in
       * for room spill. Deliberately dim: the shelf should be legible background,
       * not a second focal point competing with the monitor.
       */}
      <pointLight
        position={[0.05, SHELF.height * 0.62, 0.5]}
        intensity={2.1}
        distance={2.4}
        decay={1.6}
        color="#ffe7c4"
      />

      {/* Carcass: two uprights, plus a board at the top, bottom and each bay */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[
            (side * (SHELF.width - SHELF.boardThickness)) / 2,
            SHELF.height / 2,
            0,
          ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[SHELF.boardThickness, SHELF.height, SHELF.depth]} />
          <meshStandardMaterial color={CARCASS} roughness={0.75} />
        </mesh>
      ))}

      {Array.from({ length: SHELF.bays + 1 }, (_, i) => {
        const inner = SHELF.height - SHELF.boardThickness * (SHELF.bays + 1);
        const bayH = inner / SHELF.bays;
        const y = SHELF.boardThickness / 2 + i * (bayH + SHELF.boardThickness);
        return (
          <mesh key={i} position={[0, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[innerW, SHELF.boardThickness, SHELF.depth]} />
            <meshStandardMaterial color={CARCASS} roughness={0.75} />
          </mesh>
        );
      })}

      {/* Back panel, inset so the boards read as sitting in front of it */}
      <mesh position={[0, SHELF.height / 2, -SHELF.depth / 2 + 0.008]} receiveShadow>
        <planeGeometry args={[innerW, SHELF.height - 0.02]} />
        <meshStandardMaterial color={BACK_PANEL} roughness={0.9} />
      </mesh>

      {/* --------------------------------------------- bay 2: the titled books */}
      {(() => {
        let cursor = leftEdge + 0.03;
        return BOOKS.map((book, i) => {
          const x = cursor + book.thickness / 2;
          cursor += book.thickness + BOOK_GAP;

          return (
            <mesh
              key={book.title}
              position={[x, bays[2].floorY + BOOK_H / 2, 0.004]}
              castShadow
            >
              <boxGeometry args={[book.thickness, BOOK_H, BOOK_D]} />
              {/* Six materials, one per box face. Only the +z face (index 4)
                  carries the spine artwork; the rest are plain board so the
                  title never smears across the top or sides. */}
              <meshStandardMaterial attach="material-0" color={book.color} roughness={0.8} />
              <meshStandardMaterial attach="material-1" color={book.color} roughness={0.8} />
              <meshStandardMaterial attach="material-2" color="#d9d2c4" roughness={0.95} />
              <meshStandardMaterial attach="material-3" color="#cdc6b8" roughness={0.95} />
              <meshStandardMaterial
                attach="material-4"
                map={spines[i]}
                roughness={0.72}
              />
              <meshStandardMaterial attach="material-5" color={book.color} roughness={0.8} />
            </mesh>
          );
        });
      })()}

      {/* ------------------------------------ bay 1: filler books and a flat stack */}
      {(() => {
        let cursor = leftEdge + 0.04;
        return FILLERS.map((f, i) => {
          const x = cursor + f.thickness / 2;
          cursor += f.thickness + BOOK_GAP;
          // The last one leans against its neighbour.
          const lean = i === FILLERS.length - 1 ? 0.16 : 0;

          return (
            <mesh
              key={`${f.color}${i}`}
              position={[x + lean * 0.4, bays[1].floorY + f.height / 2, 0.004]}
              rotation={[0, 0, lean]}
              castShadow
            >
              <boxGeometry args={[f.thickness, f.height, BOOK_D]} />
              <meshStandardMaterial color={f.color} roughness={0.82} />
            </mesh>
          );
        });
      })()}

      {/* Flat stack on the right of the same bay */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={`stack${i}`}
          position={[
            innerW / 2 - 0.14 + (i % 2) * 0.008,
            bays[1].floorY + 0.019 + i * 0.034,
            0.006,
          ]}
          rotation={[0, i * 0.06 - 0.06, 0]}
          castShadow
        >
          <boxGeometry args={[0.19, 0.032, BOOK_D * 0.94]} />
          <meshStandardMaterial
            color={["#3b3f49", "#4a3a33", "#2d3b42"][i]}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* ------------------------------------------- bay 3 (top): the collectibles */}
      <CapedFigure position={[leftEdge + 0.14, bays[3].floorY, 0.01]} />
      <DroidFigure position={[leftEdge + 0.32, bays[3].floorY, 0.01]} />

      {/* A couple of laid-down books as a plinth for a third object */}
      <mesh
        position={[innerW / 2 - 0.16, bays[3].floorY + 0.02, 0.006]}
        castShadow
      >
        <boxGeometry args={[0.2, 0.04, BOOK_D * 0.9]} />
        <meshStandardMaterial color="#33383f" roughness={0.85} />
      </mesh>

      {/* Snow helmet, sitting on top of the whole unit */}
      <SnowHelmet position={[0.08, SHELF.height + 0.004, 0.01]} />

      {/* --------------------------------------------- bay 0 (bottom): storage boxes */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.19, bays[0].floorY + 0.1, 0.004]}
          castShadow
        >
          <boxGeometry args={[0.34, 0.2, SHELF.depth * 0.82]} />
          <meshStandardMaterial color="#24211d" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
