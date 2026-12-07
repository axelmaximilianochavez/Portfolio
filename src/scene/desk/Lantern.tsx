import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type MeshStandardMaterial, type PointLight } from "three";
import { findEgg } from "@/store/eggs";
import { lite } from "@/scene/quality";
import { DESK, LANTERN } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { lights, toggleLights } from "./lights";
import { useCanvasTexture } from "./useCanvasTexture";

/** Shade glow with the lights on. Above 1, so desktop bloom catches it. */
const GLOW = 2;
/** Strength of the warm light it throws on the corner. */
const LIGHT = 4.5;
const PAPER = new Color("#f2e3c9");

/** White paper with soft dark rings: the hoops inside a paper lantern. */
function drawRibs(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(60, 40, 20, 0.35)";
  const rings = 11;
  for (let i = 1; i < rings; i++) ctx.fillRect(0, Math.round((i * h) / rings) - 1, w, 2);
}

/**
 * Paper lantern floor lamp in the corner. It is the warm light for the left
 * side of the room, so that side feels lit by something you can see.
 *
 * It is a room light: it follows the light switch, and clicking it flips the
 * switch too. The light itself is desktop only; phones never see this corner.
 */
export function Lantern() {
  const ribs = useCanvasTexture(8, 256, drawRibs);
  const shade = useRef<MeshStandardMaterial>(null);
  const light = useRef<PointLight>(null);
  const { height, radius, stretch } = LANTERN;

  useEffect(() => resetHover, []);

  useFrame(() => {
    if (shade.current) {
      shade.current.emissiveIntensity = GLOW * lights.level;
      // Fog doesn't touch the shade, so dim the paper too, or it stays bright in the dark.
      shade.current.color.copy(PAPER).multiplyScalar(0.25 + 0.75 * lights.level);
    }
    if (light.current) light.current.intensity = LIGHT * lights.level;
  });

  return (
    <group
      position={[LANTERN.x, -DESK.height, LANTERN.z]}
      onClick={(event) => {
        event.stopPropagation();
        toggleLights();
        findEgg("lights");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {/* Round base and a thin rod up into the shade */}
      <mesh position={[0, 0.008, 0]}>
        <cylinderGeometry args={[0.11, 0.12, 0.016, 24]} />
        <meshStandardMaterial color="#1a1a1d" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.007, 0.007, height, 8]} />
        <meshStandardMaterial color="#1a1a1d" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* Paper shade */}
      <mesh position={[0, height, 0]} scale={[1, stretch, 1]}>
        <sphereGeometry args={[radius, 32, 20]} />
        <meshStandardMaterial
          ref={shade}
          color={PAPER}
          map={ribs}
          emissive="#ffa24a"
          emissiveMap={ribs}
          emissiveIntensity={GLOW}
          roughness={0.95}
          // A lamp still glows through haze, so the fog doesn't grey it out.
          fog={false}
        />
      </mesh>

      {!lite && (
        <pointLight
          ref={light}
          position={[0, height, 0.05]}
          intensity={LIGHT}
          distance={3.5}
          decay={1.5}
          color="#ffb46b"
        />
      )}
    </group>
  );
}
