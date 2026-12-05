import { useMemo } from "react";
import { CatmullRomCurve3, Color, TubeGeometry, Vector3 } from "three";
import { PI_BOARD } from "./dimensions";
import { useFocusable } from "@/scene/useFocusable";

/**
 * A single-board computer with a CAN interface board stacked on top, wired toward
 * the desk edge — the bench rig for talking to a vehicle bus.
 *
 * Woven-by-Toyota route only, and an easter egg like the cars.
 *
 * Built from the details that actually identify one of these at a glance: a green
 * PCB, a black SoC square, the silver port cluster along one edge, the 40-pin
 * header, and a second smaller board on standoffs above it with a D-sub connector
 * and a screw terminal. No logos or silkscreen — at 8.5cm on a desk those would be
 * sub-pixel anyway, and the silhouette is what does the work.
 */

const PCB = "#1f6647";
const PCB_TOP = "#24734f";
const CHIP = "#111318";
const METAL = "#9aa1ad";
const HEADER = "#16181d";
const TERMINAL = "#2f6fd0";

export function DevBoard() {
  const focus = useFocusable("pi");
  const b = PI_BOARD;

  /**
   * The bus cable. A tube along a spline rather than a straight cylinder, because
   * the one thing a real bench cable never is, is straight — and the sag is what
   * stops this reading as a plastic rod glued to a connector.
   */
  const cable = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(b.width / 2 - 0.004, b.hatY + 0.008, 0),
      new Vector3(b.width / 2 + 0.045, b.hatY + 0.004, 0.02),
      new Vector3(b.width / 2 + 0.1, 0.006, 0.055),
      new Vector3(b.width / 2 + 0.14, 0.004, 0.105),
    ]);
    return new TubeGeometry(curve, 24, 0.0035, 8, false);
  }, [b.width, b.hatY]);

  return (
    <group position={[b.x, 0, b.z]} rotation={[0, b.yaw, 0]} {...focus}>
      {/* Base board */}
      <mesh position={[0, 0.0022, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.width, 0.0022, b.depth]} />
        <meshStandardMaterial color={PCB} roughness={0.75} />
      </mesh>

      {/* SoC */}
      <mesh position={[-0.008, 0.0045, 0.004]} castShadow>
        <boxGeometry args={[0.014, 0.0022, 0.014]} />
        <meshStandardMaterial color={CHIP} roughness={0.4} metalness={0.3} />
      </mesh>

      {/* Port cluster along the near long edge: two USB pairs and the ethernet
          jack, which is the most recognisable edge of the board. */}
      {[-0.026, -0.004, 0.024].map((x, i) => (
        <mesh key={x} position={[x, 0.0075, b.depth / 2 - 0.007]} castShadow>
          <boxGeometry args={[i === 2 ? 0.016 : 0.019, 0.009, 0.015]} />
          <meshStandardMaterial color={METAL} roughness={0.35} metalness={0.8} />
        </mesh>
      ))}

      {/* 40-pin header along the far edge */}
      <mesh position={[0.002, 0.0055, -b.depth / 2 + 0.005]} castShadow>
        <boxGeometry args={[0.052, 0.0045, 0.005]} />
        <meshStandardMaterial color={HEADER} roughness={0.6} />
      </mesh>

      {/* Standoffs */}
      {[
        [-b.width / 2 + 0.005, -b.depth / 2 + 0.005],
        [-b.width / 2 + 0.005, b.depth / 2 - 0.005],
        [b.width / 2 - 0.012, -b.depth / 2 + 0.005],
        [b.width / 2 - 0.012, b.depth / 2 - 0.005],
      ].map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, b.hatY / 2, z]}>
          <cylinderGeometry args={[0.0015, 0.0015, b.hatY, 6]} />
          <meshStandardMaterial color={METAL} roughness={0.5} metalness={0.6} />
        </mesh>
      ))}

      {/* The CAN board, stacked */}
      <mesh position={[0, b.hatY, 0]} castShadow>
        <boxGeometry args={[b.width * 0.78, 0.002, b.depth]} />
        <meshStandardMaterial color={PCB_TOP} roughness={0.75} />
      </mesh>

      {/* D-sub connector on its outer edge — the physical tell that this board
          talks to a bus rather than being a plain expansion card. */}
      <mesh position={[b.width * 0.33, b.hatY + 0.006, 0]} castShadow>
        <boxGeometry args={[0.012, 0.011, 0.03]} />
        <meshStandardMaterial color={METAL} roughness={0.3} metalness={0.85} />
      </mesh>

      {/* Screw terminal, the usual alternative wiring point. */}
      <mesh position={[-b.width * 0.22, b.hatY + 0.004, 0.012]} castShadow>
        <boxGeometry args={[0.016, 0.007, 0.008]} />
        <meshStandardMaterial color={TERMINAL} roughness={0.6} />
      </mesh>

      {/* Status LEDs. Emissive past 1 so the bloom pass catches them — two tiny
          lit dots are what make the rig look powered rather than shelved. */}
      {[
        { x: -b.width * 0.36, colour: new Color(0.4, 2.6, 0.9) },
        { x: -b.width * 0.31, colour: new Color(2.6, 1.1, 0.3) },
      ].map(({ x, colour }) => (
        <mesh key={x} position={[x, b.hatY + 0.0025, -0.014]}>
          <boxGeometry args={[0.0022, 0.0012, 0.0022]} />
          <meshBasicMaterial color={colour} toneMapped={false} />
        </mesh>
      ))}

      <mesh geometry={cable} castShadow>
        <meshStandardMaterial color="#1a1d23" roughness={0.85} />
      </mesh>

      {/*
        Hit volume — the board is 8.5 × 5.6cm and only ~3cm tall, so it needs
        padding, but not much: the first version was 5cm wider than the board on
        each axis and reached into the toy cars' own hit box, stealing clicks meant
        for them. Adjacent easter eggs have to keep their hands to themselves.
      */}
      <mesh visible={false} position={[0, 0.018, 0]}>
        <boxGeometry args={[b.width + 0.02, 0.05, b.depth + 0.014]} />
      </mesh>
    </group>
  );
}
