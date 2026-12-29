// The same figure again, somewhere else. It costs no more than the drawing: whatever the first one
// does, looks like or wears is what the others do, look like and wear, a moment later if asked.
import * as T from "three";
import type { Actor } from "../actor";
import type { Stage } from "../stage";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
type Frame = { t: number; rel: Float32Array; at: T.Vector3; q: T.Quaternion };
/** Where number i stands and how it is turned, given how the first one stood and was turned `lag`
 *  ago; gives back which way it faces, if that is to be a way of its own. */
export type Formation = (i: number, at: T.Vector3, q: T.Quaternion) => number | void;

/** In the first one's own frame: left, up, forward. */
export const beside = (...spots: [x: number, y: number, z: number][]): Formation => (i, at, q) => void at.add(V(...spots[i % spots.length]).applyQuaternion(q));
/** In the room's frame, whichever way the first one is turned. */
export const around = (...spots: [x: number, y: number, z: number][]): Formation => (i, at) => void at.add(V(...spots[i % spots.length]));
/** Each at a mark of its own. */
export const marks = (...spots: [x: number, y: number, z: number, yaw: number][]): Formation => (i, at) => {
  const [x, y, z, yaw] = spots[i % spots.length];
  at.set(x, y, z);
  return yaw;
};
/** Along the way the first one came: so far behind, and so far to the side. */
export const after = (who: Actor, ...spots: [gap: number, side: number][]): Formation => (i, at) => void who.behind(who.run - spots[i % spots.length][0], spots[i % spots.length][1], at);
/** Each has the one before by the ankle, and hangs a little straighter. */
const HAND = V(0.13, 0.83, 0.24);
export const chain: Formation = (i, at, q) => {
  const up = V(),
    lean = new T.Quaternion();
  for (let j = 0; j <= i; j++) {
    up.copy(Y).applyQuaternion(q);
    q.premultiply(lean.setFromUnitVectors(up, V().copy(up).lerp(Y, 0.62).normalize()));
    at.sub(up.copy(HAND).applyQuaternion(q));
  }
};

export class Echo {
  /** How many of them are about. */
  count = 0;
  /** How much later each does what the one before it does. */
  lag = 0.09;
  formation: Formation = beside([-0.62, 0, -0.1], [0.62, 0, -0.1], [0, 0, -0.62]);
  /** How large number i is, against the first one. */
  size: (i: number) => number = () => 1;
  /** A last word on number i, bone by bone, once it stands where it stands. */
  bend?: (i: number, bones: T.Bone[]) => void;
  readonly root = new T.Group();
  readonly each: { bones: T.Bone[]; meshes: T.SkinnedMesh[] }[] = [];
  private past: Frame[] = [];
  private bones: T.Bone[];
  constructor(
    private s: Stage,
    readonly who: Actor,
    readonly most = 3,
  ) {
    const { skeleton } = who.p.meshes[0];
    this.bones = skeleton.bones;
    for (let i = 0; i < most; i++) {
      const bones = skeleton.bones.map(() => {
        const b = new T.Bone();
        b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
        return b;
      });
      const frame = new T.Skeleton(bones, skeleton.boneInverses),
        meshes = who.p.meshes.map((m) => {
          const c = new T.SkinnedMesh(m.geometry, m.material);
          c.castShadow = c.receiveShadow = true;
          c.frustumCulled = false;
          c.bind(frame, new T.Matrix4());
          this.root.add(c);
          return c;
        });
      this.each.push({ bones, meshes });
    }
    this.enter();
  }
  /** Into this room. */
  enter() {
    if (this.root.parent) return;
    this.past = [];
    this.s.add(this.root);
    this.s.each.add(this.keep);
  }
  private inv = new T.Matrix4();
  private m = new T.Matrix4();
  private to = new T.Matrix4();
  private one = V(1, 1, 1);
  private keep = () => {
    const { who, bones, past } = this,
      { root } = who,
      now = this.s.time;
    root.updateWorldMatrix(true, true);
    const at = V(),
      q = new T.Quaternion(),
      size = V();
    root.matrixWorld.decompose(at, q, size);
    // What the body is doing, apart from where it is doing it.
    const last = past[past.length - 1];
    if (last && (now <= last.t || last.at.distanceTo(at) > 0.9)) past.length = now <= last.t ? past.length - 1 : 0;
    const rel = past.length > 70 ? past.shift()!.rel : new Float32Array(bones.length * 16);
    this.inv.copy(root.matrixWorld).invert();
    bones.forEach((b, i) => this.m.multiplyMatrices(this.inv, b.matrixWorld).toArray(rel, i * 16));
    past.push({ t: now, rel, at, q });
    this.each.forEach(({ bones: mine, meshes }, i) => {
      const on = i < this.count && who.shown;
      for (const m of meshes) m.visible = on;
      if (!on) return;
      const then = now - this.lag * (i + 1);
      let f = past[past.length - 1];
      for (let j = past.length - 1; j >= 0 && past[j].t > then; j--) f = past[j];
      const p = f.at.clone(),
        turn = f.q.clone(),
        yaw = this.formation(i, p, turn);
      if (yaw !== undefined) turn.setFromAxisAngle(Y, yaw);
      this.to.compose(p, turn, this.one.setScalar(this.size(i)));
      mine.forEach((b, j) => b.matrixWorld.multiplyMatrices(this.to, this.m.fromArray(f.rel, j * 16)));
      this.bend?.(i, mine);
    });
  };
}
