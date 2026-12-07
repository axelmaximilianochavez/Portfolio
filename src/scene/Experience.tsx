import { memo, useRef } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type DirectionalLight, type Group, type HemisphereLight } from "three";
import { getFocus } from "./cameraFocus";
import { isReducedMotion } from "./quality";
import { Rig } from "./Rig";
import { markShadowsDirty } from "./shadowUpdates";
import { OFFSET_X_NEAR, dollyAt, useSceneTarget } from "./sceneConfig";
import { useScrollViewports } from "./useScrollViewports";
import { Workspace } from "./desk/Workspace";
import { lights } from "./desk/lights";

/** Room light strength with the lights on. */
const ROOM_LIGHT = 0.9;
/** Background and fog: a warm near-black, so the far room fades to warm dark. */
const ROOM_DARK = "#0f0b09";

/**
 * Everything inside the Canvas lives here.
 *
 * A desk at night, but a cosy one: a soft warm room light fills the room, and
 * the monitor and the light bar are still the brightest things in it. Keep the
 * room fill low enough that the screen glow stands out.
 *
 * `onBuilt` is called once the whole desk is mounted (it is built in steps).
 * memo: state changes in Scene (ready, idle) don't need to re-render the room.
 */
export const Experience = memo(function Experience({ onBuilt }: { onBuilt: () => void }) {
  const target = useSceneTarget();
  const scroll = useScrollViewports();
  const group = useRef<Group>(null);
  /** False until the first frame has snapped to the route's pose. */
  const settled = useRef(false);
  const room = useRef<HemisphereLight>(null);
  const rim = useRef<DirectionalLight>(null);

  useFrame((state, delta) => {
    // Room lights off: dim the room fill, keep a little so shapes still read.
    const level = lights.level;
    if (room.current) room.current.intensity = MathUtils.lerp(0.04, ROOM_LIGHT, level);
    if (rim.current) rim.current.intensity = MathUtils.lerp(0.12, 0.55, level);
    state.scene.environmentIntensity = MathUtils.lerp(0.15, 1, level);

    if (!group.current) return;

    // On scroll-driven routes the sideways offset eases out as the camera closes
    // in: pushed right at the wide shot so the headline has a clear column, near
    // centre by the close shot so the monitor stays inside the frame. Routes
    // with a fixed dolly keep their offset as authored.
    // While a point of interest is focused the diorama returns to identity, so
    // that the POI coordinates — which are authored in diorama-local metres —
    // are the same thing as world coordinates for the camera to aim at. Solving
    // POIs against a shifted, scaled parent would mean re-deriving every target
    // from the current offset on every frame.
    const focused = getFocus() !== null;

    // Same reasoning as the Rig: the offset taper is driven by scroll, so under
    // reduced motion it holds at the authored value instead of sliding.
    const still = isReducedMotion();

    const offsetX = focused
      ? 0
      : target.dolly === null && !still
        ? MathUtils.lerp(
            target.offsetX,
            OFFSET_X_NEAR,
            dollyAt(target, scroll.current),
          )
        : target.offsetX;
    const offsetY = focused ? 0 : target.offsetY;
    const scale = focused ? 1 : target.scale;

    // The shadow map is not redrawn every frame (see ShadowThrottle), so ask
    // for a redraw whenever the diorama moves.
    const g = group.current;
    if (
      Math.abs(g.scale.x - scale) > 1e-4 ||
      Math.abs(g.position.x - offsetX) > 1e-4 ||
      Math.abs(g.position.y - offsetY) > 1e-4
    ) {
      markShadowsDirty();
    }

    if (!settled.current || still) {
      group.current.scale.setScalar(scale);
      group.current.position.set(offsetX, offsetY, 0);
      settled.current = true;
      return;
    }

    const s = MathUtils.damp(group.current.scale.x, scale, 2.5, delta);
    group.current.scale.setScalar(s);
    group.current.position.x = MathUtils.damp(
      group.current.position.x,
      offsetX,
      2.5,
      delta,
    );
    group.current.position.y = MathUtils.damp(
      group.current.position.y,
      offsetY,
      2.5,
      delta,
    );
  });

  return (
    <>
      <color attach="background" args={[ROOM_DARK]} />
      {/* Starts behind the desk, so the room fades to dark space rather than an
          empty void with a hard edge. Far enough back that the corner by the
          snowboards still shows. */}
      <fog attach="fog" args={[ROOM_DARK, 4.5, 13]} />

      <Rig />

      <group ref={group}>
        <Workspace accent={target.accent} label={target.label} slug={target.slug} onBuilt={onBuilt} />
      </group>

      {/* Warm room light: warm from above, dark brown from the floor, so shapes
          keep some depth. Not bright enough to flatten the screen glow. */}
      <hemisphereLight ref={room} color="#ffd3a1" groundColor="#2e1f14" intensity={ROOM_LIGHT} />

      {/* Rim light, behind and above the camera side of the person.
       *
       * The figure faces the monitor, so from this angle we only ever see its
       * unlit back — a flat silhouette that merges into the dark room and makes
       * the shoulders read as disconnected lumps. A cool edge highlight along
       * the head and shoulder line is what separates subject from background;
       * it's the one light here that exists purely for legibility. */}
      <directionalLight ref={rim} position={[1.6, 2.6, 2.4]} intensity={0.55} color="#93b7d8" />

      <Environment resolution={128}>
        {/* Warm, like a ceiling lamp. It colours the reflections on every surface. */}
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#ffd8b0"
          position={[0, 3, 2]}
          rotation={[-Math.PI / 4, 0, 0]}
          scale={[8, 5, 1]}
        />
        <Lightformer
          form="circle"
          intensity={0.32}
          position={[-4, 1, -2]}
          scale={[3, 3, 1]}
          color="#6ee7ff"
        />
        <Lightformer
          form="circle"
          intensity={0.22}
          position={[4, 0.5, 2]}
          scale={[3, 3, 1]}
          color="#ff8ab5"
        />
      </Environment>
    </>
  );
});
