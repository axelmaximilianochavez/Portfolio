import { RoundedBox } from "@react-three/drei";
import { DESK, KEYPAD } from "./dimensions";

const TOP = "#3b322b";
const FRAME = "#14151a";
const METAL = "#1a1d23";

/**
 * Sit-stand desk: two telescoping leg columns on T-feet, joined by a frame
 * crossbar, with the height-adjust keypad under the near-right corner.
 *
 * The columns are drawn as three nested segments rather than one tall box, so
 * the desk reads as motorised rather than as a fixed-height table. Segment
 * heights are derived from DESK.height, which means raising the desk extends
 * the columns instead of stretching a single leg.
 */
function Column({ x }: { x: number }) {
  const clear = DESK.height - DESK.thickness;
  /** Each segment overlaps the one below, so they sum to more than `clear`. */
  const overlap = 0.06;
  const segH = (clear + overlap * 2) / 3;

  return (
    <group position={[x, 0, 0]}>
      {DESK.columnSizes.map((size, i) => {
        // i = 0 is the widest, sitting on the foot; i = 2 is the narrowest,
        // tucked up under the desktop.
        const bottom = -DESK.height + DESK.footHeight + i * (segH - overlap);

        return (
          <mesh key={size} position={[0, bottom + segH / 2, 0]} castShadow>
            <boxGeometry args={[size, segH, size]} />
            <meshStandardMaterial
              color={FRAME}
              roughness={0.5}
              metalness={0.45}
            />
          </mesh>
        );
      })}

      {/* T-foot, running front-to-back */}
      <mesh
        position={[0, -DESK.height + DESK.footHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[DESK.footWidth, DESK.footHeight, DESK.footLength]} />
        <meshStandardMaterial color={FRAME} roughness={0.5} metalness={0.45} />
      </mesh>
    </group>
  );
}

/**
 * The height-adjust controller. Up/down plus four presets and a readout —
 * the readout is emissive so it catches the bloom pass like the other displays.
 */
function Keypad() {
  const y = -DESK.thickness - KEYPAD.height / 2;
  const z = DESK.depth / 2 - KEYPAD.depth / 2 - 0.01;

  return (
    <group position={[KEYPAD.x, y, z]}>
      <RoundedBox
        args={[KEYPAD.width, KEYPAD.height, KEYPAD.depth]}
        radius={0.006}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color={METAL} roughness={0.45} metalness={0.4} />
      </RoundedBox>

      {/* Height readout, facing the person */}
      <mesh position={[-0.04, 0.001, KEYPAD.depth / 2 + 0.001]}>
        <planeGeometry args={[0.032, 0.014]} />
        <meshBasicMaterial color={[0.4, 2.4, 2.6]} />
      </mesh>

      {/* Up / down rocker */}
      {[0.014, -0.014].map((dy) => (
        <mesh key={dy} position={[0.0, dy, KEYPAD.depth / 2 + 0.0005]}>
          <planeGeometry args={[0.014, 0.01]} />
          <meshStandardMaterial color="#3a4048" roughness={0.6} />
        </mesh>
      ))}

      {/* Four memory presets */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          position={[0.026 + (i % 2) * 0.016, i < 2 ? 0.012 : -0.012, KEYPAD.depth / 2 + 0.0005]}
        >
          <planeGeometry args={[0.011, 0.011]} />
          <meshStandardMaterial color="#2e343c" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function Desk() {
  return (
    <group>
      {/* Desktop */}
      <mesh position={[0, -DESK.thickness / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[DESK.width, DESK.thickness, DESK.depth]} />
        <meshStandardMaterial color={TOP} roughness={0.7} metalness={0.05} />
      </mesh>

      <Column x={-DESK.columnX} />
      <Column x={DESK.columnX} />

      {/* Frame crossbar joining the columns */}
      <mesh position={[0, DESK.crossbarY, 0]} castShadow>
        <boxGeometry args={[DESK.columnX * 2, 0.05, 0.05]} />
        <meshStandardMaterial color={FRAME} roughness={0.5} metalness={0.45} />
      </mesh>

      {/* Under-top rails the columns bolt into */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * DESK.columnX, -DESK.thickness - 0.018, 0]}
          castShadow
        >
          <boxGeometry args={[0.16, 0.03, DESK.depth * 0.72]} />
          <meshStandardMaterial color={FRAME} roughness={0.5} metalness={0.45} />
        </mesh>
      ))}

      <Keypad />
    </group>
  );
}
