import { Component, Suspense, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { MathUtils, type Material, type Mesh } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { isReducedMotion } from "@/scene/quality";
import { spinState } from "./chairSpin";
import { Developer, ShoulderTargets } from "./Developer";
import { DeveloperRig, GESTURE_SIDE } from "./developerRig";
import { PERSON } from "./dimensions";
import { aside } from "./gaming";
import { advanceGesture } from "./gesture";
import { lookAtPointer, usePointerTracking } from "./pointer";
import { typingEnvelope } from "./typingSound";
import modelUrl from "./models/developer.glb?url&no-inline";

/**
 * The Meshy character (CC BY 4.0), rigged in code.
 * Plain GLTFLoader, not drei's useGLTF: the file has no Draco or Meshopt data,
 * and useGLTF would bundle both decoders (~25 kB) anyway.
 */
function MeshDeveloper() {
  const { scene } = useLoader(GLTFLoader, modelUrl);
  const rig = useMemo(() => {
    let source: Mesh | undefined;
    scene.traverse((node) => {
      if (!source && (node as Mesh).isMesh) source = node as Mesh;
    });
    if (!source) throw new Error("developer.glb has no mesh");
    return new DeveloperRig(source.geometry, source.material as Material);
  }, [scene]);
  const look = useRef({ yaw: 0, pitch: 0 });

  usePointerTracking();

  useFrame((state, delta) => {
    const still = isReducedMotion();
    const t = state.clock.elapsedTime;
    const raise = advanceGesture(delta, still);
    const spin = spinState();

    const target = lookAtPointer(still);
    look.current.yaw = MathUtils.damp(look.current.yaw, target.yaw, 5, delta);
    look.current.pitch = MathUtils.damp(look.current.pitch, target.pitch, 5, delta);

    // Hands go to the lap while rolled back (chair spin, gaming mode).
    const rest = Math.max(spin.back, aside.level);
    const type = (side: 1 | -1) =>
      typingEnvelope(t, side, still) * (1 - rest) * (side === GESTURE_SIDE ? 1 - raise : 1);

    rig.pose({
      time: t,
      yaw: look.current.yaw,
      pitch: look.current.pitch,
      raise,
      wave: still ? 0 : spin.wave * raise,
      rest,
      typing: { 1: type(1), [-1]: type(-1) },
    });
  });

  return (
    <group position={[PERSON.x, 0, 0]}>
      <primitive object={rig.mesh} />
      <ShoulderTargets spots={rig.shoulders} />
    </group>
  );
}

useLoader.preload(GLTFLoader, modelUrl);

/** Shows the fallback if the model fails to load, instead of breaking the scene. */
class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** The person in the chair. The simple shapes figure stands in while the model loads, or if it fails. */
export function Person() {
  return (
    <ModelBoundary fallback={<Developer />}>
      <Suspense fallback={<Developer />}>
        <MeshDeveloper />
      </Suspense>
    </ModelBoundary>
  );
}
