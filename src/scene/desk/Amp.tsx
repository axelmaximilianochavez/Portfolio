import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { CatmullRomCurve3, TubeGeometry, Vector3, type Group, type MeshStandardMaterial } from "three";
import { isReducedMotion } from "@/scene/quality";
import { AMP, DESK, RUG } from "./dimensions";
import { RoundedBox } from "./RoundedBox";

const { width: W, height: H, depth: DEPTH } = AMP;
/** Floor level under the amp: it stands on the rug. */
const FLOOR = -DESK.height + RUG.thickness;
/** Height of the control strip along the top of the front. */
const STRIP = 0.045;
const STRIP_Y = H - 0.012 - STRIP / 2;
const FRONT = DEPTH / 2 + 0.001;
/** Input jack, at the guitar's end of the control strip. */
const JACK_X = -W / 2 + 0.035;
const KNOBS = [-0.055, -0.015, 0.025, 0.065];
const GLOW = 1.2;
const PULSE_TIME = 0.6;

/**
 * The guitar cable: from the guitar's end (given in the room's frame), across
 * the rug, and up into the amp's input jack.
 */
function useCable(from: Vector3[]) {
  const geometry = useMemo(() => {
    const up = new Vector3(0, 1, 0);
    const base = new Vector3(AMP.x, FLOOR, AMP.z);
    const ampEnd = [
      [JACK_X - 0.07, 0.005, FRONT + 0.06],
      [JACK_X - 0.012, 0.03, FRONT + 0.05],
      [JACK_X, STRIP_Y * 0.55, FRONT + 0.045],
      [JACK_X, STRIP_Y, FRONT + 0.03],
      [JACK_X, STRIP_Y, FRONT + 0.008],
    ].map(([x, y, z]) => new Vector3(x, y, z).applyAxisAngle(up, AMP.yaw).add(base));
    const curve = new CatmullRomCurve3([...from, ...ampEnd], false, "centripetal");
    return new TubeGeometry(curve, 64, 0.0045, 6, false);
  }, [from]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/**
 * Small practice amp, wired to the guitar. Its light flares and the box gives
 * a small kick each time the guitar is strummed.
 */
export function Amp({ struck, cableFrom }: { struck: RefObject<number>; cableFrom: Vector3[] }) {
  const cable = useCable(cableFrom);
  const box = useRef<Group>(null);
  const light = useRef<MeshStandardMaterial>(null);

  useFrame(() => {
    const t = performance.now() / 1000 - struck.current;
    const hit = t < PULSE_TIME ? 1 - t / PULSE_TIME : 0;
    if (light.current) light.current.emissiveIntensity = GLOW + hit * 4;
    box.current?.scale.setScalar(isReducedMotion() ? 1 : 1 + hit * hit * 0.025);
  });

  return (
    <>
      <mesh geometry={cable}>
        <meshStandardMaterial color="#121212" roughness={0.6} />
      </mesh>
      <group position={[AMP.x, FLOOR, AMP.z]} rotation={[0, AMP.yaw, 0]}>
        {/* Origin at the bottom, so the kick grows up from the floor */}
        <group ref={box}>
          <RoundedBox args={[W, H, DEPTH]} radius={0.012} smoothness={3} position={[0, H / 2, 0]}>
            <meshStandardMaterial color="#1c1a19" roughness={0.8} />
          </RoundedBox>

          {/* Speaker cloth, below the controls */}
          <mesh position={[0, (STRIP_Y - STRIP / 2) / 2 + 0.008, FRONT]}>
            <planeGeometry args={[W - 0.04, STRIP_Y - STRIP / 2 - 0.03]} />
            <meshStandardMaterial color="#5b4d41" roughness={1} />
          </mesh>

          {/* Control strip: input jack, four knobs and the power light */}
          <mesh position={[0, STRIP_Y, FRONT]}>
            <planeGeometry args={[W - 0.03, STRIP]} />
            <meshStandardMaterial color="#9a958c" roughness={0.35} metalness={0.7} />
          </mesh>
          <mesh position={[JACK_X, STRIP_Y, FRONT + 0.004]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.008, 12]} />
            <meshStandardMaterial color="#cfcac0" roughness={0.25} metalness={0.9} />
          </mesh>
          {KNOBS.map((x) => (
            <mesh key={x} position={[x, STRIP_Y, FRONT + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.01, 0.014, 14]} />
              <meshStandardMaterial color="#141416" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[W / 2 - 0.035, STRIP_Y, FRONT + 0.003]}>
            <sphereGeometry args={[0.007, 12, 8]} />
            {/* fog off: a small light still shows through haze */}
            <meshStandardMaterial
              ref={light}
              color="#3a0d05"
              emissive="#ff4a1c"
              emissiveIntensity={GLOW}
              fog={false}
            />
          </mesh>

          {/* Carry handle on top */}
          <mesh position={[0, H + 0.006, 0]}>
            <boxGeometry args={[0.11, 0.012, 0.024]} />
            <meshStandardMaterial color="#121212" roughness={0.6} />
          </mesh>
        </group>
      </group>
    </>
  );
}
