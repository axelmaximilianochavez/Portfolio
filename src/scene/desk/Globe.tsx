import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, type Mesh } from "three";
import { GLOBE } from "./dimensions";
import { LAND, ROUTE_CITIES, type LonLat } from "./world";
import { lite, useReducedMotion } from "@/scene/quality";
import { useFocusable } from "@/scene/useFocusable";

const BRASS = "#b8974f";
/** Ring around the ball, a little bigger than it. */
const RING = GLOBE.radius + 0.008;
/** The ring's arc reaches past the south pole so the stem can meet it. */
const RING_START = -Math.PI / 2 - 0.5;
const RING_ARC = Math.PI + 0.5;

/** World map in equirectangular projection, with the Landfall route. */
function globeTexture(accent: string) {
  const W = lite ? 512 : 1024;
  const H = W / 2;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const x = (lon: number) => ((lon + 180) / 360) * W;
  const y = (lat: number) => ((90 - lat) / 180) * H;

  ctx.fillStyle = "#24506e";
  ctx.fillRect(0, 0, W, H);

  // Lines every 30°.
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = W / 1024;
  for (let lon = -180; lon <= 180; lon += 30) {
    ctx.beginPath();
    ctx.moveTo(x(lon), 0);
    ctx.lineTo(x(lon), H);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y(lat));
    ctx.lineTo(W, y(lat));
    ctx.stroke();
  }

  ctx.fillStyle = "#d6c48e";
  for (const shape of LAND) {
    ctx.beginPath();
    shape.forEach(([lon, lat], i) => (i === 0 ? ctx.moveTo(x(lon), y(lat)) : ctx.lineTo(x(lon), y(lat))));
    ctx.closePath();
    ctx.fill();
  }

  // Route: Tokyo → Los Angeles over the Pacific, then down to Santiago.
  // Drawn twice, one map-width apart, so the part past 180° shows on the left.
  const legs: [LonLat, LonLat, LonLat][] = [
    [[139.8, 35.6], [190, 62], [241.6, 33.9]],
    [[-118.4, 33.9], [-112, -5], [-70.8, -33.4]],
  ];
  ctx.strokeStyle = accent;
  ctx.lineWidth = W / 300;
  ctx.lineCap = "round";
  for (const shift of [0, -W]) {
    for (const [a, c, b] of legs) {
      ctx.beginPath();
      ctx.moveTo(x(a[0]) + shift, y(a[1]));
      ctx.quadraticCurveTo(x(c[0]) + shift, y(c[1]), x(b[0]) + shift, y(b[1]));
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#ffffff";
  for (const [lon, lat] of Object.values(ROUTE_CITIES)) {
    ctx.beginPath();
    ctx.arc(x(lon), y(lat), W / 180, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * A desk globe that turns slowly, with Landfall's flight route drawn on it.
 * On the bookshelf, Landfall project only. An easter egg — click it to look
 * closer.
 */
export function Globe({ accent }: { accent: string }) {
  const ball = useRef<Mesh>(null);
  const still = useReducedMotion();
  const focus = useFocusable("globe");

  const map = useMemo(() => globeTexture(accent), [accent]);
  useEffect(() => () => map.dispose(), [map]);

  useFrame((_state, delta) => {
    if (!still && ball.current) ball.current.rotation.y += delta * 0.3;
  });

  const stemTop = GLOBE.centreY - RING;

  return (
    <group position={[GLOBE.x, GLOBE.baseY, GLOBE.z]} {...focus}>
      {/* Base and stem */}
      <mesh position={[0, 0.007, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.05, 0.056, 0.014, 32]} />
        <meshStandardMaterial color="#3b2a20" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.014 + (stemTop - 0.014) / 2, 0]} castShadow>
        <cylinderGeometry args={[0.004, 0.007, stemTop - 0.014, 12]} />
        <meshStandardMaterial color={BRASS} roughness={0.35} metalness={0.8} />
      </mesh>

      {/* Ball and ring, tilted like the Earth's axis */}
      <group position={[0, GLOBE.centreY, 0]} rotation={[0, 0, GLOBE.tilt]}>
        <mesh ref={ball} castShadow>
          <sphereGeometry args={[GLOBE.radius, lite ? 32 : 48, lite ? 24 : 32]} />
          <meshStandardMaterial map={map} roughness={0.55} />
        </mesh>

        <mesh rotation={[0, 0, RING_START]} castShadow>
          <torusGeometry args={[RING, 0.003, 8, 48, RING_ARC]} />
          <meshStandardMaterial color={BRASS} roughness={0.35} metalness={0.8} />
        </mesh>
        {[1, -1].map((pole) => (
          <mesh key={pole} position={[0, pole * (GLOBE.radius + 0.004), 0]}>
            <sphereGeometry args={[0.0035, 8, 6]} />
            <meshStandardMaterial color={BRASS} roughness={0.35} metalness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Hit volume */}
      <mesh visible={false} position={[0, (GLOBE.centreY + RING) / 2, 0]}>
        <boxGeometry args={[0.2, GLOBE.centreY + RING + 0.01, 0.2]} />
      </mesh>
    </group>
  );
}
