import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { useTier } from "./quality";

/**
 * Post-processing stack.
 *
 * Tone mapping runs HERE, not on the renderer — Scene.tsx sets the WebGL
 * renderer to NoToneMapping on purpose. The composer's buffer is half-float,
 * so the scene stays linear HDR through the bloom pass and only gets mapped
 * to display range at the very end. Bloom then blooms on real >1 luminance
 * (the Lightformer speculars) instead of on already-clamped pixels, which is
 * why `luminanceThreshold` can sit at 1.0 and still catch the highlights.
 *
 * Order matters. Bloom runs before tone mapping (it needs the HDR values),
 * but Vignette runs AFTER it: AgX shifts hue as values approach black, so a
 * vignette applied in linear space tone-maps into a muddy brown rim instead
 * of a neutral falloff. In display space it darkens cleanly.
 *
 * On the low tier the bloom pass is dropped but tone mapping is NOT. Bloom is a
 * mipmap chain of extra full-screen draws and by far the most expensive thing
 * here; tone mapping is one cheap pass, and skipping it would leave the scene
 * displaying raw linear HDR — blown out and wrong rather than merely plainer. A
 * slow device should get a dimmer glow, not a broken image.
 */
export function PostFX() {
  const tier = useTier();

  return (
    <EffectComposer>
      {tier === "high" ? (
        <Bloom
          mipmapBlur
          intensity={0.45}
          luminanceThreshold={1.1}
          luminanceSmoothing={0.25}
          radius={0.6}
        />
      ) : (
        <></>
      )}
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.35} darkness={0.5} blendFunction={BlendFunction.NORMAL} />
    </EffectComposer>
  );
}
