import {
  Bone,
  type BufferGeometry,
  Float32BufferAttribute,
  type Material,
  Matrix4,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from "three";
import { CHAIR, DESK } from "./dimensions";

/**
 * A skeleton for the Meshy model, built in code.
 *
 * The model ships with no rig (Meshy only exports rigs on a paid plan), so this
 * places the bones from measured joint spots, gives every vertex weights from its
 * distance to the nearest bones, and poses the bones each frame: seated, typing,
 * head following the pointer, one arm able to rise.
 */

type V3 = readonly [number, number, number];
type Side = 1 | -1;

/** Joint spots on the model file: metres, feet at 0, 1.75 m tall, facing +z. Measured from cross-sections of the mesh. */
const MODEL = {
  pelvis: [0, 0.84, 0],
  spine: [0, 1.02, 0],
  chest: [0, 1.22, -0.01],
  neck: [0, 1.43, -0.01],
  head: [0, 1.5, 0],
  headTop: [0, 1.75, 0.03],
  shoulder: [0.165, 1.335, -0.03],
  elbow: [0.29, 1.08, -0.02],
  wrist: [0.38, 0.875, 0.01],
  handTip: [0.41, 0.71, 0.04],
  hip: [0.088, 0.8, 0],
  knee: [0.1, 0.43, -0.03],
  ankle: [0.11, 0.1, -0.03],
  toe: [0.12, 0.02, 0.15],
} satisfies Record<string, V3>;

/** Height on the site. Under 1.75 m so the big cartoon head stays close to the old figure's size. */
const HEIGHT = 1.62;
const K = HEIGHT / 1.75;

/** Pelvis on the seat, in the figure's space (desk top at y = 0, facing -z). */
const PELVIS = new Vector3(0, CHAIR.seatY + CHAIR.seatThickness / 2 + 0.12, 0.84);
const FLOOR = -DESK.height;

/** The arm that can rise (same side as the old figure). */
export const GESTURE_SIDE: Side = -1;

/** Forward lean of each torso bone, radians. People at keyboards lean in. */
const LEAN = { pelvis: 0.1, spine: 0.22, chest: 0.32, neck: 0.12 };

/** Raised arm, as directions (authored for the -x arm). */
const RAISED_UPPER = new Vector3(-0.8, 0.55, 0.24).normalize();
const RAISED_FORE = new Vector3(0.3, 0.95, -0.1).normalize();
const RAISED_HAND = new Vector3(0.05, 1, -0.1).normalize();

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const FWD = new Vector3(0, 0, -1);
const DOWN = new Vector3(0, -1, 0);

/** Model point to figure space. `side` mirrors a limb spot to that side of x. */
function toRig([x, y, z]: V3, side: Side | 0 = 0): Vector3 {
  const rx = side === 0 ? -x : side * Math.abs(x);
  return new Vector3(rx * K, (y - MODEL.pelvis[1]) * K + PELVIS.y, -z * K + PELVIS.z);
}

type BoneSpec = {
  name: string;
  parent: string | null;
  joint: Vector3;
  tip: Vector3;
  /** Rough flesh radius around the bone, for skin weights. */
  radius: number;
  side: Side | 0;
};

function boneSpecs(): BoneSpec[] {
  const m = MODEL;
  const list: BoneSpec[] = [
    { name: "pelvis", parent: null, joint: toRig(m.pelvis), tip: toRig(m.spine), radius: 0.15, side: 0 },
    { name: "spine", parent: "pelvis", joint: toRig(m.spine), tip: toRig(m.chest), radius: 0.15, side: 0 },
    { name: "chest", parent: "spine", joint: toRig(m.chest), tip: toRig(m.neck), radius: 0.16, side: 0 },
    { name: "neck", parent: "chest", joint: toRig(m.neck), tip: toRig(m.head), radius: 0.07, side: 0 },
    { name: "head", parent: "neck", joint: toRig(m.head), tip: toRig(m.headTop), radius: 0.12, side: 0 },
  ];
  for (const s of [1, -1] as const) {
    list.push(
      { name: `upper${s}`, parent: "chest", joint: toRig(m.shoulder, s), tip: toRig(m.elbow, s), radius: 0.055, side: s },
      { name: `fore${s}`, parent: `upper${s}`, joint: toRig(m.elbow, s), tip: toRig(m.wrist, s), radius: 0.045, side: s },
      { name: `hand${s}`, parent: `fore${s}`, joint: toRig(m.wrist, s), tip: toRig(m.handTip, s), radius: 0.04, side: s },
      { name: `thigh${s}`, parent: "pelvis", joint: toRig(m.hip, s), tip: toRig(m.knee, s), radius: 0.08, side: s },
      { name: `shin${s}`, parent: `thigh${s}`, joint: toRig(m.knee, s), tip: toRig(m.ankle, s), radius: 0.06, side: s },
      { name: `foot${s}`, parent: `shin${s}`, joint: toRig(m.ankle, s), tip: toRig(m.toe, s), radius: 0.05, side: s },
    );
  }
  return list.map((b) => ({ ...b, radius: b.radius * K }));
}

const seg = new Vector3();
const toPoint = new Vector3();

/** Distance from a point to the segment a→b. */
function segmentDistance(p: Vector3, a: Vector3, b: Vector3): number {
  seg.subVectors(b, a);
  const t = Math.min(1, Math.max(0, toPoint.subVectors(p, a).dot(seg) / seg.lengthSq()));
  return toPoint.copy(a).addScaledVector(seg, t).distanceTo(p);
}

/**
 * Up to four bone weights per vertex from the distance to each bone's surface.
 * Limb bones only reach vertices on their own side of the body.
 */
function skinWeights(geometry: BufferGeometry, specs: BoneSpec[]) {
  const position = geometry.getAttribute("position");
  const count = position.count;
  const indices = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  const v = new Vector3();
  const best: { bone: number; w: number }[] = [];

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(position, i);
    best.length = 0;
    specs.forEach((b, bone) => {
      if (b.side !== 0 && v.x * b.side < -0.01) return;
      const d = Math.max(segmentDistance(v, b.joint, b.tip) - b.radius, 0.004);
      best.push({ bone, w: 1 / d ** 4 });
    });
    best.sort((a, b) => b.w - a.w);
    const top = best.slice(0, 4);
    const sum = top.reduce((total, e) => total + e.w, 0);
    top.forEach((e, k) => {
      indices[i * 4 + k] = e.bone;
      weights[i * 4 + k] = e.w / sum;
    });
  }
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
}

/** Rotation matrix whose x axis is `dir` and whose y axis is `ref` made square to it. */
function basis(dir: Vector3, ref: Vector3, out: Matrix4): Matrix4 {
  const x = dir.clone().normalize();
  const y = ref.clone().addScaledVector(x, -x.dot(ref)).normalize();
  return out.makeBasis(x, y, new Vector3().crossVectors(x, y));
}

/**
 * Two-bone reach from `root` toward `target`, bending toward `pole`. Writes the
 * middle joint into `mid` and the reached end into `end`.
 */
function twoBone(
  root: Vector3,
  target: Vector3,
  l1: number,
  l2: number,
  pole: Vector3,
  mid: Vector3,
  end: Vector3,
) {
  const dir = end.subVectors(target, root);
  const dist = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, dir.length()));
  dir.normalize();
  const a = (l1 * l1 + dist * dist - l2 * l2) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  mid.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  mid.multiplyScalar(h).addScaledVector(dir, a).add(root);
  end.multiplyScalar(dist).add(root);
}

/** What the figure is doing this frame. */
export type Pose = {
  time: number;
  yaw: number;
  pitch: number;
  /** 0 typing, 1 hand raised (gesture arm only). */
  raise: number;
  /** 0..1 how much the raised hand waves. */
  wave: number;
  /** 0 hands on the keyboard, 1 hands resting on the lap. */
  rest: number;
  /** Typing strength per hand, 0..1. */
  typing: Record<Side, number>;
};

type Limb = {
  bones: [Bone, Bone, Bone];
  joints: [Vector3, Vector3, Vector3];
  lengths: [number, number];
  /** Inverse rest bases of the three bones. */
  rest: [Matrix4, Matrix4, Matrix4];
};

export class DeveloperRig {
  readonly mesh: SkinnedMesh;
  /** Seated shoulder spots, for the tap targets. */
  readonly shoulders: [number, number, number][] = [];

  private bones = new Map<string, Bone>();
  private specs = new Map<string, BoneSpec>();
  private arms = new Map<Side, Limb>();
  private legs = new Map<Side, Limb>();

  // Scratch, reused every frame.
  private world = new Map<string, Quaternion>();
  private q = new Quaternion();
  private turn = new Quaternion();
  private m = new Matrix4();
  private v = Array.from({ length: 8 }, () => new Vector3());
  private tmp = new Vector3();
  private hinge = new Vector3();
  private offset = new Vector3();

  constructor(source: BufferGeometry, material: Material) {
    const geometry = source.clone();
    // Model space to figure space: turn to face -z, scale, lift onto the seat.
    geometry.applyMatrix4(
      new Matrix4()
        .makeTranslation(0, PELVIS.y - MODEL.pelvis[1] * K, PELVIS.z)
        .multiply(new Matrix4().makeScale(K, K, K))
        .multiply(new Matrix4().makeRotationY(Math.PI)),
    );

    const specs = boneSpecs();
    const list: Bone[] = [];
    for (const spec of specs) {
      const bone = new Bone();
      bone.name = spec.name;
      const parent = spec.parent ? this.specs.get(spec.parent) : undefined;
      bone.position.copy(spec.joint).sub(parent ? parent.joint : new Vector3());
      if (spec.parent) this.bones.get(spec.parent)?.add(bone);
      this.bones.set(spec.name, bone);
      this.specs.set(spec.name, spec);
      this.world.set(spec.name, new Quaternion());
      list.push(bone);
    }

    skinWeights(geometry, specs);
    const root = list[0];
    root.updateMatrixWorld(true);
    this.mesh = new SkinnedMesh(geometry, material);
    this.mesh.add(root);
    this.mesh.bind(new Skeleton(list));
    this.mesh.castShadow = true;
    // The bind-pose bounds don't follow the bones; skip culling (it's always on screen).
    this.mesh.frustumCulled = false;
    // three still wants a sphere to sort draws. Give it the bind-pose one, or it
    // moves every vertex through the bones on the CPU to make one (slow first frame).
    geometry.computeBoundingSphere();
    if (geometry.boundingSphere) this.mesh.boundingSphere = geometry.boundingSphere;

    for (const s of [1, -1] as const) {
      this.arms.set(s, this.limb([`upper${s}`, `fore${s}`, `hand${s}`], (dir) => dir.clone().cross(FWD), new Vector3(-s, 0, 0)));
      this.legs.set(s, this.limb([`thigh${s}`, `shin${s}`, `foot${s}`], () => X, X));
    }

    this.pose({ time: 0, yaw: 0, pitch: 0, raise: 0, wave: 0, rest: 0, typing: { 1: 0, [-1]: 0 } });
    for (const s of [-1, 1] as const) {
      const p = this.shoulderAt(s, new Vector3());
      this.shoulders.push([p.x, p.y, p.z]);
    }
  }

  /** Builds a three-bone chain. `hinge` gives the reference axis for the first two, `endRef` for the last. */
  private limb(names: [string, string, string], hinge: (dir: Vector3) => Vector3, endRef: Vector3): Limb {
    const specs = names.map((n) => this.specs.get(n) as BoneSpec);
    const rest = specs.map((s, i) => {
      const dir = new Vector3().subVectors(s.tip, s.joint);
      return basis(dir, i < 2 ? hinge(dir) : endRef, new Matrix4()).transpose();
    });
    return {
      bones: names.map((n) => this.bones.get(n) as Bone) as Limb["bones"],
      joints: specs.map((s) => s.joint) as Limb["joints"],
      lengths: [specs[0].joint.distanceTo(specs[1].joint), specs[1].joint.distanceTo(specs[2].joint)],
      rest: rest as Limb["rest"],
    };
  }

  /** Sets a bone's world rotation; the bone stores it relative to its parent. */
  private setWorld(name: string, rotation: Quaternion) {
    const world = this.world.get(name) as Quaternion;
    world.copy(rotation);
    const parent = this.specs.get(name)?.parent;
    const local = (this.bones.get(name) as Bone).quaternion;
    if (parent) local.copy(this.world.get(parent) as Quaternion).invert().multiply(world);
    else local.copy(world);
  }

  /** World rotation that turns a bone's rest basis into the basis (dir, ref). */
  private aim(rest: Matrix4, dir: Vector3, ref: Vector3): Quaternion {
    return this.q.setFromRotationMatrix(basis(dir, ref, this.m).multiply(rest));
  }

  /** Current position of a joint, walking down from the pelvis. */
  private jointAt(name: string, out: Vector3): Vector3 {
    const spec = this.specs.get(name) as BoneSpec;
    if (!spec.parent) return out.copy(spec.joint);
    // Parent first: the recursion reuses the offset scratch.
    this.jointAt(spec.parent, out);
    const parent = this.specs.get(spec.parent) as BoneSpec;
    this.offset.subVectors(spec.joint, parent.joint);
    return out.add(this.offset.applyQuaternion(this.world.get(spec.parent) as Quaternion));
  }

  private shoulderAt(side: Side, out: Vector3): Vector3 {
    return this.jointAt(`upper${side}`, out);
  }

  pose(p: Pose): void {
    const q = this.q;
    const breathe = Math.sin(p.time * 1.4) * 0.012;
    this.setWorld("pelvis", q.setFromAxisAngle(X, -LEAN.pelvis));
    this.setWorld("spine", q.setFromAxisAngle(X, -LEAN.spine));
    this.setWorld("chest", q.setFromAxisAngle(X, -LEAN.chest - breathe));
    this.setWorld("neck", q.setFromAxisAngle(X, -LEAN.neck));
    this.turn.setFromAxisAngle(Y, p.yaw).multiply(q.setFromAxisAngle(X, p.pitch));
    this.setWorld("head", q.copy(this.world.get("neck") as Quaternion).multiply(this.turn));

    for (const s of [1, -1] as const) {
      this.poseArm(s, p);
      this.poseLeg(s);
    }
  }

  private poseArm(s: Side, p: Pose) {
    const arm = this.arms.get(s) as Limb;
    const [shoulder, elbow, wrist, target, upperDir, foreDir, handDir, palm] = this.v;
    this.shoulderAt(s, shoulder);

    // Typing taps: brief strikes with long rests, so it reads as keystrokes.
    const strike = Math.max(
      Math.max(0, Math.sin(p.time * (s > 0 ? 7.3 : 8.9))) ** 8,
      Math.max(0, Math.sin(p.time * (s > 0 ? 6.1 : 5.7) + 2)) ** 8,
    );
    const bob = strike * p.typing[s];

    // Wrist on the keyboard's near edge, or on the lap when rolled back.
    target.set(s * 0.12, 0.045 + bob * 0.012, 0.42).lerp(this.tmp.set(s * 0.13, -0.06, 0.62), p.rest);
    const pole = this.tmp.set(s * 0.6, -1, 0.35).normalize();
    twoBone(shoulder, target, arm.lengths[0], arm.lengths[1], pole, elbow, wrist);

    upperDir.subVectors(elbow, shoulder).normalize();
    foreDir.subVectors(wrist, elbow).normalize();
    handDir.set(0, -0.3 - bob * 0.6, -1).lerp(this.tmp.set(0, -0.6, -1), p.rest).normalize();
    palm.copy(DOWN);

    if (s === GESTURE_SIDE && p.raise > 0.001) {
      const swing = this.q.setFromAxisAngle(Z, Math.sin(p.time * 11) * 0.45 * p.wave);
      upperDir.lerp(RAISED_UPPER, p.raise).normalize();
      foreDir.lerp(this.tmp.copy(RAISED_FORE).applyQuaternion(swing), p.raise).normalize();
      handDir.lerp(this.tmp.copy(RAISED_HAND).applyQuaternion(swing), p.raise).normalize();
      palm.lerp(FWD, p.raise).normalize();
    }

    // Elbow hinge: the plane of the bend, or a sideways axis if the arm is straight.
    const hinge = this.hinge.crossVectors(upperDir, foreDir);
    if (hinge.lengthSq() < 1e-4) hinge.crossVectors(upperDir, FWD);
    hinge.normalize();

    this.setWorld(arm.bones[0].name, this.aim(arm.rest[0], upperDir, hinge));
    this.setWorld(arm.bones[1].name, this.aim(arm.rest[1], foreDir, hinge));
    this.setWorld(arm.bones[2].name, this.aim(arm.rest[2], handDir, palm));
  }

  private poseLeg(s: Side) {
    const leg = this.legs.get(s) as Limb;
    const [hip, knee, ankle, target, , , footDir] = this.v;
    this.jointAt(leg.bones[0].name, hip);
    target.set(s * 0.14, FLOOR + MODEL.ankle[1] * K, 0.5);
    const pole = this.tmp.set(0, 0.35, -1).normalize();
    twoBone(hip, target, leg.lengths[0], leg.lengths[1], pole, knee, ankle);

    this.setWorld(leg.bones[0].name, this.aim(leg.rest[0], this.v[4].subVectors(knee, hip), X));
    this.setWorld(leg.bones[1].name, this.aim(leg.rest[1], this.v[5].subVectors(ankle, knee), X));
    this.setWorld(leg.bones[2].name, this.aim(leg.rest[2], footDir.set(0, -0.25, -1), X));
  }
}
