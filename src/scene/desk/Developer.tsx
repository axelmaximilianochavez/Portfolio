import { useEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Quaternion, Vector3, type Group } from "three";
import { PERSON } from "./dimensions";
import { gesture, toggleThumbsUp } from "./gesture";
import { enterHover, leaveHover } from "./hoverCursor";
import { isReducedMotion } from "@/scene/quality";
import { findEgg } from "@/store/eggs";
import { spinState } from "./chairSpin";
import { aside } from "./gaming";
import { typing } from "./typingSound";

// Lifted off pure black on purpose: at these light levels a #15-value cloth
// reads as a hole in the frame rather than a person.
const CLOTH = "#20242c";
const SKIN = "#4a3f36";
const HAIR = "#14161b";

type Vec = [number, number, number];

/**
 * Joint positions for the typing pose, in the Developer group's space.
 *
 * These were the hardcoded endpoints of the two arm capsules before the arm
 * became a chain, and they are still the only definition of the rest pose — the
 * chain is built so that with every joint at identity the geometry lands exactly
 * where it used to. Translation composes exactly, so "identity == the old pose"
 * is guaranteed by construction rather than matched by eye.
 */
function joints(side: 1 | -1) {
  const z = PERSON.z;
  const sx = PERSON.shoulderHalfWidth;

  return {
    shoulder: new Vector3(side * sx, PERSON.shoulderY, z - 0.02),
    elbow: new Vector3(side * (sx + 0.03), 0.04, z - 0.24),
    wrist: new Vector3(side * PERSON.handSpread, 0.035, PERSON.handZ + 0.05),
  };
}

/**
 * The raised pose: a thumb held up over the shoulder, not at chest height.
 *
 * Two constraints picked this, and neither was negotiable.
 *
 * Visibility: the camera is BEHIND the figure. A thumbs-up at chest height — what a
 * person actually does — is completely hidden by the torso and shoulders from every
 * shot in the rig. The fist has to clear the shoulder line to exist on screen at
 * all.
 *
 * Reach: this arm's bones are stylised, not anatomical — a 34cm "upper arm" and a
 * 23cm forearm. Fold the elbow downward like a real arm and the hand physically
 * cannot get above the shoulder (0.30 down 0.34, back up 0.23, and the wrist still
 * lands at 0.19). So the arm reaches UP, with only a 36° bend left in the elbow.
 * Which is fine: raising a thumb over your shoulder is exactly what someone facing
 * away from you does to say "got it".
 *
 * Both vectors come out of a two-bone IK solve for a wrist at (-0.32, 0.66, 0.80) —
 * 14cm above the head, 36cm above the shoulder — with the elbow poled outward so it
 * drifts away from the head rather than through it. The solve also ray-cast the
 * sightline from all three camera keyframes against the head, hair, torso and chair
 * back to confirm the fist is actually visible from each.
 *
 * Authored as DIRECTIONS, not target positions: a direction plus the existing bone
 * length can only rotate a joint, so retuning these can never stretch the arm.
 */
const RAISED_UPPER = new Vector3(-0.776, 0.581, 0.244).normalize();
const RAISED_FORE = new Vector3(0.681, 0.707, -0.191).normalize();

/**
 * The direction a thumb points, in hand-local space.
 *
 * -z is where the fingers point when the hand is flat, and a raised thumb
 * continues the line of the forearm — so the same axis serves both. The wrist
 * rotation below is then solved to put THIS axis straight up in world space, which
 * is what makes the gesture legible.
 */
const THUMB_AXIS = new Vector3(0, 0, -1);
const WORLD_UP = new Vector3(0, 1, 0);

/** Reused every frame — a fresh quaternion per joint per frame would be garbage. */
const scratch = {
  a: new Quaternion(),
  b: new Quaternion(),
  identity: new Quaternion(),
  sway: new Quaternion(),
  elbowWorld: new Quaternion(),
  axis: new Vector3(),
};

/**
 * A capsule spanning two points, drawn relative to a parent joint sitting at
 * `from`. CapsuleGeometry is built along +Y, so the direction is applied as a
 * rotation from that axis, and `length` is the middle section only — the caps add
 * `radius` at each end.
 */
function Bone({
  from,
  to,
  radius,
  color,
}: {
  from: Vector3;
  to: Vector3;
  radius: number;
  color: string;
}) {
  const { mid, quaternion, span } = useMemo(() => {
    const dir = new Vector3().subVectors(to, from);
    return {
      span: dir.length(),
      mid: dir.clone().multiplyScalar(0.5),
      quaternion: new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        dir.clone().normalize(),
      ),
    };
  }, [from, to]);

  return (
    <mesh position={mid} quaternion={quaternion} castShadow>
      <capsuleGeometry args={[radius, Math.max(0.001, span - radius * 2), 6, 14]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

/** Free-standing bone, for the arm that never moves. */
function Limb({
  from,
  to,
  radius,
  color,
}: {
  from: Vec;
  to: Vec;
  radius: number;
  color: string;
}) {
  // Memoised on the numbers, not on the tuples: a fresh array literal at the call
  // site changes identity every render, which would rebuild the capsule geometry
  // each time.
  const [fx, fy, fz] = from;
  const [tx, ty, tz] = to;
  const a = useMemo(() => new Vector3(fx, fy, fz), [fx, fy, fz]);
  const b = useMemo(() => new Vector3(tx, ty, tz), [tx, ty, tz]);

  return (
    <group position={a}>
      <Bone from={a} to={b} radius={radius} color={color} />
    </group>
  );
}

/**
 * Per-finger strike rates. Deliberately non-harmonic so no two fingers ever
 * lock into a shared rhythm — a repeating pattern reads as a machine, not a
 * person.
 */
const FINGER_FREQ = [6.1, 7.3, 5.7, 8.2];
const FINGER_PHASE = [0, 1.7, 3.1, 4.6];

/**
 * Finger curl at full gesture, in radians.
 *
 * -2.35 (135°), not the 90° that "closed fist" first suggests. A real finger folds
 * at two joints and ends up tucked under the palm; a single capsule bent 90° instead
 * sticks straight out sideways, and under a camera looking down at the scene those
 * four stubs project up the screen and compete with the thumb for the silhouette.
 * Folding them further hides them behind the palm, which leaves the thumb as the
 * only thing breaking the outline — which is the whole point of the gesture.
 */
const FIST = -2.35;

/**
 * One hand: palm, four articulated fingers, and a thumb.
 *
 * Each finger is a group pivoting at the knuckle with the segment offset
 * forward, so rotating the group swings the fingertip down onto the keys the
 * way a real knuckle does — rather than sliding the whole finger through the
 * keycaps.
 *
 * The strike curve is `sin(...)^8`, not a plain sine. A sine spends most of its
 * time mid-travel, which reads as fingers waving; the eighth power collapses it
 * into brief taps with long rests, which reads as keystrokes.
 *
 * `gestures` marks the hand that can leave the keyboard. Only the right one does;
 * the left keeps typing throughout, because both hands stopping reads as the
 * animation having broken rather than as someone making a deliberate gesture.
 */
function Hand({ side, gestures = false }: { side: 1 | -1; gestures?: boolean }) {
  const palm = useRef<Group>(null);
  const fingers = useRef<(Group | null)[]>([]);
  const thumb = useRef<Group>(null);

  useFrame((state) => {
    const pose = gestures ? gesture.pose : 0;
    const t = state.clock.elapsedTime;
    const still = isReducedMotion();

    // The thumb points along -z in BOTH poses — tucked alongside a flat hand, and
    // extended in line with the forearm when raised. It only straightens and stops
    // splaying; the wrist is what turns that axis skyward. Sweeping the thumb
    // itself was the first attempt, and it pointed the thumb sideways.
    if (thumb.current) {
      thumb.current.rotation.x = MathUtils.lerp(-1.25, -1.46, pose);
      // Only a slight outward lean when raised. Splaying it further was an earlier
      // guess at clearing the fist; projecting the joint chain through the actual
      // camera showed it costs vertical rise (24px of thumb above the palm at no
      // splay, 13px at 0.7) and buys almost nothing sideways. Nearly upright wins.
      thumb.current.rotation.z = side * MathUtils.lerp(0.5, 0.18, pose);
    }

    // Ambient typing stops under reduced motion; the gesture does NOT. It was
    // asked for by a click, and a user-initiated change is exactly what the
    // preference still allows — it just arrives without travelling.
    const envelope = still
      ? 0
      : performance.now() / 1000 < typing.until
        ? 1
        : // Slow envelope so typing comes in bursts with pauses for thought, and
          // the two hands are offset so they never burst in unison.
          0.35 + 0.65 * Math.max(0, Math.sin(t * 0.31 + (side > 0 ? 1.2 : 0)));

    // Typing fades out as the hand lifts. A hand tapping keys in mid-air is the
    // most obviously wrong thing this could do.
    // No typing while rolled back from the desk (chair spin, gaming mode).
    const typingWeight = envelope * (1 - pose) * (1 - spinState().back) * (1 - aside.level);

    if (palm.current) {
      palm.current.position.y =
        Math.abs(Math.sin(t * (side > 0 ? 8.9 : 7.3))) * 0.004 * typingWeight;
    }

    for (let i = 0; i < PERSON.fingerCount; i++) {
      const finger = fingers.current[i];
      if (!finger) continue;

      const freq = FINGER_FREQ[i] * (side > 0 ? 1.07 : 1);
      const phase = FINGER_PHASE[i] + (side > 0 ? 2.1 : 0);
      const strike = Math.pow(Math.max(0, Math.sin(t * freq + phase)), 8);

      // The curl blends over the top of the strike, so the fingers close into a
      // fist as the arm rises rather than snapping shut.
      finger.rotation.x = -strike * 0.42 * typingWeight + FIST * pose;
    }
  });

  const cx = side * PERSON.handSpread;

  return (
    <group ref={palm} position={[cx, 0, 0]}>
      {/* Palm */}
      <RoundedBox
        args={[0.082, 0.03, 0.075]}
        radius={0.013}
        smoothness={3}
        position={[0, 0.03, PERSON.handZ]}
        rotation={[0.1, 0, 0]}
        castShadow
      >
        <meshStandardMaterial color={SKIN} roughness={0.8} />
      </RoundedBox>

      {Array.from({ length: PERSON.fingerCount }, (_, i) => {
        const offset = (i - (PERSON.fingerCount - 1) / 2) * PERSON.fingerPitch;
        // Middle fingers are longest; taper toward the edges.
        const taper = 1 - Math.abs(i - 1.2) * 0.09;

        return (
          <group
            key={i}
            ref={(node) => {
              fingers.current[i] = node;
            }}
            position={[offset, PERSON.knuckleY, PERSON.knuckleZ]}
          >
            <mesh
              position={[0, 0, -(PERSON.fingerLength * taper) / 2]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <capsuleGeometry
                args={[PERSON.fingerRadius, PERSON.fingerLength * taper, 4, 10]}
              />
              <meshStandardMaterial color={SKIN} roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/*
        Thumb. Sits on the palm's inner edge — toward the body's midline, so -x for
        the right hand — and pivots at its own base, which lets it swing from
        tucked alongside the hand to straight up.

        Shorter and slightly thicker than the fingers — see the note on
        PERSON.thumbLength for why those numbers are what they are, and for the
        CapsuleGeometry trap that made the first version comically large.
      */}
      <group
        ref={thumb}
        // Rooted near the knuckle end of the palm rather than at the wrist: from
        // the wrist a normally-sized thumb cannot reach past the folded fingers,
        // and the alternative — an oversized thumb — is worse.
        position={[-side * PERSON.thumbX, PERSON.knuckleY, PERSON.handZ - 0.042]}
      >
        <mesh position={[0, PERSON.thumbLength / 2, 0]} castShadow>
          <capsuleGeometry args={[PERSON.thumbRadius, PERSON.thumbLength, 5, 12]} />
          <meshStandardMaterial color={SKIN} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * The gesturing arm, as a joint chain: shoulder → elbow → wrist → hand.
 *
 * Rebuilt from two static capsules into a hierarchy so it can hold more than one
 * pose. The hand is now a CHILD of the wrist rather than a sibling positioned in
 * absolute coordinates — that parenting is what makes it travel with the arm.
 *
 * Joint rotations are derived with `setFromUnitVectors`, from the rest direction
 * to the target direction, rather than authored as Euler triples. Euler angles for
 * a two-bone chain are guesswork; "rotate this bone from pointing there to
 * pointing here" is a claim you can check.
 */
function GesturingArm({ side }: { side: 1 | -1 }) {
  const shoulderJoint = useRef<Group>(null);
  const elbowJoint = useRef<Group>(null);
  const wristJoint = useRef<Group>(null);

  const { shoulder, elbow, wrist, upperTarget, foreTarget, wristTarget } = useMemo(() => {
    const j = joints(side);
    const upperRest = new Vector3().subVectors(j.elbow, j.shoulder).normalize();
    const foreRest = new Vector3().subVectors(j.wrist, j.elbow).normalize();

    // The authored pose is for the right arm; mirror x to use it on the left.
    const flip = (v: Vector3) => new Vector3(side < 0 ? v.x : -v.x, v.y, v.z);

    const upper = new Quaternion().setFromUnitVectors(upperRest, flip(RAISED_UPPER));

    // The elbow is a CHILD of the shoulder, so its local rotation has to undo the
    // shoulder's contribution: local = shoulder⁻¹ · desiredWorld. Omitting that
    // step is the classic way a limb ends up rotated twice.
    const foreWorld = new Quaternion().setFromUnitVectors(foreRest, flip(RAISED_FORE));

    /*
     * Wrist roll, SOLVED rather than authored.
     *
     * The thumb has to end up pointing at the sky, and the hand inherits the
     * forearm's rotation — so the wrist's job is whatever is left over:
     *
     *   hand_world = foreWorld · wrist,  and we want  hand_world · thumbAxis = up
     *   therefore                              wrist · thumbAxis = foreWorld⁻¹ · up
     *
     * Hand-tuned Euler angles would work until the arm pose changed by a degree,
     * at which point the thumb would quietly point somewhere else. This can't
     * drift: retune the arm and the thumb stays vertical.
     */
    const upInForearm = WORLD_UP.clone().applyQuaternion(foreWorld.clone().invert());

    return {
      ...j,
      upperTarget: upper,
      foreTarget: upper.clone().invert().multiply(foreWorld),
      wristTarget: new Quaternion().setFromUnitVectors(THUMB_AXIS, upInForearm),
    };
  }, [side]);

  useFrame((state, delta) => {
    // Advanced here, read by the hand: one number, one owner. Snapped under
    // reduced motion, damped otherwise — the damping is what makes this read as an
    // arm moving rather than a cut between two drawings.
    gesture.pose = isReducedMotion()
      ? gesture.target
      : MathUtils.damp(gesture.pose, gesture.target, 6, delta);

    const pose = gesture.pose;

    shoulderJoint.current?.quaternion.copy(
      scratch.a.slerpQuaternions(scratch.identity, upperTarget, pose),
    );
    elbowJoint.current?.quaternion.copy(
      scratch.b.slerpQuaternions(scratch.identity, foreTarget, pose),
    );
    wristJoint.current?.quaternion.copy(
      scratch.a.slerpQuaternions(scratch.identity, wristTarget, pose),
    );

    // Wave during a chair spin: swing the forearm side to side, around the
    // body's front-back axis.
    const wave = isReducedMotion() ? 0 : spinState().wave * pose;
    if (wave > 0.001 && shoulderJoint.current && elbowJoint.current) {
      scratch.elbowWorld
        .copy(shoulderJoint.current.quaternion)
        .multiply(elbowJoint.current.quaternion)
        .invert();
      scratch.axis.set(0, 0, 1).applyQuaternion(scratch.elbowWorld);
      scratch.sway.setFromAxisAngle(scratch.axis, Math.sin(state.clock.elapsedTime * 11) * 0.45 * wave);
      elbowJoint.current.quaternion.multiply(scratch.sway);
    }
  });

  return (
    <group ref={shoulderJoint} position={shoulder}>
      <Bone from={shoulder} to={elbow} radius={PERSON.armRadius} color={CLOTH} />

      <group ref={elbowJoint} position={new Vector3().subVectors(elbow, shoulder)}>
        <Bone from={elbow} to={wrist} radius={PERSON.armRadius * 0.82} color={CLOTH} />

        <group ref={wristJoint} position={new Vector3().subVectors(wrist, elbow)}>
          {/* Cancels the wrist's absolute position, so that at identity the hand
              lands exactly where it sat when it was a sibling of the arm rather
              than a child of it. */}
          <group position={wrist.clone().negate()}>
            <Hand side={side} gestures />
          </group>
        </group>
      </group>
    </group>
  );
}

/** Pointer position, -1..1 on both axes, from the whole window. */
const pointer = { x: 0, y: 0 };

/**
 * Head and hair, turning toward the mouse. Listens on the window, not the
 * canvas, because page text sits over the canvas and would block its events.
 */
function Head() {
  const head = useRef<Group>(null);
  const z = PERSON.z;
  // Turn around the top of the neck.
  const pivot: Vec = [0, PERSON.neckY + 0.05, z - 0.03];

  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const leave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  }, []);

  useFrame((_state, delta) => {
    const g = head.current;
    if (!g) return;
    const still = isReducedMotion();
    // The figure faces -z, so a pointer on the right (+x) needs a negative yaw.
    const yaw = still ? 0 : MathUtils.clamp(-pointer.x * 0.9, -0.9, 0.9);
    const pitch = still ? 0 : MathUtils.clamp(pointer.y * 0.3, -0.12, 0.25);
    g.rotation.y = MathUtils.damp(g.rotation.y, yaw, 5, delta);
    g.rotation.x = MathUtils.damp(g.rotation.x, pitch, 5, delta);
  });

  return (
    <group ref={head} position={pivot}>
      <group position={[-pivot[0], -pivot[1], -pivot[2]]}>
        {/* Scaled to an ellipsoid, not left as a sphere: a head is narrower than
            it is tall and deeper than it is wide, and a true sphere is what makes
            a stylised figure look balloon-headed. */}
        <mesh
          position={[0, PERSON.headY - 0.01, z - 0.055]}
          scale={[0.86, 1, 1.04]}
          castShadow
        >
          <sphereGeometry args={[PERSON.headRadius, 32, 24]} />
          <meshStandardMaterial color={SKIN} roughness={0.8} />
        </mesh>
        {/* Hair — the camera is behind, so this is most of what's visible */}
        <mesh
          position={[0, PERSON.headY + 0.014, z - 0.042]}
          scale={[0.88, 0.94, 1.04]}
          castShadow
        >
          <sphereGeometry args={[PERSON.headRadius + 0.009, 32, 24]} />
          <meshStandardMaterial color={HAIR} roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Seen from three-quarters behind, a seated person is a head, a shoulder line,
 * forearms, and hands on the keyboard. The chair lives in Chair.tsx.
 */
export function Developer() {
  const z = PERSON.z;
  const sx = PERSON.shoulderHalfWidth;

  return (
    <group position={[PERSON.x, 0, 0]}>
      {/* Torso */}
      <RoundedBox
        args={[PERSON.torsoWidth, PERSON.torsoHeight, PERSON.torsoDepth]}
        radius={0.07}
        smoothness={3}
        position={[0, PERSON.torsoY, z + 0.02]}
        castShadow
      >
        <meshStandardMaterial color={CLOTH} roughness={0.9} />
      </RoundedBox>

      {/*
        Shoulder caps, which double as the click target for the gesture.

        BOTH are clickable, not only the right one. The interaction is "tap them on
        the shoulder", and from behind a stylised figure you cannot tell whose
        shoulder is whose — insisting on the anatomically correct side would mean
        half the taps silently do nothing. The right hand answers either way.

        The invisible sphere is a bigger hit area: the visible cap is 7.5cm across
        and projects to barely twenty pixels at the landing shot.
      */}
      {[-sx, sx].map((x) => (
        <group
          key={x}
          position={[x, PERSON.shoulderY, z]}
          onClick={(event) => {
            event.stopPropagation();
            toggleThumbsUp();
            findEgg("thumbsup");
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            enterHover();
          }}
          onPointerOut={() => leaveHover()}
        >
          <mesh castShadow>
            <sphereGeometry args={[0.075, 20, 16]} />
            <meshStandardMaterial color={CLOTH} roughness={0.9} />
          </mesh>
          <mesh visible={false}>
            <sphereGeometry args={[0.135, 8, 6]} />
          </mesh>
        </group>
      ))}

      {/* Neck and head, nudged toward the desk. People at keyboards lean in,
          and that small forward offset is most of what separates "working" from
          "sitting bolt upright". */}
      <mesh position={[0, PERSON.neckY, z - 0.025]} rotation={[-0.12, 0, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.052, 0.12, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.8} />
      </mesh>
      <Head />

      {/* Left arm — still two static capsules, because it never leaves the keys.
          The elbow sits low and slightly wide, so the forearm angles in to the
          keyboard the way it actually does. */}
      <Limb
        from={[sx, PERSON.shoulderY, z - 0.02]}
        to={[sx + 0.03, 0.04, z - 0.24]}
        radius={PERSON.armRadius}
        color={CLOTH}
      />
      <Limb
        from={[sx + 0.03, 0.04, z - 0.24]}
        to={[PERSON.handSpread, 0.035, PERSON.handZ + 0.05]}
        radius={PERSON.armRadius * 0.82}
        color={CLOTH}
      />
      <Hand side={1} />

      {/* Right arm — the one that can raise. The figure faces -z, so its right
          side is -x: the far side from the camera, which is also why the raised
          pose has to reach high and wide to be visible at all. */}
      <GesturingArm side={-1} />
    </group>
  );
}
