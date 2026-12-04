import { RoundedBox } from "@react-three/drei";
import { HELMET } from "./dimensions";

const SUIT = "#101216";
const FIG_HELM = "#181b21";
const GLINT = "#2c313a";
const DROID_BODY = "#c9ccd1";
const DROID_TRIM = "#3f6ea8";

/**
 * Desk collectibles for the shelf.
 *
 * Deliberately STYLISED, not faithful reproductions. Two reasons: primitives
 * can't sculpt a real helmet's compound curves at any believable fidelity, and
 * this scene ships on a public portfolio, where an exact trademarked character
 * is worth avoiding. At background scale what actually registers is silhouette —
 * a tall caped figure with a domed helmet, and a squat cylindrical droid — so
 * that's what these are built to read as.
 */

/** Tall caped figure with a flared domed helmet. ~19cm, a display-figure scale. */
export function CapedFigure({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Cape — a cone gives the flared drape in one primitive. Open-ended and
          double-sided so it reads as cloth rather than a solid wedge. */}
      <mesh position={[0, 0.06, -0.012]} castShadow>
        <coneGeometry args={[0.052, 0.135, 18, 1, true]} />
        <meshStandardMaterial color={SUIT} roughness={0.9} side={2} />
      </mesh>

      {/* Torso */}
      <RoundedBox
        args={[0.042, 0.072, 0.028]}
        radius={0.008}
        smoothness={3}
        position={[0, 0.072, 0.006]}
        castShadow
      >
        <meshStandardMaterial color={SUIT} roughness={0.55} metalness={0.25} />
      </RoundedBox>

      {/* Chest panel — the one bright accent, so the silhouette has a focal point */}
      <mesh position={[0, 0.082, 0.021]}>
        <planeGeometry args={[0.018, 0.014]} />
        <meshStandardMaterial color={GLINT} roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Shoulders */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.026, 0.104, 0.004]} castShadow>
          <sphereGeometry args={[0.013, 12, 10]} />
          <meshStandardMaterial color={SUIT} roughness={0.6} />
        </mesh>
      ))}

      {/* Helmet: dome plus a flared skirt, which is the readable part of the
          silhouette at this size. */}
      <mesh position={[0, 0.128, 0.004]} castShadow>
        <sphereGeometry args={[0.019, 18, 14]} />
        <meshStandardMaterial color={FIG_HELM} roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.116, 0.004]} castShadow>
        <cylinderGeometry args={[0.017, 0.024, 0.016, 16]} />
        <meshStandardMaterial color={FIG_HELM} roughness={0.35} metalness={0.5} />
      </mesh>
      {/* Faceplate */}
      <mesh position={[0, 0.126, 0.021]} rotation={[0.15, 0, 0]}>
        <planeGeometry args={[0.02, 0.016]} />
        <meshStandardMaterial color="#0a0b0e" roughness={0.25} metalness={0.6} />
      </mesh>

      {/* Base */}
      <mesh position={[0, 0.004, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.038, 0.042, 0.008, 20]} />
        <meshStandardMaterial color="#0d0e11" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Squat cylindrical droid, ~11cm. */
export function DroidFigure({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Body */}
      <mesh position={[0, 0.038, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.076, 20]} />
        <meshStandardMaterial color={DROID_BODY} roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Dome head */}
      <mesh position={[0, 0.076, 0]} castShadow>
        <sphereGeometry args={[0.026, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={DROID_BODY} roughness={0.4} metalness={0.35} />
      </mesh>
      {/* Blue trim panels */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[
            Math.sin((i / 3) * Math.PI * 2) * 0.0262,
            0.05 - i * 0.014,
            Math.cos((i / 3) * Math.PI * 2) * 0.0262,
          ]}
          rotation={[0, (i / 3) * Math.PI * 2, 0]}
        >
          <planeGeometry args={[0.016, 0.01]} />
          <meshStandardMaterial color={DROID_TRIM} roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      {/* Eye */}
      <mesh position={[0, 0.086, 0.021]} rotation={[0.2, 0, 0]}>
        <circleGeometry args={[0.006, 14]} />
        <meshStandardMaterial color="#12151a" roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Legs */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.024, 0.02, 0]} castShadow>
          <boxGeometry args={[0.012, 0.04, 0.018]} />
          <meshStandardMaterial color={DROID_BODY} roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Snow helmet with goggles pushed up onto it, sitting on the bookshelf top.
 *
 * The goggles are what make it legible. A bare dome at this scale reads as a
 * bowl or a ball; a dark strap band with a wide lens above it is unmistakably a
 * snow helmet, and it takes two extra primitives.
 */
export function SnowHelmet({ position }: { position: [number, number, number] }) {
  const r = HELMET.radius;

  /**
   * The shell is a part-sphere whose lowest point sits above its own origin, so
   * without this the helmet hovered ~5cm over the shelf with its ear pads
   * dangling. Computed rather than eyeballed: the sphere is centred at 0.78r and
   * thetaLength 0.62π reaches 111.6° from the pole, i.e. y = r·cos(111.6°),
   * scaled by the 0.92 squash.
   */
  const drop = r * 0.78 + r * Math.cos(Math.PI * 0.62) * 0.92;

  return (
    <group position={position} rotation={[0, 0.5, 0]}>
      <group position={[0, -drop, 0]}>
      {/* Shell — a part-sphere, squashed slightly and deeper than it is wide,
          which is the actual proportion of a helmet. thetaLength stops it just
          past the equator so it sits like a shell, not a ball. */}
      <mesh position={[0, r * 0.78, 0]} scale={[1, 0.92, 1.1]} castShadow>
        <sphereGeometry args={[r, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color="#20242b" roughness={0.35} metalness={0.2} />
      </mesh>

      {/* Rim around the bottom edge */}
      <mesh position={[0, r * 0.44, 0]} scale={[1, 1, 1.1]} castShadow>
        <torusGeometry args={[r * 0.965, r * 0.05, 10, 28]} />
        <meshStandardMaterial color="#15181d" roughness={0.6} />
      </mesh>

      {/* Ear pads */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * r * 0.9, r * 0.38, 0]} castShadow>
          <sphereGeometry args={[r * 0.3, 14, 10]} />
          <meshStandardMaterial color="#14171c" roughness={0.85} />
        </mesh>
      ))}

      {/* Vents along the crown */}
      {[-0.34, 0, 0.34].map((dx) => (
        <mesh key={dx} position={[dx * r, r * 1.6, r * 0.1]} rotation={[-0.3, 0, 0]}>
          <planeGeometry args={[r * 0.16, r * 0.4]} />
          <meshStandardMaterial color="#0b0d10" roughness={0.9} />
        </mesh>
      ))}

      {/* Goggle strap around the shell, light enough to separate from it */}
      <mesh position={[0, r * 0.95, 0]} rotation={[0.16, 0, 0]} scale={[1, 1, 1.08]}>
        <torusGeometry args={[r * 0.99, r * 0.075, 10, 30]} />
        <meshStandardMaterial color="#4c525c" roughness={0.8} />
      </mesh>

      {/* Goggle lens, a patch lying ON the shell's surface.
       *
       * Two things were wrong first time. The patch was its own sphere floating
       * in front of the helmet rather than concentric with it, and phiStart was
       * 0.72π — in three's SphereGeometry a vertex's z goes as sin(phi), so that
       * span (2.26→4.02 rad) crosses π and wrapped the lens around the BACK of
       * the head. Centring phi on π/2 puts it on the front, and sharing the
       * shell's centre, scale and a radius 1% larger makes it sit flush. */}
      <mesh
        position={[0, r * 0.78, 0]}
        scale={[1, 0.92, 1.12]}
        castShadow
      >
        <sphereGeometry
          args={[r * 1.01, 26, 14, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.38, Math.PI * 0.22]}
        />
        {/* Amber mirror lens. The first pass used #2a1c10, which against a
            #20242b shell was dark-on-dark and invisible — and the goggles are the
            single cue that makes this read as a SNOW helmet rather than a bowl.
            A bright warm mirror is what actually distinguishes it. */}
        <meshStandardMaterial
          color="#a8762c"
          roughness={0.08}
          metalness={0.95}
          side={2}
        />
      </mesh>
      </group>
    </group>
  );
}
