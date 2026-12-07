import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type PointLight } from "three";
import { Staged } from "@/scene/Staged";
import { DESK, ROOM, SCREEN } from "./dimensions";
import { AppPhone } from "./AppPhone";
import { Bookshelf } from "./Bookshelf";
import { Deskmat } from "./Deskmat";
import { EnergyBlade } from "./EnergyBlade";
import { GamingPC } from "./GamingPC";
import { Guitar } from "./Guitar";
import { Globe } from "./Globe";
import { Hologram } from "./Hologram";
import { ModelPlane } from "./ModelPlane";
import { WallStars } from "./WallStars";
import { KeyboardShelf } from "./KeyboardShelf";
import { Lantern } from "./Lantern";
import { Rug } from "./Rug";
import { Snowboards } from "./Snowboards";
import { ComplianceBadge } from "./ComplianceBadge";
import { DevBoard } from "./DevBoard";
import { DeskGamepad } from "./DeskGamepad";
import { gamingHue, isGaming } from "./gaming";
import { lights } from "./lights";
import { Desk } from "./Desk";
import { Headphones } from "./Headphones";
import { Keyboard } from "./Keyboard";
import { Macbook } from "./Macbook";
import { Monitor } from "./Monitor";
import type { ScreenVariant } from "./useScreenTexture";
import { NeonSign } from "./NeonSign";
import { MonitorArm } from "./MonitorArm";
import { Mouse } from "./Mouse";
import { Notebook } from "./Notebook";
import { Phone } from "./Phone";
import { ToyCars } from "./ToyCars";
import { Peripherals } from "./Peripherals";
import { ScreenBar } from "./ScreenBar";
import { Seat } from "./Seat";
import { Speakers } from "./Speakers";

/** Wall glow strength with the room lights on. */
const WASH = 2.4;

/** Routes whose monitor shows something other than the web dashboard. */
const SCREENS: Record<string, ScreenVariant> = {
  chillroom: "game",
  landfall: "travel",
  "holocron-archive": "space",
};

type WorkspaceProps = {
  accent: string;
  /** Text for the wall's neon sign — the current route's company. */
  label: string;
  /** Current company or project route, or null. Drives the route-specific props below. */
  slug: string | null;
  /** Called once every part is mounted. */
  onBuilt: () => void;
};

/**
 * The whole diorama. Origin is the centre of the desk surface, so the floor
 * sits at -DESK.height and everything else is placed in real metres.
 */
export function Workspace({ accent, label, slug, onBuilt }: WorkspaceProps) {
  const spill = useRef<PointLight>(null);
  const wash = useRef<PointLight>(null);
  const tint = useRef(new Color(accent));
  const wanted = useRef(new Color());

  useFrame((state, delta) => {
    if (wash.current) wash.current.intensity = WASH * lights.level;
    if (!spill.current) return;

    // The screen's light on the room. Flickering it very slightly sells it as
    // a live display rather than a lamp with a picture taped to it.
    const t = state.clock.elapsedTime;
    spill.current.intensity = 2.8 + Math.sin(t * 3.1) * 0.05 + Math.sin(t * 7.7) * 0.03;

    wanted.current.set(accent);
    tint.current.lerp(wanted.current, 1 - Math.exp(-3 * delta));
    // Mostly neutral white with a wash of the route's accent.
    spill.current.color.set("#cfe6ff").lerp(tint.current, 0.35);
    // In gaming mode the screen's light cycles with the RGB.
    if (isGaming()) spill.current.color.setHSL(gamingHue(), 0.55, 0.62);
  });

  return (
    <group>
      {/* One part per task, so building the room doesn't freeze the page. */}
      <Staged onDone={onBuilt}>
        <Bookshelf />
        <KeyboardShelf />
        <Snowboards />
        <Rug />
        <Lantern />
        <Guitar />
        <NeonSign label={label} accent={accent} />
        <Desk />
        <Deskmat />
        <GamingPC />
        <Monitor accent={accent} variant={SCREENS[slug ?? ""] ?? "web"} />
        <MonitorArm />
        <ScreenBar />
        <Keyboard />
        <Mouse />
        <Speakers />
        <Headphones />
        <Notebook />
        <Macbook />
        <Peripherals />
        <Seat />

        {/* Home only: other routes put their own props in that spot. */}
        {slug === null && <DeskGamepad />}

        {/* Route-specific set dressing. Mounted and unmounted with the route, which
            is cheap here: both are a handful of boxes and one canvas texture each,
            and neither is on the critical path for the other routes. */}
        {slug === "rakuten" && (
          <>
            <Phone accent={accent} />
            <ComplianceBadge accent={accent} />
          </>
        )}

        {slug === "woven-by-toyota" && (
          <>
            <ToyCars />
            <DevBoard />
          </>
        )}

        {slug === "thecoo" && (
          <AppPhone accent={accent} name="Fanicon" icon="/fanicon-icon.png" glow="#f2724b" poi="fanicon" />
        )}

        {/* Side projects. */}
        {slug === "landfall" && (
          <>
            <AppPhone
              accent={accent}
              name="Landfall"
              icon="/projects/landfall/icon.svg"
              glow="#ff6a3d"
              poi="landfall"
            />
            <ModelPlane accent={accent} />
            <Globe accent={accent} />
          </>
        )}

        {slug === "holocron-archive" && (
          <>
            <Hologram accent={accent} />
            <WallStars />
            <EnergyBlade />
          </>
        )}

        {/* Screen spill: the key light for the person and keyboard. */}
        <pointLight
          ref={spill}
          position={[0, SCREEN.centreY, SCREEN.z + 0.35]}
          distance={3}
          decay={1.7}
        />

        {/* Warm glow high on the back wall, like a ceiling lamp. Makes the room
            feel lit, not just the desk. No shadows, so it costs very little. */}
        <pointLight
          ref={wash}
          position={[0.1, 1.75, ROOM.wallZ + 0.6]}
          intensity={WASH}
          distance={3.4}
          decay={1.6}
          color="#ffb877"
        />

        {/* Back wall — gives the bookshelf something to stand against, and stops
            the upper half of the wide shot being a pure black void. Dark warm
            brown, so it only shows where light actually reaches it. */}
        <mesh position={[0, -DESK.height + ROOM.wallHeight / 2, ROOM.wallZ]} receiveShadow>
          <planeGeometry args={[ROOM.wallWidth, ROOM.wallHeight]} />
          <meshStandardMaterial color="#2e231b" roughness={0.95} />
        </mesh>

        {/* Floor */}
        <mesh
          position={[0, -DESK.height, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#1c1510" roughness={0.95} />
        </mesh>
      </Staged>
    </group>
  );
}
