import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  MathUtils,
  SRGBColorSpace,
  Vector3,
  type MeshBasicMaterial,
  type PointLight,
} from "three";
import { findEgg } from "@/store/eggs";
import { isReducedMotion, lite } from "@/scene/quality";
import { ROOM, SIGN } from "./dimensions";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";
import { gamingHue, isGaming } from "./gaming";
import { darkBoost } from "./lights";
import { NEON_COLORS, bumpNeon, flickerLevel, getNeonClicks, subscribeNeon } from "./neon";

const TEX_W = 1120;
const TEX_H = 400;

/**
 * Overall output of the sign.
 *
 * A single knob because three separate things emit here — the tube colour, the
 * wall wash, and the lettering's >1 tint — and dimming them independently pulls
 * the look apart: drop the tube alone and the letters stay blown out; drop the
 * light alone and a bright tube sits on an unlit wall.
 *
 * Note the floor this implies for the lettering: its tint is 1.6 × this, so below
 * about 0.63 the text falls under 1.0 and stops reaching PostFX's bloom threshold
 * entirely, which reads as printed vinyl rather than lit glass.
 */
const BRIGHTNESS = 0.68;

/**
 * The multipliers below have the old blink cycle's lit level (~0.95) folded in,
 * so removing the animation didn't quietly make the sign brighter than the value
 * that was dialled in.
 */
const TUBE_GAIN = 3.05;
const WASH_GAIN = 3.25;
const TEXT_GAIN = 1.6;

/* ------------------------------------------------------------------ tubing */

/**
 * Outline of a rounded rectangle as a closed loop of points, walked corner by
 * corner so the arcs join the straight runs continuously. Fed to a
 * CatmullRomCurve3 and then TubeGeometry, which is what gives actual glass
 * tubing rather than four boxes with visible joins at the corners.
 */
function roundedRectLoop(w: number, h: number, r: number, perCorner = 9) {
  const points: Vector3[] = [];
  const hw = w / 2 - r;
  const hh = h / 2 - r;

  const corners: [number, number, number][] = [
    [hw, hh, 0],
    [-hw, hh, Math.PI / 2],
    [-hw, -hh, Math.PI],
    [hw, -hh, (3 * Math.PI) / 2],
  ];

  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= perCorner; i++) {
      const a = start + (i / perCorner) * (Math.PI / 2);
      points.push(new Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0));
    }
  }

  return points;
}

/* -------------------------------------------------------------------- face */

function drawLabel(ctx: CanvasRenderingContext2D, label: string, accent: string) {
  ctx.clearRect(0, 0, TEX_W, TEX_H);

  const text = label.toUpperCase();
  const PAD = 90;

  // Shrink to fit rather than letting long names overrun the sign — "Banco
  // Consorcio" and "Woven by Toyota" are much wider than "THECOO".
  let size = 150;
  ctx.font = `700 ${size}px ui-sans-serif, system-ui, sans-serif`;
  while (ctx.measureText(text).width > TEX_W - PAD * 2 && size > 40) {
    size -= 4;
    ctx.font = `700 ${size}px ui-sans-serif, system-ui, sans-serif`;
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Glow baked into the texture as well as PostFX's pass: the canvas blur gives
  // the soft halo tight against the letterforms that a screen-space bloom can't
  // resolve at this size.
  ctx.shadowColor = accent;
  ctx.shadowBlur = 40;
  ctx.fillStyle = accent;
  ctx.fillText(text, TEX_W / 2, TEX_H / 2);
  ctx.shadowBlur = 20;
  ctx.fillText(text, TEX_W / 2, TEX_H / 2);

  // Core, drawn last. Partly transparent rather than solid white — at full
  // opacity the accent was washed out of the letterforms and every sign's text
  // looked the same colour whatever the tube was doing.
  ctx.shadowBlur = 12;
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = "#fff";
  ctx.fillText(text, TEX_W / 2, TEX_H / 2);
  ctx.globalAlpha = 1;
}

function useLabelTexture(label: string, accent: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    drawLabel(canvas.getContext("2d")!, label, accent);

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [label, accent]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/* -------------------------------------------------------------------- sign */

type NeonSignProps = {
  label: string;
  accent: string;
};

/**
 * Wall-mounted neon sign whose text is the current route's company name.
 *
 * Steady, not blinking. Click it and it flickers and changes colour; it also
 * glows brighter when the room lights are off.
 *
 * The text is drawn to a canvas rather than using drei's <Text>: troika loads a
 * font at runtime and its default is fetched from a CDN. Everything else in this
 * scene draws its own type the same way.
 */
export function NeonSign({ label, accent }: NeonSignProps) {
  // Clicks since the route last changed pick the colour; a new route starts
  // again from its own accent.
  const clicks = useSyncExternalStore(subscribeNeon, getNeonClicks, getNeonClicks);
  const [since, setSince] = useState({ accent, clicks });
  if (since.accent !== accent) setSince({ accent, clicks });
  const step = clicks - (since.accent === accent ? since.clicks : clicks);
  const color = step === 0 ? accent : NEON_COLORS[(step - 1) % NEON_COLORS.length];

  const face = useLabelTexture(label, color);
  const tube = useRef<MeshBasicMaterial>(null);
  const text = useRef<MeshBasicMaterial>(null);
  const wash = useRef<PointLight>(null);
  const rgb = useRef(new Color());

  useEffect(() => resetHover, []);

  const curve = useMemo(
    () =>
      new CatmullRomCurve3(
        roundedRectLoop(SIGN.width, SIGN.height, SIGN.radius),
        true,
        "catmullrom",
        0.5,
      ),
    [],
  );

  // Scaled past 1 so the tube clears PostFX's bloom threshold and reads as lit
  // glass rather than a painted outline.
  const tubeColor = useMemo(
    () => new Color(color).multiplyScalar(TUBE_GAIN * BRIGHTNESS),
    [color],
  );

  // Greyscale multiplier over the label texture — keeps the accent that's baked
  // into the canvas and only lifts its intensity.
  const textTint = useMemo(
    () => new Color().setScalar(TEXT_GAIN * BRIGHTNESS),
    [],
  );

  // Flicker after a click, and a brighter glow in the dark. In gaming mode the
  // tube cycles RGB and pulses at the lofi tempo (76 BPM).
  useFrame(() => {
    const still = isReducedMotion();
    const on = still ? 1 : flickerLevel();
    const boost = darkBoost(0.7);
    const gaming = isGaming();
    const beat = gaming && !still ? 0.8 + 0.2 * Math.sin((performance.now() / 1000) * Math.PI * 2 * (76 / 60)) : 1;
    const base = gaming
      ? rgb.current.setHSL(gamingHue(0.5), 0.95, 0.55).multiplyScalar(TUBE_GAIN * BRIGHTNESS)
      : tubeColor;
    tube.current?.color.copy(base).multiplyScalar(MathUtils.lerp(0.08, 1, on) * boost * beat);
    text.current?.color.copy(textTint).multiplyScalar(MathUtils.lerp(0.2, 1, on) * boost * beat);
    if (wash.current) {
      wash.current.intensity = WASH_GAIN * BRIGHTNESS * on * boost * beat;
      if (gaming) wash.current.color.setHSL(gamingHue(0.5), 0.9, 0.55);
      else wash.current.color.set(color);
    }
  });

  return (
    <group
      position={[SIGN.x, SIGN.y, ROOM.wallZ + SIGN.standoff]}
      onClick={(event) => {
        event.stopPropagation();
        bumpNeon();
        findEgg("neon");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        enterHover();
      }}
      onPointerOut={() => leaveHover()}
    >
      {/* Backing panel, a little larger than the tube so the outline reads
          against something rather than floating on the wall. */}
      <mesh position={[0, 0, -0.014]} castShadow>
        <boxGeometry args={[SIGN.width + 0.03, SIGN.height + 0.03, 0.022]} />
        <meshStandardMaterial color="#0f1013" roughness={0.7} />
      </mesh>

      {/* Neon tube border */}
      <mesh>
        <tubeGeometry args={[curve, 150, SIGN.tube, 8, true]} />
        <meshBasicMaterial ref={tube} color={tubeColor} />
      </mesh>

      {/* Lettering */}
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[SIGN.width - 0.05, SIGN.height - 0.05]} />
        <meshBasicMaterial ref={text} map={face} color={textTint} transparent />
      </mesh>

      {/* Wash on the wall behind, so the sign reads as a light source rather
          than a bright decal. Skipped on phones to save per-pixel work. */}
      {!lite && (
        <pointLight
          ref={wash}
          position={[0, 0, 0.16]}
          color={color}
          intensity={WASH_GAIN * BRIGHTNESS}
          distance={1.5}
          decay={1.6}
        />
      )}
    </group>
  );
}
