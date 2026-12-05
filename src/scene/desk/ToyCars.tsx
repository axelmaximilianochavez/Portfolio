import { useMemo } from "react";
import { ExtrudeGeometry, Shape, type BufferGeometry } from "three";
import { CARS } from "./dimensions";
import { useFocusable } from "@/scene/useFocusable";

/**
 * Two die-cast toys on the desk: a low sports coupe and a boxy 4×4.
 *
 * Woven-by-Toyota route only, and an easter egg — click either one, nothing
 * advertises them.
 *
 * BUILT FROM EXTRUDED SIDE PROFILES, not stacked boxes.
 *
 * Stacked primitives were the first two attempts and both failed the same way: a
 * uniform-width rounded bar with a darker box on top has no bonnet, no windscreen
 * rake and no roofline, so it reads as a household appliance — the cream one was
 * indistinguishable from a printer. What identifies a car lives almost entirely in
 * its side view, so that is what's modelled: a 2D outline swept across the body's
 * width. It's the same fix that turned the snowboards from planks into snowboards.
 *
 * The bevel does real work as well. Die-cast toys have soft, thick edges from the
 * casting process; a hard-edged extrusion reads as folded card.
 *
 * Silhouettes only — no badging, no logos, no attempt at anyone's actual bodywork.
 * A long bonnet with a fast roofline says "sports coupe" and a tall slab with a
 * near-vertical screen says "4×4", which is as specific as this needs to be.
 */

const GLASS = "#171b24";
const TYRE = "#14161a";
const RIM = "#8f96a3";
const TRIM = "#2b303a";

/**
 * Sweeps a side outline across the car's width.
 *
 * The outline runs front-to-rear in metres with y=0 at the bottom of the body, and
 * the result is centred on the origin so a car's group position is its centre.
 * `bevelSize` expands the outline in-plane and `bevelThickness` adds to each end of
 * the sweep, so the depth is reduced up front to land on the requested width.
 */
function extrudeBody(
  outline: [number, number][],
  length: number,
  width: number,
): BufferGeometry {
  const bevel = 0.003;
  const depth = Math.max(0.001, width - bevel * 2);
  const shape = new Shape();

  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  for (const [x, y] of outline) shape.lineTo(x, y);
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    steps: 1,
  });

  geometry.translate(-length / 2, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function Wheels({
  radius,
  thickness,
  axleZ,
  spanX,
}: {
  radius: number;
  thickness: number;
  axleZ: number;
  spanX: number;
}) {
  return (
    <>
      {[-1, 1].map((side) =>
        [-1, 1].map((end) => (
          <group
            key={`${side}:${end}`}
            position={[end * spanX, radius, side * axleZ]}
            // CylinderGeometry runs along +Y, so the axle needs a quarter turn
            // about Z to point across the car.
            rotation={[0, 0, Math.PI / 2]}
          >
            <mesh castShadow>
              <cylinderGeometry args={[radius, radius, thickness, 14]} />
              <meshStandardMaterial color={TYRE} roughness={0.9} />
            </mesh>
            <mesh position={[0, side * (thickness / 2 + 0.0006), 0]}>
              <cylinderGeometry args={[radius * 0.58, radius * 0.58, 0.0012, 12]} />
              <meshStandardMaterial color={RIM} roughness={0.4} metalness={0.7} />
            </mesh>
          </group>
        )),
      )}
    </>
  );
}

/**
 * A flat decal on both flanks — window glass, or the sill cladding.
 *
 * Separate meshes because one extrusion can only carry one colour, and the dark
 * glass line under the roof is most of what stops a painted shell reading as a
 * solid lump of plastic. `side={2}` (DoubleSide) on the far flank, since a plane's
 * front face points +z and the left one is turned away.
 */
function Decal({
  x,
  y,
  w,
  h,
  width,
  colour,
  roughness,
  metalness = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  width: number;
  colour: string;
  roughness: number;
  metalness?: number;
}) {
  return (
    <>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[x, y, side * (width / 2 + 0.0005)]}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial
            color={colour}
            roughness={roughness}
            metalness={metalness}
            side={2}
          />
        </mesh>
      ))}
    </>
  );
}

/**
 * Long bonnet, steeply raked screen, roof peaking behind the midpoint, fastback
 * tail. Proportion matters more than detail here: a cabin that starts past halfway
 * is the strongest single cue for a rear-drive coupe.
 */
function SportsCar() {
  const c = CARS.sports;
  const L = c.length;

  const geometry = useMemo(
    () =>
      extrudeBody(
        [
          [L, 0.017], // tail
          [L * 0.88, 0.021], // boot lid
          [L * 0.69, 0.036], // roof, rear
          [L * 0.52, 0.038], // roof, front
          [L * 0.38, 0.021], // base of the windscreen
          [L * 0.2, 0.016], // bonnet
          [L * 0.04, 0.012], // nose
        ],
        L,
        c.width,
      ),
    [L, c.width],
  );

  return (
    <group position={[0, c.wheelRadius * 0.42, 0]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color={c.paint} roughness={0.3} metalness={0.3} />
      </mesh>

      <Decal
        x={L * 0.535 - L / 2}
        y={0.028}
        w={L * 0.31}
        h={0.014}
        width={c.width}
        colour={GLASS}
        roughness={0.15}
        metalness={0.45}
      />

      {/* Ducktail spoiler */}
      <mesh position={[L * 0.36 - L / 2, 0.023, 0]} castShadow>
        <boxGeometry args={[0.011, 0.0035, c.width * 0.9]} />
        <meshStandardMaterial color={TRIM} roughness={0.5} />
      </mesh>

      <Wheels
        radius={c.wheelRadius}
        thickness={0.011}
        axleZ={c.width / 2 - 0.002}
        spanX={L * 0.32}
      />
    </group>
  );
}

/** Flat bonnet, near-upright screen, long level roof, vertical tailgate. */
function Suv() {
  const c = CARS.suv;
  const L = c.length;

  const geometry = useMemo(
    () =>
      extrudeBody(
        [
          [L, 0.03], // tailgate, bottom
          [L * 0.97, 0.062], // tailgate, top
          [L * 0.42, 0.064], // roof, front
          [L * 0.33, 0.034], // base of the windscreen — steep, not raked
          [L * 0.05, 0.031], // bonnet
          [L * 0.01, 0.026], // nose
        ],
        L,
        c.width,
      ),
    [L, c.width],
  );

  return (
    <group position={[0, c.wheelRadius * 0.34, 0]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color={c.paint} roughness={0.4} metalness={0.15} />
      </mesh>

      <Decal
        x={L * 0.645 - L / 2}
        y={0.047}
        w={L * 0.59}
        h={0.022}
        width={c.width}
        colour={GLASS}
        roughness={0.15}
        metalness={0.45}
      />

      {/* Sill cladding: what a 4×4 has, and what breaks up an otherwise very tall
          painted flank. */}
      <Decal
        x={0}
        y={0.008}
        w={L * 0.92}
        h={0.011}
        width={c.width}
        colour={TRIM}
        roughness={0.8}
      />

      {/*
        Roof rails, spanning the ROOF rather than being centred on the body.

        The profile puts the roof between x = L*0.42 and L*0.97, which in
        origin-centred coordinates is -0.015 to +0.089 — so rails centred on the body
        overhang the windscreen by nearly 3cm and appear to float in front of the car.
      */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[L * 0.2, 0.0665, side * c.width * 0.34]} castShadow>
          <boxGeometry args={[L * 0.5, 0.0035, 0.004]} />
          <meshStandardMaterial color={TRIM} roughness={0.6} />
        </mesh>
      ))}

      <Wheels
        radius={c.wheelRadius}
        thickness={0.013}
        axleZ={c.width / 2 - 0.001}
        spanX={L * 0.31}
      />
    </group>
  );
}

export function ToyCars() {
  const focus = useFocusable("cars");

  return (
    <group {...focus}>
      <group position={[CARS.suv.x, 0, CARS.suv.z]} rotation={[0, CARS.suv.yaw, 0]}>
        <Suv />
      </group>
      <group position={[CARS.sports.x, 0, CARS.sports.z]} rotation={[0, CARS.sports.yaw, 0]}>
        <SportsCar />
      </group>

      {/*
        One hit volume covering both, so either car focuses the pair.

        0.16 deep, not 0.19: the cars' combined footprint spans z -0.252..-0.108, so
        0.16 covers them with room to spare while stopping short of the dev board's
        own hit box in front. Two adjacent easter eggs whose hit volumes overlap
        means whichever the raycast reaches first wins, and clicks land on the wrong
        one — which is exactly what happened at 0.19.
      */}
      <mesh
        visible={false}
        position={[(CARS.suv.x + CARS.sports.x) / 2, 0.04, (CARS.suv.z + CARS.sports.z) / 2]}
      >
        <boxGeometry args={[0.42, 0.09, 0.16]} />
      </mesh>
    </group>
  );
}
