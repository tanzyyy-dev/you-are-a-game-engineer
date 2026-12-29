// An actor puts a puppet somewhere in the world: walking paths, trailing a leader, leaping,
// running along walls, being carried. Scripts say what; this decides how the body does it.
import * as T from "three";
import type { Script } from "./clock";
import type { Look, Mood } from "./face";
import { ease, gaits, hold, poses, type Clip, type Gait, type GaitName, type PoseName } from "./moves";
import { mixPose, type Part, type Pose, type Puppet } from "./puppet";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { clamp, damp } = T.MathUtils;
export type Point = [x: number, z: number] | [x: number, y: number, z: number] | T.Vector3;
export const vec = (p: Point) => (p instanceof T.Vector3 ? p.clone() : p.length === 2 ? V(p[0], 0, p[1]) : V(p[0], p[1], p[2]));
const paint = (o: T.Object3D) => ((o as T.Mesh).material as T.MeshStandardMaterial | undefined)?.color;
const turnTo = (a: number, b: number) => ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

type Track = { curve: T.Curve<T.Vector3>; length: number; s: number; want: number; stop: boolean; acc: number; face?: number };
type Lead = { who: Actor; gap: number; side: number; s: number; off: T.Vector3; top: number };
type Layer = { at: (t: number) => Part; t: number; k: number; to: number; speed: number };
export type GoOptions = { gait?: GaitName | Gait; speed?: number; stop?: boolean; acc?: number; face?: number; from?: number };

export class Actor {
  pos = V();
  yaw = 0;
  up = V(0, 1, 0);
  speed = 0;
  run = 0; // metres travelled
  phase = 0;
  turnRate = 9;
  gait: Gait = gaits.walk;
  /** Called as each foot lands. */
  onStep?: (left: boolean, force: number) => void;
  /** Whoever carries this figure, and where. */
  mount?: { host: Actor; bone: string; at: T.Matrix4; k: number };
  /** Set while the body is anywhere but on its feet: being set down, falling, hanging. */
  loose?: { at: T.Vector3; q: T.Quaternion };
  shown = true;
  private base: Clip = hold("stand");
  private t = 0;
  private heading?: number;
  private track?: Track;
  lead?: Lead;
  private trail: { p: T.Vector3; s: number }[] = [];
  private layers = new Map<string, Layer>();
  private air?: { from: T.Vector3; to: T.Vector3; up: number; time: number; t: number };
  watch?: Actor | T.Vector3;
  private eyes = V();
  constructor(
    readonly p: Puppet,
    readonly name: string,
  ) {
    p.root.traverse((o) => void this.own.set(o, { visible: o.visible, scale: o.scale.clone(), color: paint(o)?.clone() }));
  }
  get root() {
    return this.p.root;
  }
  get moving() {
    return !!this.track || !!this.air;
  }

  // --- orders ----------------------------------------------------------------
  /** Stand here at once. */
  put(at: Point, yaw = this.yaw) {
    this.pos.copy(vec(at));
    this.yaw = yaw;
    this.heading = undefined;
    this.track = this.lead = this.air = this.mount = this.loose = undefined;
    this.p.root.scale.set(1, 1, 1);
    this.speed = 0;
    this.up.set(0, 1, 0);
    this.trail = [];
    this.p.snap();
    return this;
  }
  /** Forget the last scene: standing, silent, empty-handed. */
  fresh() {
    this.layers.clear();
    this.put([0, 0], 0);
    this.play("stand");
    this.look();
    this.feel("calm", 60);
    this.p.voice = 0;
    this.p.blinks = true;
    this.p.grasp.L.k = this.p.grasp.R.k = 0;
    const stray: T.Object3D[] = [];
    this.root.traverse((o) => void (this.own.has(o) || stray.push(o)));
    for (const o of stray) o.removeFromParent();
    // What was done to their looks goes no further than the room it was done in.
    for (const [o, { visible, scale, color }] of this.own) {
      o.visible = visible;
      o.scale.copy(scale);
      if (color) paint(o)!.copy(color);
    }
    this.shown = false;
  }
  private own = new Map<T.Object3D, { visible: boolean; scale: T.Vector3; color?: T.Color }>();
  start(points: Point[], o: GoOptions = {}) {
    const list = [this.pos.clone(), ...points.map(vec)];
    const curve = new T.CatmullRomCurve3(list, false, "centripetal");
    curve.arcLengthDivisions = 40 * list.length;
    const g = typeof o.gait === "string" ? gaits[o.gait] : (o.gait ?? gaits.walk);
    if (g !== this.gait || !this.speed) this.p.blend(0.09);
    this.gait = g;
    this.lead = undefined;
    this.air = undefined;
    if (o.from !== undefined) this.speed = o.from;
    this.track = { curve, length: curve.getLength(), s: 0, want: o.speed ?? (g.length * this.p.unit) / g.period, stop: o.stop ?? true, acc: o.acc ?? 9, face: o.face };
  }
  *go(points: Point[], o: GoOptions = {}): Script {
    this.start(points, o);
    const mine = this.track;
    yield () => this.track !== mine;
  }
  pace(speed: number, gait?: GaitName) {
    if (this.track) this.track.want = speed;
    if (gait && gaits[gait] !== this.gait) {
      this.p.blend(0.1);
      this.gait = gaits[gait];
    }
  }
  halt() {
    this.track = undefined;
  }
  /** Walk in someone's footsteps. */
  follow(who: Actor, gap: number, side = 0, gait: GaitName = "patter", top = 6) {
    this.track = this.air = undefined;
    if (gaits[gait] !== this.gait) this.p.blend(0.1);
    this.gait = gaits[gait];
    const s = who.run - this.pos.distanceTo(who.pos);
    this.lead = { who, gap, side, s, off: V(), top };
    this.lead.off.copy(this.pos).sub(who.behind(s, side, V()));
  }
  unfollow() {
    this.lead = undefined;
  }
  /** Point at run-distance s along the way already walked. */
  behind(s: number, side: number, out: T.Vector3) {
    const tr = this.trail;
    let i = tr.length - 1;
    while (i > 0 && tr[i].s > s) i--;
    const a = tr[i] ?? { p: this.pos, s: this.run },
      b = tr[i + 1] ?? { p: this.pos, s: this.run };
    const d = V().subVectors(b.p, a.p);
    if (d.lengthSq() < 1e-8) d.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    else d.normalize();
    const l = b.s - a.s;
    if (l > 1e-5) out.lerpVectors(a.p, b.p, clamp((s - a.s) / l, 0, 1));
    else out.copy(a.p);
    if (s < a.s) out.addScaledVector(d, s - a.s);
    this.way.copy(d);
    return out.addScaledVector(V(d.z, 0, -d.x), side);
  }
  private way = V(0, 0, 1);

  /** Hold a pose or play a clip; gaits lie on top while the feet are moving. */
  play(c: Clip | PoseName | Part, blend = 0.07, alive = 1) {
    this.base = typeof c === "string" ? hold(c, alive) : "at" in c && typeof c.at === "function" ? (c as Clip) : hold(c as Part, alive);
    this.t = 0;
    this.p.blend(blend);
  }
  *perform(c: Clip, blend = 0.05, then?: PoseName | Clip): Script {
    this.play(c, blend);
    const mine = this.base;
    yield c.length;
    if (then && this.base === mine) this.play(then, 0.09);
  }
  /** Extra channels over whatever the body is doing. */
  layer(name: string, part: Part | PoseName | ((t: number) => Part) | null, speed = 10) {
    const l = this.layers.get(name);
    if (!part) {
      if (l) Object.assign(l, { to: 0, speed });
      return;
    }
    const at = typeof part === "function" ? part : typeof part === "string" ? () => poses[part] as Part : () => part;
    this.layers.set(name, { at, t: 0, k: l?.k ?? 0, to: 1, speed });
  }
  turn(yaw: number, rate = 9) {
    this.heading = yaw;
    this.turnRate = rate;
  }
  toward(p: Point | Actor, rate = 9) {
    const q = p instanceof Actor ? p.pos : vec(p);
    this.turn(Math.atan2(q.x - this.pos.x, q.z - this.pos.z), rate);
  }
  look(at?: Point | Actor, k = 1) {
    this.watch = at === undefined ? undefined : at instanceof Actor ? at : vec(at);
    this.p.gazeK = k;
  }
  feel(m: Mood | Look, speed?: number) {
    this.p.feel(m, speed);
  }
  /** Ballistic hop; the pose is the caller's business unless none is given. */
  *leap(to: Point, up: number, time: number, clip?: Clip): Script {
    this.track = this.lead = undefined;
    this.air = { from: this.pos.clone(), to: vec(to), up, time, t: 0 };
    if (clip) this.play(clip, 0.05);
    const mine = this.air;
    yield () => this.air !== mine;
  }

  // --- each step -------------------------------------------------------------
  travel(dt: number) {
    const was = this.pos.clone();
    let face = this.heading;
    const a = this.air,
      w = this.track,
      l = this.lead;
    if (a) {
      a.t += dt;
      const k = clamp(a.t / a.time, 0, 1);
      this.pos.lerpVectors(a.from, a.to, k);
      this.pos.y += a.up * 4 * k * (1 - k);
      if (k >= 1) this.air = undefined;
      this.speed = V().subVectors(a.to, a.from).setY(0).length() / a.time;
    } else if (w) {
      const rest = w.length - w.s;
      const want = w.stop ? Math.min(w.want, Math.sqrt(2 * w.acc * Math.max(0, rest)) + 0.04) : w.want;
      this.speed += clamp(want - this.speed, -w.acc * 1.6 * dt, w.acc * dt);
      if (w.stop) this.speed = Math.min(this.speed, want);
      w.s = Math.min(w.length, w.s + this.speed * dt);
      const u = w.length > 0 ? w.s / w.length : 1;
      w.curve.getPointAt(u, this.pos);
      const d = w.curve.getTangentAt(Math.min(0.9995, u));
      face = w.face ?? this.heading ?? (Math.hypot(d.x, d.z) > 0.05 ? Math.atan2(d.x, d.z) : undefined);
      if (w.s >= w.length - 1e-4) {
        this.track = undefined;
        if (w.stop) this.speed = 0;
      }
    } else if (l) {
      const target = l.who.run - l.gap;
      const v = clamp(l.who.speed + (target - l.s) * 3.2, 0, l.top);
      this.speed = damp(this.speed, v < 0.06 ? 0 : v, 10, dt);
      if (this.speed < 0.02) this.speed = 0;
      l.s += this.speed * dt;
      l.off.multiplyScalar(Math.exp(-dt * (0.5 + this.speed * 1.6)));
      l.who.behind(l.s, l.side, this.pos).add(l.off);
      if (this.speed > 0.05) face = this.heading ?? Math.atan2(l.who.way.x, l.who.way.z);
    } else if (!this.mount) this.speed = damp(this.speed, 0, 22, dt);
    if (!w && !l && !a && this.speed < 0.03) this.speed = 0;
    const moved = was.distanceTo(this.pos);
    if (!this.mount) {
      this.run += moved;
      const last = this.trail[this.trail.length - 1];
      if (!last || this.run - last.s > 0.06) {
        this.trail.push({ p: this.pos.clone(), s: this.run });
        if (this.trail.length > 240) this.trail.shift();
      }
    }
    if (face !== undefined) {
      const k = 1 - Math.exp(-this.turnRate * dt);
      this.yaw += turnTo(this.yaw, face) * k;
      if (this.heading !== undefined && !w && Math.abs(turnTo(this.yaw, this.heading)) < 0.004) this.yaw = this.heading;
    }
    this.place();
  }
  private basis = new T.Matrix4();
  place() {
    const r = this.p.root;
    if (this.mount) return;
    if (this.loose) {
      r.position.copy(this.loose.at);
      r.quaternion.copy(this.loose.q);
      r.visible = this.shown;
      r.updateMatrixWorld(true);
      return;
    }
    const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    f.addScaledVector(this.up, -f.dot(this.up)).normalize();
    r.position.copy(this.pos);
    r.quaternion.setFromRotationMatrix(this.basis.makeBasis(V().crossVectors(this.up, f), this.up, f));
    r.visible = this.shown;
    r.updateMatrixWorld(true);
  }
  /** Decide this frame's pose. */
  act(dt: number) {
    this.t += dt;
    const g = this.gait,
      M = this.p.unit,
      ref = (g.length * M) / g.period;
    const w = clamp(this.speed / (0.55 * ref), 0, 1);
    let goal: Pose = this.base.at(Math.min(this.t, this.base.length));
    if (w > 0 && !this.air && !this.mount) {
      const before = this.phase;
      this.phase += (this.speed * dt) / (g.length * M * Math.max(w, 0.2));
      for (const [mark, left] of [[0, true], [0.5, false]] as const)
        if (Math.floor(this.phase - mark) > Math.floor(before - mark)) this.onStep?.(left, clamp(this.speed / ref, 0.3, 1.4));
      goal = mixPose(goal, g.at(this.phase), ease.soft(w));
    }
    for (const [name, l] of this.layers) {
      l.t += dt;
      l.k = damp(l.k, l.to, l.speed, dt);
      if (l.to === 0 && l.k < 0.004) this.layers.delete(name);
      else goal = mixPose(goal, l.at(l.t), l.k);
    }
    this.p.goal = goal;
    if (this.watch) {
      if (this.watch instanceof Actor) this.watch.head(this.eyes);
      else this.eyes.copy(this.watch);
      this.p.gaze = this.eyes;
    } else this.p.gaze = null;
  }
  ride() {
    const m = this.mount;
    if (!m) return;
    const r = this.p.root;
    const b = m.host.p.bones[m.bone];
    b.updateWorldMatrix(true, false);
    this.basis.multiplyMatrices(b.matrixWorld, m.at);
    this.basis.decompose(r.position, r.quaternion, r.scale);
    this.pos.copy(r.position);
    r.visible = this.shown;
    r.updateMatrixWorld(true);
  }
  head(out = V()) {
    const p = this.p;
    return p.bones.head ? p.where("head", out, 0, 0.26 * (p.unit > 1 ? 1.5 : 1), 0.06) : out.copy(this.pos).setY(this.pos.y + 1);
  }
  forward(out = V()) {
    return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }
}
