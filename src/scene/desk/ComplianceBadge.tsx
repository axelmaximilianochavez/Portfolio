import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { useFocusable } from "@/scene/useFocusable";
import { BADGE } from "./dimensions";

/**
 * A small standards plaque on the desk, standing in a wedge base.
 *
 * Route-specific, like the phone.
 *
 * DELIBERATELY MINIMAL WORDING. It carries the standard's name and a padlock, and
 * nothing else — no compliance level, no issuing body, no date, no personal name.
 *
 * That restraint is the point rather than laziness. PCI DSS is a compliance
 * standard that applies to an organisation's card-handling systems; it is not a
 * personal certificate. A plaque that read "certified" next to someone's name
 * would be asserting a credential they may not hold, on a page whose whole job is
 * to be believed by people deciding whether to hire them. The mark alone says
 * "this work was in scope for PCI DSS", which is a claim about the work.
 *
 * Clickable, like the phone: it focuses the camera on the plaque, which is the
 * only framing where the type is large enough to read.
 */

const W = 512;
const H = 320;

function useBadgeTexture(accent: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#12151c";
    ctx.fillRect(0, 0, W, H);

    // Hairline border, inset.
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.globalAlpha = 1;

    // Padlock: shackle plus body. Simple enough to survive being 40px wide.
    const cx = W / 2;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(cx, 116, 25, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(cx - 38, 116, 76, 58, 9);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f2f2f5";
    ctx.font = "700 68px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("PCI DSS", cx, 224);

    ctx.fillStyle = "#7c8494";
    ctx.font = "600 24px ui-sans-serif, system-ui, sans-serif";
    ctx.letterSpacing = "6px";
    ctx.fillText("STANDARD", cx, 268);

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [accent]);

  useEffect(() => () => texture.dispose(), [texture]);

  return texture;
}

export function ComplianceBadge({ accent }: { accent: string }) {
  const face = useBadgeTexture(accent);
  const focus = useFocusable("badge");

  return (
    <group position={[BADGE.x, 0, BADGE.z]} rotation={[0, BADGE.yaw, 0]} {...focus}>
      {/* Base, so the card leans back instead of standing implausibly upright on a
          5mm edge. Centred on the card's pivot rather than pushed forward of it —
          offset, it reads as a separate ledge sitting in front of the plaque. */}
      <mesh position={[0, 0.008, 0.002]} castShadow receiveShadow>
        <boxGeometry args={[BADGE.width * 0.72, 0.016, 0.038]} />
        <meshStandardMaterial color="#1a1d24" roughness={0.6} metalness={0.3} />
      </mesh>

      <group position={[0, 0.016, 0]} rotation={[BADGE.lean, 0, 0]}>
        {/* Card. Its own origin is at the bottom edge, so leaning it back pivots
            there rather than sinking it through the desk. */}
        <mesh position={[0, BADGE.height / 2, 0]} castShadow>
          <boxGeometry args={[BADGE.width, BADGE.height, 0.005]} />
          <meshStandardMaterial color="#12151c" roughness={0.7} />
        </mesh>
        <mesh position={[0, BADGE.height / 2, 0.0027]}>
          <planeGeometry args={[BADGE.width * 0.94, BADGE.height * 0.9]} />
          <meshBasicMaterial map={face} toneMapped={false} />
        </mesh>
      </group>

      {/* Hit volume, covering card and base together. */}
      <mesh visible={false} position={[0, 0.042, -0.005]}>
        <boxGeometry args={[BADGE.width + 0.03, BADGE.height + 0.045, 0.06]} />
      </mesh>
    </group>
  );
}
