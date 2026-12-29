// The great toad has no pose book, only a body: it sinks, springs, flies and lands. Scenes
// set a handful of numbers; feet stay planted, the throat and the eyes keep their own time.
import * as T from "three";
import { aimed, reach, rig, type Limb } from "./puppet";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { damp, clamp, lerp } = T.MathUtils;
const AX = V(1, 0, 0),
  AY = V(0, 1, 0),
  AZ = V(0, 0, 1);

type Leg = { limb: Limb; side: 1 | -1; parent: T.Bone; foot: T.Vector3; heel: T.Vector3; pole: T.Vector3; hind: boolean };
export type Body = {
  sink: number; // 0 sitting, 1 pressed flat, negative: pushed up on its legs
  fly: number; // 0 planted, 1 legs flung out behind
  pitch: number; // nose up is negative
  roll: number;
  head: number; // extra nod
  gape: number; // jaw
  puff: number; // throat
  lids: number; // 0 open, 1 shut
  spread: number; // front feet reach forward to land
  grin: number;
};
export class Beast {
  want: Body = { sink: 0, fly: 0, pitch: 0, roll: 0, head: 0, gape: 0, puff: 0, lids: 0, spread: 0, grin: 0 };
  now: Body = { ...this.want };
  /** How quickly the body follows what is asked. */
  speed = 14;
  look = { x: 0, y: 0 };
  voice = 0;
  private legs: Leg[] = [];
  private wobble = { x: 0, v: 0 };
  private blink = [{ t: 1.2, k: 0 }, { t: 1.35, k: 0 }];
  private time = 0;
  /** A bird's front legs are wings: how fast they beat once they are open. */
  beat = 9.5;
  private flap = 0;
  constructor(
    private b: Record<string, T.Bone>,
    private r: Record<string, T.Vector3>,
    private winged = false,
  ) {
    for (const [side, S] of [[1, "L"], [-1, "R"]] as const) {
      for (const [u, l, e, f, parent, hind] of [["thigh", "shank", "heel", "sole", "hips", true], ["up", "lo", "paw", "paw", "chest", false]] as const) {
        const a = r[u + S],
          m = r[l + S],
          z = r[e + S];
        const dir = V().subVectors(z, a).normalize();
        const pole = V().subVectors(m, a);
        pole.addScaledVector(dir, -pole.dot(dir)).normalize();
        this.legs.push({
          limb: rig(b[u + S], b[l + S], b[e + S], r, dir), side, parent: b[parent], hind,
          foot: r[f + S].clone(), heel: V().subVectors(z, r[f + S]), pole,
        });
      }
    }
  }
  /** One eye, then perhaps the other. */
  wink(side: 0 | 1) {
    Object.assign(this.blink[side], { t: 9, k: 1 });
    this.blink[1 - side].t = 9;
  }
  /** Give the belly a shove: landings, take-offs, laughter. */
  jolt(v: number) {
    this.wobble.v += v;
  }
  update(dt: number) {
    this.time += dt;
    const n = this.now,
      w = this.want,
      b = this.b,
      r = this.r;
    for (const k in n) n[k as keyof Body] = damp(n[k as keyof Body], w[k as keyof Body], this.speed, dt);
    const q = this.wobble;
    for (let i = 0; i < 3; i++) {
      q.v += (-q.x * 190 - q.v * 8.5) * (dt / 3);
      q.x += q.v * (dt / 3);
    }
    const j = clamp(q.x, -0.4, 0.4),
      breath = Math.sin(this.time * 1.7);
    const low = n.sink * 0.72 - j * 0.5;
    b.hips.position.set(0, r.hips.y - low * 0.75 + n.fly * 0.1, r.hips.z + n.sink * 0.12);
    b.hips.rotation.set(n.pitch + n.sink * 0.06, 0, n.roll, "YXZ");
    const o = r.hips;
    b.chest.position.set(0, r.chest.y - o.y - low * 0.28 + breath * 0.012, r.chest.z - o.z);
    b.chest.rotation.set(-n.sink * 0.05 + j * 0.12, 0, 0);
    b.head.rotation.set(n.head - n.pitch * 0.35 * n.fly + j * 0.22 + breath * 0.008, this.look.x * 0.1, 0, "YXZ");
    const open = Math.max(n.gape, this.voice * 0.8);
    b.jaw.rotation.x = open * 0.62;
    const s = 1 + 0.05 * breath + 0.05 * Math.max(0, Math.sin(this.time * 9)) * (1 - n.fly) + n.puff * 0.75 + j * 0.3;
    b.sac.scale.set(s, s, s * (1 + n.puff * 0.15));
    b.chest.scale.set(1 + j * 0.16 + n.puff * 0.03, 1 - j * 0.24, 1 + j * 0.1);
    // Eyes: each lid keeps its own time, because it is a toad.
    [["L", 0], ["R", 1]].forEach(([S, i]) => {
      const e = this.blink[i as number];
      e.t -= dt;
      if (e.t < 0) {
        e.t = 2.4 + Math.random() * 3.6;
        e.k = 1;
      }
      e.k = Math.max(0, e.k - dt * 4.2);
      const shut = Math.max(n.lids, Math.sin(Math.min(1, e.k) * Math.PI));
      b["lid" + S].quaternion.setFromAxisAngle(AX, shut * 1.32 - 0.02);
      b["eye" + S].rotation.set(clamp(-this.look.y, -0.4, 0.4), clamp(this.look.x, -0.5, 0.5), 0, "YXZ");
    });
    b.hips.updateMatrix();
    b.chest.updateMatrix();
    const mh = b.hips.matrix,
      mc = new T.Matrix4().multiplyMatrices(mh, b.chest.matrix);
    const flat = new T.Quaternion(),
      own = new T.Quaternion(),
      t = V(),
      p = V();
    if (this.winged) this.wings(dt, Math.max(n.fly, n.spread), j);
    for (const l of this.legs) {
      if (this.winged && !l.hind) continue;
      const m = l.hind ? mh : mc;
      const inv = new T.Matrix4().copy(m).invert();
      m.decompose(t, own, p);
      own.invert();
      // Planted: the toes do not move, the heel rises as the body leaves the ground.
      const rise = l.hind ? clamp(-n.sink * 0.9, 0, 0.9) : 0;
      flat.setFromAxisAngle(AX, rise);
      const spot = V().copy(l.heel).applyQuaternion(flat).add(l.foot);
      if (n.fly > 0.001) {
        const air = l.hind
          ? V(l.side * lerp(1.5, 1.15, n.fly), r.hips.y - 0.95, r.hips.z - 3.35)
          : V(l.side * lerp(1.7, 1.35, n.spread), lerp(1.15, 0.75, n.spread), lerp(0.75, 2.7, n.spread));
        // Fly targets hang on the body, not on the ground.
        air.sub(l.hind ? r.hips : r.chest).applyMatrix4(m);
        spot.lerp(air, n.fly);
      }
      const pole = p.copy(l.pole);
      t.copy(spot).applyMatrix4(inv);
      reach(l.limb, t, pole.applyQuaternion(own).lerp(l.pole, 0.5).normalize());
      const want = l.hind ? new T.Quaternion().setFromAxisAngle(AX, lerp(rise, 1.9, n.fly)) : new T.Quaternion().setFromAxisAngle(AX, lerp(0, lerp(0.9, -0.5, n.spread), n.fly));
      aimed(l.limb, own, want);
    }
  }
  /** Folded along its sides until it leaves the ground: turned flat, swung out, and then up and down. */
  private wings(dt: number, k: number, j: number) {
    const b = this.b,
      q = new T.Quaternion();
    this.flap += dt * this.beat * k;
    for (const [side, S] of [[1, "L"], [-1, "R"]] as const) {
      const at = (lag: number) => Math.sin(this.flap - lag) * k;
      b["up" + S].quaternion.setFromAxisAngle(AZ, side * (at(0) * 0.52 + 0.1 * k + Math.max(0, j) * 0.5))
        .multiply(q.setFromAxisAngle(AY, -side * 1.45 * k))
        .multiply(q.setFromAxisAngle(AZ, side * 1.4 * k));
      b["lo" + S].rotation.y = side * at(0.7) * 0.34;
      b["paw" + S].rotation.y = side * at(1.25) * 0.46;
    }
  }
}
