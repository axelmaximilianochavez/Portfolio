import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  BufferGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
  type Group,
} from "three";
import { findEgg } from "@/store/eggs";
import { isReducedMotion } from "@/scene/quality";
import { Amp } from "./Amp";
import { Limb } from "./Capsule";
import { DESK, GUITAR, RUG } from "./dimensions";
import { strum } from "./guitarSound";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { RoundedBox } from "./RoundedBox";
import { useCanvasTexture } from "./useCanvasTexture";

const { bodyLength: TIP, bodyDepth: D, neckJoint, neckLength, lean, restY } = GUITAR;
/** Half-width of the body at its widest. The top texture spans this. */
const HALF = 0.165;
/** Front of the body (the top), in the guitar's own frame. */
const TOP = D / 2 + 0.004;
const NUT_Y = neckJoint + neckLength;
/** Output jack on the rim of the lower bout, on the high string side (toward the amp). */
const JACK = [0.172, 0.13] as const;
const WOBBLE_TIME = 0.8;
const STAND = "#16171a";
const MAPLE = "#c99b62";
const CHROME = { color: "#d4d0c8", roughness: 0.4, metalness: 0.85 } as const;

/* ---------------------------------------------------------------- shape */

/**
 * Double cutaway body, bottom centre at the origin and the neck up +y, seen
 * from the front. Right handed: the long horn and the low strings are on -x.
 * Drawn as a smooth curve through these.
 */
const OUTLINE = [
  [0, 0], [-0.09, 0.01], [-0.148, 0.055], [-0.163, 0.13], [-0.15, 0.19], [-0.128, 0.235],
  [-0.13, 0.28], [-0.142, 0.33], [-0.138, 0.385], [-0.118, 0.43], [-0.095, 0.452], [-0.078, 0.44],
  [-0.068, 0.405], [-0.05, 0.36], [-0.03, 0.34],
  [0.03, 0.34], [0.05, 0.355], [0.07, 0.385], [0.088, 0.415], [0.11, 0.41],
  [0.135, 0.37], [0.142, 0.32], [0.128, 0.265], [0.13, 0.225], [0.155, 0.17],
  [0.163, 0.11], [0.145, 0.045], [0.09, 0.008],
] as const;

/** Pickguard, in the same frame. It wraps the pickups and the knobs. */
const PICKGUARD = [
  [-0.03, 0.34], [-0.05, 0.36], [-0.075, 0.405], [-0.095, 0.41], [-0.115, 0.38], [-0.125, 0.33],
  [-0.115, 0.28], [-0.09, 0.22], [-0.05, 0.155], [0.01, 0.135], [0.04, 0.12], [0.08, 0.06],
  [0.11, 0.05], [0.135, 0.08], [0.14, 0.14], [0.12, 0.22], [0.118, 0.27], [0.125, 0.32],
  [0.115, 0.36], [0.09, 0.39], [0.07, 0.375], [0.05, 0.35], [0.03, 0.34],
] as const;

const KNOBS = [
  [0.065, 0.135],
  [0.085, 0.108],
  [0.104, 0.081],
] as const;

function bodyOutline() {
  const curve = new CatmullRomCurve3(
    OUTLINE.map(([x, y]) => new Vector3(x, y, 0)),
    true,
    "centripetal",
  );
  return new Shape(curve.getPoints(140).map((p) => new Vector2(p.x, p.y)));
}

/** The solid body, plus a flat copy of the outline for the printed top. */
function useBody() {
  const body = useMemo(() => {
    const outline = bodyOutline();
    const shell = new ExtrudeGeometry(outline, {
      depth: D,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 2,
    });
    shell.translate(0, 0, -D / 2);

    // Map the top texture over the body exactly once.
    const top = new ShapeGeometry(outline);
    const pos = top.attributes.position;
    const uv = top.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + HALF) / (2 * HALF), pos.getY(i) / TIP);
    }
    return { shell, top };
  }, []);

  useEffect(
    () => () => {
      body.shell.dispose();
      body.top.dispose();
    },
    [body],
  );
  return body;
}

/** Height of the tuning post for string i (0 = low E, closest to the nut). */
const postY = (i: number) => NUT_Y + 0.03 + i * 0.025;

/** Six strings from the bridge to the nut, then on to the tuners, as one line draw. */
function useStrings() {
  const geometry = useMemo(() => {
    const points: number[] = [];
    for (let i = 0; i < 6; i++) {
      const f = i / 5 - 0.5;
      points.push(f * 0.052, 0.128, TOP + 0.008, f * 0.036, NUT_Y, TOP + 0.013);
      points.push(f * 0.036, NUT_Y, TOP + 0.013, -0.024, postY(i), TOP + 0.012);
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(points, 3));
    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/* ---------------------------------------------------------------- frames */

/** Guitar frame to the stand's frame: the guitar sits in the cradle, leaning back. */
function onStand(x: number, y: number, z: number): [number, number, number] {
  return [x, restY + y * Math.cos(lean) + z * Math.sin(lean), 0.03 - y * Math.sin(lean) + z * Math.cos(lean)];
}

/** Stand frame to the room's frame. */
function toRoom([x, y, z]: [number, number, number]): Vector3 {
  return new Vector3(x, y, z)
    .applyAxisAngle(new Vector3(0, 1, 0), GUITAR.yaw)
    .add(new Vector3(GUITAR.x, -DESK.height, GUITAR.z));
}

/** The guitar's end of the amp cable: out of the jack and down onto the rug. */
const CABLE_START = [
  toRoom(onStand(JACK[0], JACK[1], 0)),
  toRoom(onStand(JACK[0] + 0.04, JACK[1] - 0.02, 0.005)),
  toRoom([0.25, 0.04, 0.07]),
  toRoom([0.28, RUG.thickness + 0.005, 0.12]),
];

/* -------------------------------------------------------------- texture */

/** Sunburst top with a cream pickguard and three pickups. */
function drawTop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Body metres to canvas pixels. The canvas runs down, so flip y.
  const at = (x: number, y: number) => [((x + HALF) / (2 * HALF)) * w, (1 - y / TIP) * h] as const;
  const metre = w / (2 * HALF);

  const [cx, cy] = at(0, 0.17);
  const burst = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.24 * metre);
  burst.addColorStop(0, "#eaa84c");
  burst.addColorStop(0.5, "#b4561f");
  burst.addColorStop(0.82, "#4a1e0c");
  burst.addColorStop(1, "#1e0c05");
  ctx.fillStyle = burst;
  ctx.fillRect(0, 0, w, h);

  // Smooth closed path through the pickguard points (curves through midpoints).
  const pts = PICKGUARD.map(([x, y]) => at(x, y));
  const mid = (a: readonly number[], b: readonly number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ctx.beginPath();
  const start = mid(pts[pts.length - 1], pts[0]);
  ctx.moveTo(start[0], start[1]);
  pts.forEach((p, i) => {
    const m = mid(p, pts[(i + 1) % pts.length]);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  });
  ctx.fillStyle = "#ece5d6";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Pickups: neck, middle, and a slanted one by the bridge.
  for (const [y, turn] of [
    [0.305, 0],
    [0.245, 0],
    [0.18, 0.14],
  ]) {
    const [px, py] = at(0, y);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(turn);
    ctx.fillStyle = "#f4eedf";
    ctx.beginPath();
    ctx.roundRect(-0.036 * metre, -0.009 * metre, 0.072 * metre, 0.018 * metre, 0.008 * metre);
    ctx.fill();
    ctx.fillStyle = "#9b978e";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc((i / 5 - 0.5) * 0.05 * metre, 0, 0.0022 * metre, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------- guitar */

/**
 * Electric guitar on a floor stand, wired to a small amp on the rug.
 *
 * Click the guitar or the amp to strum: each click plays the next chord, the
 * guitar wobbles a little and the amp's light flares.
 */
export function Guitar() {
  const { shell, top } = useBody();
  const strings = useStrings();
  const face = useCanvasTexture(256, 350, drawTop);
  const tilt = useRef<Group>(null);
  const struck = useRef(-Infinity);

  useEffect(() => resetHover, []);

  useFrame(() => {
    if (!tilt.current) return;
    const t = performance.now() / 1000 - struck.current;
    const still = t > WOBBLE_TIME || isReducedMotion();
    tilt.current.rotation.z = still ? 0 : Math.sin(t * 22) * 0.025 * (1 - t / WOBBLE_TIME);
  });

  const play = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    strum();
    struck.current = performance.now() / 1000;
    findEgg("guitar");
  };

  // Stand: a cradle in front of the body, and a yoke behind the neck.
  const cradleY = restY - 0.01;
  const cradleZ = 0.03 + TOP + 0.008;
  const yoke = onStand(0, neckJoint + 0.22, TOP - 0.022);

  return (
    <group
      onClick={play}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      <group position={[GUITAR.x, -DESK.height, GUITAR.z]} rotation={[0, GUITAR.yaw, 0]}>
        <Limb from={[-0.12, cradleY, cradleZ]} to={[0.12, cradleY, cradleZ]} radius={0.006} color={STAND} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Limb from={[side * 0.12, cradleY, cradleZ]} to={[side * 0.12, restY + 0.05, cradleZ + 0.008]} radius={0.006} color={STAND} />
            <Limb from={[side * 0.12, cradleY, cradleZ]} to={[side * 0.16, 0.006, 0.15]} radius={0.006} color={STAND} />
          </group>
        ))}
        <Limb from={[0, 0.006, 0.12]} to={[0, 0.006, -0.2]} radius={0.006} color={STAND} />
        <Limb from={[0, 0.006, -0.2]} to={yoke} radius={0.006} color={STAND} />
        <Limb from={[-0.035, yoke[1], yoke[2]]} to={[0.035, yoke[1], yoke[2]]} radius={0.005} color={STAND} />

        {/* The guitar, leaning back on the stand */}
        <group position={[0, restY, 0.03]} rotation={[-lean, 0, 0]}>
          <group ref={tilt}>
            <mesh geometry={shell}>
              <meshStandardMaterial color="#2a1208" roughness={0.3} />
            </mesh>
            <mesh geometry={top} position={[0, 0, TOP + 0.0005]}>
              <meshStandardMaterial map={face} roughness={0.25} />
            </mesh>

            {/* Bridge, the three knobs, and the output jack on the rim */}
            <mesh position={[0, 0.118, TOP + 0.003]}>
              <boxGeometry args={[0.07, 0.04, 0.005]} />
              <meshStandardMaterial {...CHROME} />
            </mesh>
            {KNOBS.map(([x, y]) => (
              <mesh key={y} position={[x, y, TOP + 0.006]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.008, 0.009, 0.011, 12]} />
                <meshStandardMaterial color="#efe8d8" roughness={0.4} />
              </mesh>
            ))}
            <mesh position={[JACK[0] - 0.004, JACK[1], 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.009, 0.009, 0.008, 12]} />
              <meshStandardMaterial {...CHROME} />
            </mesh>

            {/* Maple neck with a dark fretboard, running up from the body */}
            <mesh position={[0, (neckJoint - 0.03 + NUT_Y) / 2, TOP - 0.006]}>
              <boxGeometry args={[0.05, NUT_Y - neckJoint + 0.03, 0.02]} />
              <meshStandardMaterial color={MAPLE} roughness={0.5} />
            </mesh>
            <mesh position={[0, (neckJoint - 0.015 + NUT_Y) / 2, TOP + 0.007]}>
              <boxGeometry args={[0.05, NUT_Y - neckJoint + 0.015, 0.006]} />
              <meshStandardMaterial color="#24160d" roughness={0.6} />
            </mesh>
            <mesh position={[0, NUT_Y, TOP + 0.011]}>
              <boxGeometry args={[0.046, 0.005, 0.008]} />
              <meshStandardMaterial color="#e8e0cc" roughness={0.4} />
            </mesh>

            {/* Headstock with six tuners in a row on the low string side */}
            <RoundedBox args={[0.075, 0.18, 0.014]} radius={0.006} smoothness={2} position={[-0.012, NUT_Y + 0.094, TOP - 0.003]}>
              <meshStandardMaterial color={MAPLE} roughness={0.45} />
            </RoundedBox>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <group key={i}>
                <mesh position={[-0.024, postY(i), TOP + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.003, 0.003, 0.012, 6]} />
                  <meshStandardMaterial {...CHROME} />
                </mesh>
                <mesh position={[-0.058, postY(i), TOP - 0.003]}>
                  <boxGeometry args={[0.016, 0.01, 0.004]} />
                  <meshStandardMaterial {...CHROME} />
                </mesh>
              </group>
            ))}

            {/* Not clickable: three hits lines from up to 1m away, which would steal
                clicks meant for the lantern. The hit box below covers the guitar. */}
            <lineSegments geometry={strings} raycast={() => null}>
              <lineBasicMaterial color="#d8d0bf" />
            </lineSegments>

            {/* Bigger invisible hit area: the guitar is thin from most angles. */}
            <mesh position={[0, (NUT_Y + 0.18) / 2, 0]} visible={false}>
              <boxGeometry args={[0.36, NUT_Y + 0.22, 0.12]} />
            </mesh>
          </group>
        </group>
      </group>

      <Amp struck={struck} cableFrom={CABLE_START} />
    </group>
  );
}
