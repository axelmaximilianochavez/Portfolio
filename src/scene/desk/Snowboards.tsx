import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  CanvasTexture,
  ExtrudeGeometry,
  SRGBColorSpace,
  Shape,
  Vector2,
} from "three";
import { ROOM, SNOWBOARDS } from "./dimensions";

const TEX_W = 1024;
const TEX_H = 200;

type Palette = "green" | "brown";

const PALETTES: Record<
  Palette,
  { base: string; mid: string; mountain: string; snow: string; stripe: string }
> = {
  green: {
    base: "#1b3527",
    mid: "#2f5c42",
    mountain: "#13261c",
    snow: "#d9e8de",
    stripe: "#8ee0a8",
  },
  brown: {
    base: "#3a2718",
    mid: "#63432b",
    mountain: "#241708",
    snow: "#ecdfcd",
    stripe: "#e0b071",
  },
};

/* --------------------------------------------------------------- geometry */

/**
 * Half-width of the deck at `t` along its length (0 = tail, 1 = nose).
 *
 * This function is the whole reason the board reads as a board. Three regions: a
 * rounded tip swelling from `tipWidth` to full width, the contact point where
 * it's widest, then a SIDECUT easing in to a narrower waist at the centre.
 *
 * A constant width reads as a plank however the corners are rounded — which is
 * exactly what the previous RoundedBox version was, since its 0.109 corner radius
 * exceeded the 0.016 thickness and the rounding was silently degenerate.
 */
function halfWidth(t: number) {
  const { noseWidth, waistWidth, tipWidth } = SNOWBOARDS;
  const nose = noseWidth / 2;
  const waist = waistWidth / 2;
  const tip = tipWidth / 2;

  /** 0 at either tip, 1 at the centre — the board is symmetric. */
  const s = Math.min(t, 1 - t) * 2;
  /** Where the deck reaches full width, as a fraction of the half-length. */
  const CONTACT = 0.24;

  if (s < CONTACT) {
    // Tip round-off. sqrt gives the fast initial flare of a real nose.
    return tip + (nose - tip) * Math.sqrt(s / CONTACT);
  }

  // Sidecut, eased so it meets the contact point smoothly.
  const u = (s - CONTACT) / (1 - CONTACT);
  return nose - ((nose - waist) * (1 - Math.cos(u * Math.PI))) / 2;
}

function useDeckGeometry() {
  const geometry = useMemo(() => {
    const { length, thickness, noseWidth } = SNOWBOARDS;
    const SEGMENTS = 96;
    const points: Vector2[] = [];

    // One edge tail→nose, then the mirrored edge back — a closed outline.
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      points.push(new Vector2((t - 0.5) * length, halfWidth(t)));
    }
    for (let i = SEGMENTS; i >= 0; i--) {
      const t = i / SEGMENTS;
      points.push(new Vector2((t - 0.5) * length, -halfWidth(t)));
    }

    const geo = new ExtrudeGeometry(new Shape(points), {
      depth: thickness,
      bevelEnabled: true,
      bevelSize: 0.0025,
      bevelThickness: 0.0018,
      bevelSegments: 2,
      curveSegments: 3,
    });
    geo.translate(0, 0, -thickness / 2);

    // ExtrudeGeometry's default UV generator emits WORLD-space coordinates, so a
    // topsheet mapped with them tiles at roughly one repeat per metre. Remap so
    // the graphic spans the deck exactly once.
    const pos = geo.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) + length / 2) / length;
      uv[i * 2 + 1] = (pos.getY(i) + noseWidth / 2) / noseWidth;
    }
    geo.setAttribute("uv", new BufferAttribute(uv, 2));
    geo.computeVertexNormals();

    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/* ---------------------------------------------------------------- topsheet */

function drawTopsheet(ctx: CanvasRenderingContext2D, palette: Palette) {
  const c = PALETTES[palette];

  const base = ctx.createLinearGradient(0, 0, TEX_W, 0);
  base.addColorStop(0, c.base);
  base.addColorStop(0.5, c.mid);
  base.addColorStop(1, c.base);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  const peaks = [0.1, 0.24, 0.37, 0.5, 0.63, 0.77, 0.9];

  ctx.fillStyle = c.mountain;
  ctx.beginPath();
  ctx.moveTo(0, TEX_H);
  peaks.forEach((pk, i) => {
    const px = pk * TEX_W;
    const ph = TEX_H * (i % 2 === 0 ? 0.46 : 0.66);
    ctx.lineTo(px - 74, TEX_H);
    ctx.lineTo(px, TEX_H - ph);
    ctx.lineTo(px + 74, TEX_H);
  });
  ctx.lineTo(TEX_W, TEX_H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = c.snow;
  peaks.forEach((pk, i) => {
    const px = pk * TEX_W;
    const ph = TEX_H * (i % 2 === 0 ? 0.46 : 0.66);
    ctx.beginPath();
    ctx.moveTo(px, TEX_H - ph);
    ctx.lineTo(px - 22, TEX_H - ph + 28);
    ctx.lineTo(px + 22, TEX_H - ph + 28);
    ctx.closePath();
    ctx.fill();
  });

  ctx.fillStyle = c.stripe;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(0, TEX_H * 0.5 - 3, TEX_W, 6);
  ctx.globalAlpha = 1;

  // Darkened tip and tail
  ctx.fillStyle = c.mountain;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, 0, 60, TEX_H);
  ctx.fillRect(TEX_W - 60, 0, 60, TEX_H);
  ctx.globalAlpha = 1;
}

function useTopsheet(palette: Palette) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    drawTopsheet(canvas.getContext("2d")!, palette);

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [palette]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/* ------------------------------------------------------------------- board */

function Board({
  x,
  roll,
  palette,
  geometry,
}: {
  x: number;
  roll: number;
  palette: Palette;
  geometry: ExtrudeGeometry;
}) {
  const topsheet = useTopsheet(palette);
  const { thickness, length } = SNOWBOARDS;

  return (
    <group position={[x, SNOWBOARDS.y, ROOM.wallZ + 0.06]} rotation={[0, 0, roll]}>
      {/* Deck. The topsheet is the material map on the extruded shape itself, so
          the graphic follows the sidecut instead of being a rectangle floating in
          front of it. */}
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial map={topsheet} roughness={0.3} metalness={0.12} />
      </mesh>

      {/* Bindings — front foot angled out, back foot near square */}
      {[
        { bx: -0.2, angle: 0.3 },
        { bx: 0.24, angle: 0.07 },
      ].map(({ bx, angle }) => (
        <group key={bx} position={[bx, 0, thickness / 2 + 0.013]} rotation={[0, 0, angle]}>
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.15, 0.018]} />
            <meshStandardMaterial color="#15181d" roughness={0.7} />
          </mesh>
          <mesh position={[-0.036, 0.006, 0.03]} rotation={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.016, 0.12, 0.07]} />
            <meshStandardMaterial color="#1b1f25" roughness={0.65} />
          </mesh>
          {[0.03, -0.032].map((dy) => (
            <mesh key={dy} position={[0.012, dy, 0.022]} castShadow>
              <boxGeometry args={[0.075, 0.022, 0.012]} />
              <meshStandardMaterial color="#252a31" roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Wall mounts, behind the deck */}
      {[-0.5, 0.5].map((f) => (
        <mesh key={f} position={[length * f * 0.6, 0, -thickness / 2 - 0.03]} castShadow>
          <boxGeometry args={[0.05, 0.05, 0.055]} />
          <meshStandardMaterial color="#20242a" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The two decks on the wall. Both share one geometry — the outline is identical
 * and only the topsheet differs — so it's built once and passed down.
 */
export function Snowboards() {
  const geometry = useDeckGeometry();
  const [first, second] = SNOWBOARDS.boards;

  return (
    <group>
      {SNOWBOARDS.boards.map((board) => (
        <Board key={board.x} {...board} geometry={geometry} />
      ))}

      {/* Local fill. That corner is beyond every other light — the bookshelf's
          lamp is 1.7m off with a 2.4m falloff — so without this both decks are
          black silhouettes and the topsheets are wasted. Cool-tinted, unlike the
          shelf's warm lamp, so the two pools read as separate sources. */}
      <pointLight
        position={[(first.x + second.x) / 2, SNOWBOARDS.y + 0.1, ROOM.wallZ + 0.85]}
        intensity={5.5}
        distance={3.2}
        decay={1.5}
        color="#cfe0ff"
      />
    </group>
  );
}
