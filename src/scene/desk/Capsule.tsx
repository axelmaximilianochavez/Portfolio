import { useMemo } from "react";
import { Quaternion, Vector3 } from "three";

/**
 * A capsule spanning two points, drawn relative to a parent joint sitting at
 * `from`. CapsuleGeometry is built along +Y, so the direction is applied as a
 * rotation from that axis, and `length` is the middle section only — the caps add
 * `radius` at each end.
 */
export function Bone({
  from,
  to,
  radius,
  color,
}: {
  from: Vector3;
  to: Vector3;
  radius: number;
  color: string;
}) {
  const { mid, quaternion, span } = useMemo(() => {
    const dir = new Vector3().subVectors(to, from);
    return {
      span: dir.length(),
      mid: dir.clone().multiplyScalar(0.5),
      quaternion: new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        dir.clone().normalize(),
      ),
    };
  }, [from, to]);

  return (
    <mesh position={mid} quaternion={quaternion} castShadow>
      <capsuleGeometry args={[radius, Math.max(0.001, span - radius * 2), 6, 14]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

/** A capsule between two fixed points: the arm that never moves, the guitar stand. */
export function Limb({
  from,
  to,
  radius,
  color,
}: {
  from: [number, number, number];
  to: [number, number, number];
  radius: number;
  color: string;
}) {
  // Memoised on the numbers, not on the tuples: a fresh array literal at the call
  // site changes identity every render, which would rebuild the capsule geometry
  // each time.
  const [fx, fy, fz] = from;
  const [tx, ty, tz] = to;
  const a = useMemo(() => new Vector3(fx, fy, fz), [fx, fy, fz]);
  const b = useMemo(() => new Vector3(tx, ty, tz), [tx, ty, tz]);

  return (
    <group position={a}>
      <Bone from={a} to={b} radius={radius} color={color} />
    </group>
  );
}
