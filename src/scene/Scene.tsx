import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AgXToneMapping, NoToneMapping, type Mesh } from "three";
import { ScenePoster } from "@/components/ScenePoster";
import { markSceneShown } from "@/store/scene";
import { Experience } from "./Experience";
import { IdleThrottle } from "./IdleThrottle";
import { demote, dprFor, hasWebGL, lite, useTier } from "./quality";
import { ShadowThrottle } from "./ShadowThrottle";

/**
 * Own chunk: postprocessing is ~63 kB. Phones on the lite path never load it.
 * It sits in the same Suspense as the scene, so the first frame still waits for it.
 */
const loadPostFX = () => import("./PostFX").then((m) => ({ default: m.PostFX }));
// Start the download now, not when React reaches it after the rest of the scene.
if (!lite) void loadPostFX();
const PostFX = lazy(loadPostFX);

/**
 * Gets the scene ready to draw, then calls onDone. compileAsync lets the GPU
 * driver compile shaders in the background (KHR_parallel_shader_compile), so the
 * page stays responsive instead of freezing on the first frame.
 */
function WarmUp({ onDone }: { onDone: () => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    let live = true;
    // three makes these on the first draw. Do it now, so the first frame is shorter.
    scene.traverse((object) => {
      const geometry = (object as Mesh).geometry;
      if (geometry && !geometry.boundingSphere) geometry.computeBoundingSphere();
    });
    // If it fails, still draw: three then compiles on the first frame, as before.
    gl.compileAsync(scene, camera)
      .catch(() => {})
      .then(() => {
        if (live) onDone();
      });
    return () => {
      live = false;
    };
  }, [gl, scene, camera, onDone]);

  return null;
}

/** Calls onReady once the first frame is on screen, for the fade-in. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export function Scene() {
  const tier = useTier();
  // Probed once, not on every render: creating a throwaway context is cheap but
  // not free, and the answer cannot change within a page load.
  const [supported] = useState(hasWebGL);
  const [ready, setReady] = useState(false);
  /** Every part of the desk is mounted. */
  const [built, setBuilt] = useState(false);
  /** Shaders are compiled, so frames can start. */
  const [warm, setWarm] = useState(false);
  const onBuilt = useCallback(() => setBuilt(true), []);
  const onWarm = useCallback(() => setWarm(true), []);
  /** False while the visitor is idle and IdleThrottle runs at a lower rate. */
  const [active, setActive] = useState(true);

  if (!supported) return <ScenePoster />;

  return (
    <div className="scene" data-ready={ready}>
      <Canvas
        // No frames until the desk is built and its shaders are compiled: a frame
        // in between would compile shaders on the main thread, for a half-built room.
        // Then frames are requested by IdleThrottle: full rate while the visitor
        // interacts, 30 fps while they read.
        frameloop={warm ? "demand" : "never"}
        // Follows the live tier: dropping the pixel ratio is the single biggest
        // lever on fill rate, and unlike shadows it's safe to change at runtime.
        dpr={dprFor(tier)}
        // "percentage" = PCFShadowMap. R3F's default (PCFSoft) is deprecated
        // in three 0.185 and silently downgrades to this anyway.
        //
        // Bound to the INITIAL tier, never the live one. Toggling shadow maps
        // after materials have compiled leaves them sampling a map that no
        // longer exists, so this is decided before the first frame and then left
        // alone; runtime degradation goes through dpr and bloom instead.
        shadows={lite ? false : "percentage"}
        gl={{
          // MSAA is redundant once the composer owns the output, and tone
          // mapping is deferred to PostFX. See the note in PostFX.tsx.
          // Phones skip the composer (one less full-screen HDR pass), so the
          // renderer does AgX itself and MSAA is on (cheap on mobile GPUs).
          antialias: lite,
          powerPreference: "high-performance",
          toneMapping: lite ? AgXToneMapping : NoToneMapping,
        }}
        // Metre-scale scene: `near` has to be small because the closest dolly
        // shot sits about a metre from the screen.
        camera={{ position: [0.98, 1.24, 3.05], fov: 40, near: 0.05, far: 60 }}
      >
        {/*
          Measures real frame rate and gives up on the expensive path if the
          machine can't hold it. This is the honest version of device detection:
          rather than guessing from a user-agent string, watch what actually
          happens for a second and react.

          `onDecline` only — see the note on demote(). Once dropped, it stays
          dropped; re-enabling bloom the moment the average recovers just
          oscillates.

          Only mounted while the visitor is active: the idle 30 fps is on
          purpose and must not be read as a slow device.
        */}
        {active && <PerformanceMonitor onDecline={demote} />}
        <IdleThrottle onActiveChange={setActive} />
        {!lite && <ShadowThrottle />}

        <Suspense fallback={null}>
          <Experience onBuilt={onBuilt} />
          {!lite && <PostFX />}
          {built && !warm && <WarmUp onDone={onWarm} />}
          <FirstFrame
            onReady={() => {
              setReady(true);
              markSceneShown();
            }}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
