import { APP_PHONE, PHONE } from "./dimensions";
import { PhoneShell } from "./PhoneShell";
import { useAppIconTexture } from "./useAppIconTexture";
import { useFocusable } from "@/scene/useFocusable";
import type { PoiId } from "@/scene/cameraFocus";

type AppPhoneProps = {
  accent: string;
  /** App name under the icon. */
  name: string;
  /** Icon file in public/. */
  icon: string;
  /** Glow behind the icon, in the icon's own colours. */
  glow: string;
  poi: PoiId;
};

/**
 * A handset propped in a desk stand, showing one app. Used on the THECOO route
 * (Fanicon) and the Landfall project. An easter egg — click it, nothing
 * advertises it.
 *
 * Upright in a stand rather than flat on the desk like the Rakuten one, and not
 * only for variety: leaning back 28° from vertical puts the screen's normal about
 * 28° above horizontal, and this route's camera looks down at roughly 35°, so the
 * two are within ten degrees of each other and the screen is very nearly face-on.
 * A flat phone here would be a readable screen; this is a readable screen you can
 * see from across the room.
 */
export function AppPhone({ accent, name, icon, glow, poi }: AppPhoneProps) {
  const screen = useAppIconTexture(name, accent, icon, glow);
  const focus = useFocusable(poi);

  return (
    <group
      position={[APP_PHONE.x, 0, APP_PHONE.z]}
      rotation={[0, APP_PHONE.yaw, 0]}
      {...focus}
    >
      {/* Stand: a foot with a back leg. The phone's own group pivots at the foot's
          front lip, so leaning it back can't push it through the desk. */}
      <mesh position={[0, 0.004, 0.012]} castShadow receiveShadow>
        <boxGeometry args={[PHONE.width * 0.8, 0.008, 0.05]} />
        <meshStandardMaterial color="#1a1d24" roughness={0.5} metalness={0.4} />
      </mesh>
      {/*
        Back support. NEGATIVE z: the phone leans toward -z, so its back face is on
        that side and a strut at +z stands in front of the screen — which is exactly
        what the first version did, propping the phone from the wrong side and
        covering the icon.
      */}
      <mesh position={[0, 0.03, -0.026]} rotation={[APP_PHONE.lean, 0, 0]} castShadow>
        <boxGeometry args={[PHONE.width * 0.5, 0.06, 0.006]} />
        <meshStandardMaterial color="#1a1d24" roughness={0.5} metalness={0.4} />
      </mesh>

      {/*
        Two nested rotations, and both signs matter.
        
        The shell is authored lying flat with its screen facing +y, so standing it up
        is a quarter turn about x — but POSITIVE, not negative. Rx(+90°) sends +y to
        +z, which is toward the viewer; Rx(-90°) sends it to -z and you get a
        featureless grey slab with the screen pointing at the wall. That was the first
        version.
        
        The outer group then leans the whole assembly back, which has to happen
        outside the stand-up rotation — swap them and it tips sideways instead.
      */}
      <group position={[0, 0.008, 0.004]} rotation={[APP_PHONE.lean, 0, 0]}>
        <group position={[0, PHONE.height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <PhoneShell screen={screen} />
        </group>
      </group>

      {/*
        Hit volume covering phone and stand together.

        Centred on where the LEANED phone actually is, not where an upright one would
        be. Tilting 28° back moves its centre to y 0.073 / z -0.031 — the first
        version sat at z +0.03, a full 6cm in front of the handset, so clicks on the
        screen sailed straight past it.
      */}
      <mesh visible={false} position={[0, 0.072, -0.026]}>
        <boxGeometry args={[PHONE.width + 0.03, 0.15, 0.095]} />
      </mesh>
    </group>
  );
}
