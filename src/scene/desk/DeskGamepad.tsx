import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, CanvasTexture, Color, type Group, type MeshBasicMaterial } from "three";
import { findEgg, getFoundEggs } from "../../lib/eggs";
import { isReducedMotion } from "../quality";
import { enterGaming, exitGaming, gamingHue, isGaming } from "./gaming";
import { Gamepad } from "./Gamepad";
import { enterHover, leaveHover, resetHover } from "./hoverCursor";

/** On the desk between the mouse and the headphones, turned toward the camera. */
const POS = { x: 0.5, z: 0.05, yaw: 0.5 };
/** Height that puts the grips on the desk. */
const REST_Y = 0.028;
/** It buzzes every few seconds, until it has been clicked once. */
const RUMBLE_EVERY = 6;
const RUMBLE_TIME = 0.45;

/** Soft round glow, drawn once. */
function useGlowTexture() {
  const texture = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/**
 * A gamepad on the desk that starts gaming mode.
 *
 * Made to look clickable: an RGB light strip, a coloured glow on the desk
 * under it, a small buzz every few seconds (until it is found), and a lift
 * on hover.
 */
export function DeskGamepad() {
  const body = useRef<Group>(null);
  const strip = useRef<MeshBasicMaterial>(null);
  const glow = useRef<MeshBasicMaterial>(null);
  const hovered = useRef(false);
  const lift = useRef(0);
  const color = useRef(new Color());
  const glowMap = useGlowTexture();

  useEffect(() => resetHover, []);

  useFrame((state, delta) => {
    const g = body.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const still = isReducedMotion();

    lift.current += ((hovered.current ? 1 : 0) - lift.current) * (1 - Math.exp(-12 * delta));

    // Buzz like a controller that wants to be picked up.
    let jx = 0;
    let jz = 0;
    let jr = 0;
    if (!still && !hovered.current && !getFoundEggs().includes("gaming")) {
      const phase = t % RUMBLE_EVERY;
      if (phase < RUMBLE_TIME) {
        const fade = Math.sin((phase / RUMBLE_TIME) * Math.PI);
        jx = Math.sin(t * 95) * 0.0022 * fade;
        jz = Math.cos(t * 83) * 0.0018 * fade;
        jr = Math.sin(t * 71) * 0.05 * fade;
      }
    }
    g.position.set(jx, REST_Y + lift.current * 0.014, jz);
    // On hover, tip the face toward the camera.
    g.rotation.set(lift.current * 0.3, jr, 0);

    color.current.setHSL(gamingHue(), 0.9, 0.55);
    const pulse = (still ? 1 : 0.8 + Math.sin(t * 2.2) * 0.2) + lift.current * 0.6;
    strip.current?.color.copy(color.current).multiplyScalar(2.6 * pulse);
    glow.current?.color.copy(color.current).multiplyScalar(0.5 * pulse);
  });

  return (
    <group
      position={[POS.x, 0, POS.z]}
      rotation={[0, POS.yaw, 0]}
      onClick={(event) => {
        event.stopPropagation();
        findEgg("gaming");
        if (isGaming()) exitGaming();
        else enterGaming();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        hovered.current = true;
        enterHover();
      }}
      onPointerOut={() => {
        hovered.current = false;
        leaveHover();
      }}
    >
      {/* Coloured light on the desk under it. */}
      <mesh position={[0, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 0.26]} />
        <meshBasicMaterial
          ref={glow}
          map={glowMap}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>

      <group ref={body}>
        <Gamepad accent="#b388ff" />
        {/* RGB light strip across the top. */}
        <mesh position={[0, 0.0168, -0.0262]}>
          <boxGeometry args={[0.085, 0.004, 0.008]} />
          <meshBasicMaterial ref={strip} />
        </mesh>
      </group>

      {/* Bigger invisible hit area. */}
      <mesh position={[0, 0.03, 0.01]} visible={false}>
        <boxGeometry args={[0.2, 0.07, 0.17]} />
      </mesh>
    </group>
  );
}
