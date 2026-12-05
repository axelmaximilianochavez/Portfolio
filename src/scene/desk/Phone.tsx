import { useFocusable } from "@/scene/useFocusable";
import { PHONE } from "./dimensions";
import { PhoneShell } from "./PhoneShell";
import { usePhoneTexture } from "./usePhoneTexture";

/**
 * Phone lying face-up on the desk, payment screen open.
 *
 * Route-specific set dressing — only rendered on the Rakuten route, see the
 * `slug` switch in Workspace.
 *
 * Face-up rather than propped in a stand: the camera looks DOWN at this desk from
 * roughly 35°, which is the one angle where a screen lying flat is fully readable
 * and a screen standing up is edge-on. Rotated off-axis because nobody puts their
 * phone down square to the desk edge.
 *
 * Clickable: it flies the camera to the same shot the palette's "Rakuten Pay on the
 * phone" command uses, which is what makes the screen readable — at this route's
 * framing the whole handset is only about 60px long.
 */
export function Phone({ accent }: { accent: string }) {
  const screen = usePhoneTexture(accent);
  const focus = useFocusable("phone");

  return (
    <group position={[PHONE.x, 0, PHONE.z]} rotation={[0, PHONE.yaw, 0]} {...focus}>
      <PhoneShell screen={screen} />

      {/* Hit volume. The phone is 7cm across and lies flat, so its actual surface
          is a sliver on screen — an invisible box gives the pointer something to
          find without making the handset itself oversized. */}
      <mesh visible={false} position={[0, 0.02, 0]}>
        <boxGeometry args={[PHONE.width + 0.04, 0.05, PHONE.height + 0.04]} />
      </mesh>
    </group>
  );
}
