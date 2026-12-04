import { Suspense, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { AgXToneMapping, NoToneMapping } from "three";
import { ScenePoster } from "../components/ScenePoster";
import { Experience } from "./Experience";
import { PostFX } from "./PostFX";
import { demote, dprFor, hasWebGL, lite, useTier } from "./quality";
import { ShadowThrottle } from "./ShadowThrottle";

export function Scene() {
  const tier = useTier();
  // Probed once, not on every render: creating a throwaway context is cheap but
  // not free, and the answer cannot change within a page load.
  const [supported] = useState(hasWebGL);

  if (!supported) return <ScenePoster />;

  return (
    <div className="scene">
      <Canvas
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
        */}
        <PerformanceMonitor onDecline={demote} />
        {!lite && <ShadowThrottle />}

        <Suspense fallback={null}>
          <Experience />
          {!lite && <PostFX />}
        </Suspense>
      </Canvas>
    </div>
  );
}
