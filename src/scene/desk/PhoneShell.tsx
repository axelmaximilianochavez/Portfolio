import { RoundedBox } from "@react-three/drei";
import { Color, type Texture } from "three";
import { PHONE } from "./dimensions";

/**
 * A handset: body plus lit screen. Shared by every route that puts a phone on the
 * desk, because they differ only in where they sit and what's on the screen.
 *
 * Extracted at the second use rather than copy-pasted, since the fiddly parts are
 * the ones worth having in exactly one place:
 *
 * `radius` must stay under half the smallest dimension. The body is 8mm thick, so
 * anything above 0.004 makes RoundedBox return a deformed lump instead of a rounded
 * box — that silently produced a shiny blob which swallowed the screen the first
 * time, and it's the third time this project has hit the same constraint.
 *
 * The screen is `MeshBasicMaterial`, which ignores lights. A display should: the
 * room is dark and a lit material would go grey along with it. The colour
 * multiplier lifts the brightest parts of an 8-bit canvas past 1 so the bloom pass
 * catches them, the same trick the monitor uses.
 */
export function PhoneShell({ screen }: { screen: Texture }) {
  return (
    <>
      <RoundedBox
        args={[PHONE.width, PHONE.thickness, PHONE.height]}
        radius={0.0035}
        smoothness={3}
        position={[0, PHONE.thickness / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#1b1e25" roughness={0.35} metalness={0.5} />
      </RoundedBox>

      <mesh position={[0, PHONE.thickness + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[PHONE.width * 0.9, PHONE.height * 0.94]} />
        <meshBasicMaterial
          map={screen}
          color={new Color(1.12, 1.12, 1.12)}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
