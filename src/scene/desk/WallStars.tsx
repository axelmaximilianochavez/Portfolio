import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  type PointsMaterial,
} from "three";
import { DESK, ROOM } from "./dimensions";
import { lite, useReducedMotion } from "../quality";

/** Small seeded random, so the stars are in the same place every visit. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Soft round dot, so points are not drawn as squares. */
function dotTexture() {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

/** One layer of stars. Two layers twinkle out of step. */
function makeLayer(count: number, seed: number) {
  const rand = random(seed);
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < count; i++) {
    positions.push(
      (rand() - 0.5) * 9,
      -DESK.height + 0.15 + rand() * 3.2,
      ROOM.wallZ + 0.02,
    );
    // Mostly white, some pale blue.
    const blue = rand() < 0.35;
    colors.push(blue ? 0.7 : 1, blue ? 0.85 : 1, 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

/**
 * Stars on the back wall, like a star projector lamp. Holocron Archive
 * project only.
 */
export function WallStars() {
  const still = useReducedMotion();
  const a = useRef<PointsMaterial>(null);
  const b = useRef<PointsMaterial>(null);

  const { layers, dot } = useMemo(() => {
    const count = lite ? 220 : 450;
    return { layers: [makeLayer(count, 7), makeLayer(count, 91)], dot: dotTexture() };
  }, []);

  useEffect(
    () => () => {
      layers.forEach((layer) => layer.dispose());
      dot.dispose();
    },
    [layers, dot],
  );

  useFrame((state) => {
    if (still) return;
    const t = state.clock.elapsedTime;
    if (a.current) a.current.opacity = 0.65 + Math.sin(t * 1.3) * 0.3;
    if (b.current) b.current.opacity = 0.65 + Math.sin(t * 1.3 + Math.PI) * 0.3;
  });

  return (
    <group>
      {layers.map((geometry, i) => (
        <points key={i} geometry={geometry}>
          <pointsMaterial
            ref={i === 0 ? a : b}
            map={dot}
            size={i === 0 ? 0.03 : 0.022}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.8}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </points>
      ))}
    </group>
  );
}
