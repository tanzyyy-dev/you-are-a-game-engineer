// A puppet: skeleton, two-bone reaching for every limb, living face, hair and cloth on springs.
// Poses are plain numbers, so any move can melt into any other.
import * as T from "three";
import { dress, Face, looks, styles, type Look, type Mood } from "./face";
import { Beast } from "./beast";
import { texture, unpack } from "./load";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { clamp, lerp, damp } = T.MathUtils;

/** Hands are given relative to the shoulder in arm lengths: out, up, forward. */
export const channels = [
  "x", "y", "z", "pitch", "yaw", "roll", // hips, metres and radians
  "bend", "twist", "side", // spine
  "nod", "turn", "tilt", // head
  "lo", "lu", "lf", "le", "lb", "lt", "li", "lr", "lh", // left hand: place, elbow swing, wrist bend + twist, curls
  "ro", "ru", "rf", "re", "rb", "rt", "ri", "rr", "rh",
  "ax", "ay", "az", "ap", "aw", "ak", // left foot: offset, pitch, yaw, knee swing
  "bx", "by", "bz", "bp", "bw", "bk",
  "squash", "spin", "sway",
] as const;
export type Channel = (typeof channels)[number];
export type Pose = Record<Channel, number>;
export type Part = Partial<Pose>;
const zero = Object.fromEntries(channels.map((c) => [c, 0])) as Pose;
export const stand: Pose = {
  ...zero,
  lo: 0.42, lu: -0.84, lf: 0.14, li: 0.35, lr: 0.45, lh: 0.2,
  ro: 0.42, ru: -0.84, rf: 0.14, ri: 0.35, rr: 0.45, rh: 0.2,
};
export const pose = (p: Part, base: Part = stand): Pose => ({ ...stand, ...base, ...p });
const pairs: [Channel, Channel][] = [
  ["lo", "ro"], ["lu", "ru"], ["lf", "rf"], ["le", "re"], ["lb", "rb"], ["lt", "rt"], ["li", "ri"], ["lr", "rr"], ["lh", "rh"],
  ["ax", "bx"], ["ay", "by"], ["az", "bz"], ["ap", "bp"], ["aw", "bw"], ["ak", "bk"],
];
/** The same pose seen in a mirror. */
export function flip(p: Part): Part {
  const o: Part = { ...p };
  for (const [a, b] of pairs) {
    if (p[a] !== undefined) o[b] = p[a];
    else delete o[b];
    if (p[b] !== undefined) o[a] = p[b];
    else delete o[a];
  }
  for (const c of ["x", "yaw", "roll", "twist", "side", "turn", "tilt", "sway"] as const)
    if (p[c] !== undefined) o[c] = -p[c]!;
  return o;
}
export const mixPose = (a: Pose, b: Part, k: number) => {
  const o = { ...a };
  for (const c in b) o[c as Channel] = lerp(a[c as Channel], b[c as Channel]!, k);
  return o;
};

// --- Two-bone reach --------------------------------------------------------
export type Limb = {
  upper: T.Bone;
  lower: T.Bone;
  end: T.Bone;
  l1: number;
  l2: number;
  d1: T.Vector3; // rest directions
  d2: T.Vector3;
  r1: T.Quaternion; // inverse rest frames
  r2: T.Quaternion;
  q: T.Quaternion; // result: orientation of the lower bone in the parent's space
};
const m4 = new T.Matrix4(),
  va = V(),
  vb = V(),
  vc = V(),
  vd = V(),
  ve = V(),
  vh = V(),
  qa = new T.Quaternion(),
  qb = new T.Quaternion(),
  qc = new T.Quaternion();
const frame = (d: T.Vector3, h: T.Vector3, out: T.Quaternion) => {
  // Columns: direction, hinge, their cross.
  const w = ve.crossVectors(d, h).normalize();
  const k = vh.crossVectors(w, d);
  return out.setFromRotationMatrix(m4.makeBasis(d, k, w));
};
export function rig(upper: T.Bone, lower: T.Bone, end: T.Bone, at: Record<string, T.Vector3>, flex: T.Vector3): Limb {
  const S = at[upper.name],
    E = at[lower.name],
    W = at[end.name];
  const d1 = E.clone().sub(S),
    d2 = W.clone().sub(E);
  const l1 = d1.length(),
    l2 = d2.length();
  d1.normalize();
  d2.normalize();
  const h = V().crossVectors(d1, flex).normalize();
  return {
    upper, lower, end, l1, l2, d1, d2,
    r1: frame(d1, h, new T.Quaternion()).invert(),
    r2: frame(d2, h, new T.Quaternion()).invert(),
    q: new T.Quaternion(),
  };
}
export function reach(l: Limb, target: T.Vector3, pole: T.Vector3) {
  const S = l.upper.position;
  const u = va.subVectors(target, S);
  const c = clamp(u.length(), Math.abs(l.l1 - l.l2) + 0.012, l.l1 + l.l2 - 0.0015);
  u.normalize();
  const e = vb.copy(pole).addScaledVector(u, -pole.dot(u));
  if (e.lengthSq() < 1e-6) e.set(0, 0, 1).addScaledVector(u, -u.z);
  e.normalize();
  const cos = clamp((l.l1 * l.l1 + c * c - l.l2 * l.l2) / (2 * l.l1 * c), -1, 1);
  const a1 = vc.copy(u).multiplyScalar(cos).addScaledVector(e, Math.sqrt(1 - cos * cos));
  const a2 = vd.copy(u).multiplyScalar(c).addScaledVector(a1, -l.l1).normalize();
  const h = V().crossVectors(e, u).normalize();
  frame(a1, h, qa).multiply(l.r1);
  frame(a2, h, qb).multiply(l.r2);
  l.upper.quaternion.copy(qa);
  l.lower.quaternion.copy(qa).invert().multiply(qb);
  l.q.copy(qb);
}

/** Turn the end of a limb to face as asked, whatever the limb did. own: inverse of the parent's turn. */
export function aimed(l: Limb, own: T.Quaternion, want: T.Quaternion) {
  l.end.quaternion.copy(l.q).invert().multiply(qb.copy(own)).multiply(want);
}

// --- Springs ---------------------------------------------------------------
type Joint = {
  bone: T.Bone;
  axis: T.Vector3;
  length: number;
  now: T.Vector3;
  was: T.Vector3;
  stiff: number;
  drag: number;
  weight: number;
  cos: number; // how far it may lean from where it was modelled
  sin: number;
};
export type SpringSpec = {
  chain: string[];
  tip?: [number, number, number]; // where the last bone ends, model space
  stiff?: number;
  drag?: number;
  weight?: number;
  most?: number; // radians each joint may lean
};

export type Figure = {
  name: keyof typeof styles | string;
  springs: SpringSpec[];
  balls: [bone: string, at: [number, number, number], r: number][];
  /** How much bigger than the ninja: poses are written in the ninja's metres. */
  unit?: number;
  /** Its front legs are wings. */
  winged?: boolean;
};
export const figures: Record<string, Figure> = {
  ninja: {
    name: "ninja",
    springs: [
      { chain: ["tailL", "tailL2"], tip: [0.15, 0.97, -0.5], stiff: 14, drag: 0.1, weight: 5 },
      { chain: ["tailR", "tailR2"], tip: [-0.15, 0.97, -0.5], stiff: 14, drag: 0.1, weight: 5 },
      { chain: ["beltL"], tip: [0.15, 0.27, 0.24], stiff: 9, drag: 0.12, weight: 9 },
      { chain: ["beltR"], tip: [0.078, 0.3, 0.24], stiff: 9, drag: 0.12, weight: 9 },
    ],
    balls: [
      ["head", [0, 1.17, -0.03], 0.4],
      ["chest", [0, 0.64, 0], 0.16],
      ["hips", [0, 0.42, 0.02], 0.2],
    ],
  },
  princess: {
    name: "princess",
    springs: [
      { chain: ["hair1", "hair2", "hair3", "hair4"], tip: [0, 0.23, -0.31], stiff: 9, drag: 0.1, weight: 10 },
      { chain: ["lockL", "loclL"], tip: [0.276, 0.835, 0.2], stiff: 22, drag: 0.14, weight: 6, most: 0.34 }, // beside the eyes, never across them
      { chain: ["lockR", "loclR"], tip: [-0.276, 0.835, 0.2], stiff: 22, drag: 0.14, weight: 6, most: 0.34 },
      { chain: ["pin"], tip: [0.32, 1.15, 0.14], stiff: 5, drag: 0.05, weight: 12 },
      { chain: ["slvL", "slwL"], tip: [0.28, 0.25, 0], stiff: 5, drag: 0.12, weight: 13 },
      { chain: ["slvR", "slwR"], tip: [-0.28, 0.25, 0], stiff: 5, drag: 0.12, weight: 13 },
      { chain: ["bow"], tip: [0, 0.6, -0.23], stiff: 40, drag: 0.2, weight: 0 },
      { chain: ["tailL"], tip: [0.085, 0.31, -0.25], stiff: 10, drag: 0.12, weight: 9 },
      { chain: ["tailR"], tip: [-0.085, 0.31, -0.25], stiff: 10, drag: 0.12, weight: 9 },
    ],
    balls: [
      ["head", [0, 1.12, -0.02], 0.35],
      ["chest", [0, 0.64, 0], 0.15],
      ["hips", [0, 0.42, 0], 0.18],
      ["hips", [0, 0.24, 0], 0.2],
    ],
  },
  guard: {
    name: "guard",
    springs: [
      { chain: ["belly"], tip: [0, 0.47, 0.3], stiff: 34, drag: 0.07, weight: 3 },
      { chain: ["mage"], tip: [0, 1.5, 0.09], stiff: 26, drag: 0.06, weight: 3 },
    ],
    balls: [["head", [0, 1.12, 0], 0.33]],
  },
  oni: {
    name: "oni",
    unit: 1.95,
    springs: [
      { chain: ["maneC", "maneC2"], tip: [0, 1.12, -0.5], stiff: 7, drag: 0.1, weight: 6 },
      { chain: ["maneL"], tip: [0.42, 1.5, -0.2], stiff: 8, drag: 0.1, weight: 6 },
      { chain: ["maneR"], tip: [-0.42, 1.5, -0.2], stiff: 8, drag: 0.1, weight: 6 },
      { chain: ["sodeL"], tip: [0.62, 1.2, -0.01], stiff: 16, drag: 0.16, weight: 9 },
      { chain: ["sodeR"], tip: [-0.62, 1.2, -0.01], stiff: 16, drag: 0.16, weight: 9 },
    ],
    balls: [
      ["head", [0, 2.02, 0.06], 0.3],
      ["chest", [0, 1.28, 0], 0.34],
    ],
  },
  toad: { name: "toad", springs: [], balls: [] },
  // Whoever else may have been hired (src/stage/gags).
  kamo: {
    name: "kamo",
    unit: 1.95,
    springs: [
      { chain: ["sodeL"], tip: [0.62, 1.2, -0.01], stiff: 16, drag: 0.16, weight: 9 },
      { chain: ["sodeR"], tip: [-0.62, 1.2, -0.01], stiff: 16, drag: 0.16, weight: 9 },
    ],
    balls: [
      ["head", [0, 2, -0.05], 0.4],
      ["chest", [0, 1.2, 0], 0.45],
    ],
  },
  duck: { name: "duck", winged: true, springs: [], balls: [] },
};

export type Light = { env: T.Texture | null; strength: number };

/** What a figure is made of: cloth and hair, a face that is drawn, or eyes that burn. */
export function skin(part: string, map: T.Texture, normalMap: T.Texture, orm: T.Texture, face?: Face) {
  const m = new T.MeshStandardMaterial({ map, normalMap, roughnessMap: orm, metalnessMap: orm, aoMap: orm, metalness: 1, roughness: 1 });
  m.shadowSide = T.FrontSide; // hoods and fringes are thin shells: their backs would let slivers of light onto the face
  if (part === "face") face?.wear(m);
  if (part === "glow") {
    m.emissive.set(0xffffff);
    m.emissiveMap = map;
    m.emissiveIntensity = 0.9;
  }
  return dress(m, part === "face", part === "glow");
}

export class Puppet {
  root = new T.Group();
  body = new T.Group();
  bones: Record<string, T.Bone> = {};
  rest: Record<string, T.Vector3> = {};
  face?: Face;
  meshes: T.SkinnedMesh[] = [];
  materials: T.MeshStandardMaterial[] = [];
  /** What the current move asks for, and what is actually shown. */
  goal: Pose = { ...stand };
  now: Pose = { ...stand };
  private drift: Pose = { ...zero }; // fades out after a change of move
  private speed: Pose = { ...zero };
  private pace: Pose = { ...zero };
  private halflife = 0.08;
  /** World points a hand must touch, with how strongly. */
  grasp: { L: { at: T.Vector3; k: number }; R: { at: T.Vector3; k: number } } = {
    L: { at: V(), k: 0 },
    R: { at: V(), k: 0 },
  };
  gaze: T.Vector3 | null = null;
  gazeK = 1;
  private look = { yaw: 0, pitch: 0, vy: 0, vp: 0 };
  mood: Look = { ...looks.calm };
  private shown: Look = { ...looks.calm };
  moodSpeed = 14;
  private blink = { t: 1.5, k: 0 };
  blinks = true;
  voice = 0; // loudness of the line being spoken, 0..1
  vowel = 0; // -1 wide .. 1 round
  wind = V();
  floor = -100;
  private arm!: { L: Limb; R: Limb };
  private leg!: { L: Limb; R: Limb };
  private hinge!: { L: T.Vector3; R: T.Vector3 };
  private chain: Joint[][] = [];
  private springy = true;
  private life = Math.random() * 10;
  private time = 0;
  armL = 0.3;
  legL = 0.31;
  unit = 1;
  /** Set for creatures that are not built like people. */
  beast?: Beast;

  static async load(kind: string, dir: string, half = false) {
    const p = new Puppet();
    const f = figures[kind] ?? { name: kind, springs: [], balls: [] };
    const base = `${dir}/${kind}`;
    const [{ head, geometries }, map, normalMap, orm] = await Promise.all([
      unpack(`${base}.bin`),
      texture(`${base}_c.webp`, true, 4, half),
      texture(`${base}_n.webp`, false, 4, half),
      texture(`${base}_m.webp`, false, 4, half),
    ]);
    const bones = head.bones.map(([n]) => {
      const b = new T.Bone();
      b.name = n;
      p.bones[n] = b;
      return b;
    });
    head.bones.forEach(([n, par, at], i) => {
      p.rest[n] = V(...at);
      const o = par < 0 ? [0, 0, 0] : head.bones[par][2];
      bones[i].position.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]);
      if (par >= 0) bones[par].add(bones[i]);
    });
    p.root.name = kind;
    p.root.add(p.body);
    p.body.add(bones[0]);
    p.root.updateMatrixWorld(true);
    const skeleton = new T.Skeleton(
      bones,
      bones.map((b) => b.matrixWorld.clone().invert()),
    );
    const style = (styles as Record<string, (typeof styles)["ninja"]>)[kind];
    if (style) p.face = new Face(style);
    for (const g of geometries) {
      const m = skin(g.name, map, normalMap, orm, p.face);
      const mesh = new T.SkinnedMesh(g, m);
      mesh.name = g.name;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      p.body.add(mesh);
      mesh.bind(skeleton, new T.Matrix4());
      p.meshes.push(mesh);
      p.materials.push(m);
    }
    p.wire(f);
    return p;
  }

  private wire(f: Figure) {
    const b = this.bones,
      r = this.rest;
    this.unit = f.unit ?? 1;
    if (b.thighL) this.beast = new Beast(b, r, f.winged);
    if (b.armL) {
      const fwd = V(0, 0, 1),
        backw = V(0, 0, -1);
      this.arm = { L: rig(b.armL, b.foreL, b.handL, r, fwd), R: rig(b.armR, b.foreR, b.handR, r, fwd) };
      this.leg = { L: rig(b.legL, b.shinL, b.footL, r, backw), R: rig(b.legR, b.shinR, b.footR, r, backw) };
      this.armL = this.arm.L.l1 + this.arm.L.l2;
      this.legL = this.leg.L.l1 + this.leg.L.l2;
      this.hinge = { L: this.arm.L.d2, R: this.arm.R.d2 };
    }
    for (const s of f.springs) {
      const list: Joint[] = [];
      s.chain.forEach((n, i) => {
        const next = s.chain[i + 1];
        const tip = next ? r[next].clone() : V(...(s.tip ?? [0, 0, 0]));
        const axis = tip.sub(r[n]);
        const length = axis.length();
        list.push({
          bone: b[n], axis: axis.normalize(), length, now: V(), was: V(),
          stiff: s.stiff ?? 10, drag: s.drag ?? 0.1, weight: s.weight ?? 8,
          cos: Math.cos(s.most ?? Math.PI), sin: Math.sin(s.most ?? Math.PI),
        });
      });
      this.chain.push(list);
    }
    this.balls = f.balls.map(([n, at, rad]) => ({ bone: b[n], at: V(...at).sub(r[n]), r: rad, world: V() }));
  }
  balls: { bone: T.Bone; at: T.Vector3; r: number; world: T.Vector3 }[] = [];

  /** Begin a new move: what was on screen a moment ago fades into it. */
  blend(halflife = 0.08) {
    this.halflife = halflife;
    this.fresh = true;
  }
  private fresh = false;
  /** Jump straight to the goal, springs and all. */
  snap() {
    this.drift = { ...zero };
    this.speed = { ...zero };
    this.pace = { ...zero };
    this.fresh = false;
    this.now = { ...this.goal };
    this.springy = true;
    this.shown = { ...this.mood };
  }
  feel(m: Mood | Look, speed = 14) {
    this.mood = typeof m === "string" ? { ...looks[m] } : { ...m };
    this.moodSpeed = speed;
  }

  update(dt: number) {
    this.time += dt;
    const g = this.goal,
      n = this.now;
    // Inertial blending: the leftover difference keeps its momentum and dies away.
    if (this.fresh) {
      this.fresh = false;
      for (const c of channels) {
        this.drift[c] = n[c] - g[c];
        this.speed[c] = this.pace[c];
      }
    }
    const y = 1.3863 / Math.max(this.halflife, 1e-3),
      e = Math.exp(-y * dt);
    for (const c of channels) {
      const d = this.drift[c],
        j = this.speed[c] + d * y;
      this.drift[c] = e * (d + j * dt);
      this.speed[c] = e * (this.speed[c] - j * y * dt);
      const v = g[c] + this.drift[c];
      if (dt > 0) this.pace[c] = clamp((v - n[c]) / dt, -8, 8);
      n[c] = v;
    }
    if (this.arm) this.apply(n, dt);
    if (this.beast) {
      this.beast.voice = this.voice;
      this.beast.update(dt);
    }
    this.express(dt);
  }

  private apply(p: Pose, dt: number) {
    const b = this.bones,
      r = this.rest,
      M = this.unit;
    const breath = Math.sin((this.time + this.life) * 2.1);
    // Whole body: squash about the feet, tumble about the hips.
    const s = 1 + p.squash;
    this.body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    this.body.rotation.set(p.spin, 0, p.sway);
    if (p.spin || p.sway) {
      const c = 0.55 * M;
      this.body.position.set(0, c, 0).sub(va.set(0, c, 0).applyEuler(this.body.rotation));
    } else this.body.position.set(0, 0, 0);
    b.hips.position.set(r.hips.x + p.x * M, r.hips.y + p.y * M, r.hips.z + p.z * M);
    b.hips.rotation.set(p.pitch, p.yaw, p.roll, "YXZ");
    b.spine.rotation.set(p.bend * 0.45, p.twist * 0.45, p.side * 0.45, "YXZ");
    b.chest.rotation.set(p.bend * 0.55 + breath * 0.012, p.twist * 0.55, p.side * 0.55, "YXZ");
    // Head: the asked pose plus whatever it is looking at.
    b.hips.updateMatrix();
    b.spine.updateMatrix();
    b.chest.updateMatrix();
    const chest = this.chestM.multiplyMatrices(b.hips.matrix, b.spine.matrix).multiply(b.chest.matrix);
    this.aim(dt, chest);
    const ny = p.turn + this.look.yaw,
      nx = p.nod + this.look.pitch;
    b.neck.rotation.set(nx * 0.35, ny * 0.35, p.tilt * 0.35, "YXZ");
    b.head.rotation.set(nx * 0.65, ny * 0.65, p.tilt * 0.65 + breath * 0.004, "YXZ");
    // Arms.
    for (const L of [true, false]) {
      const side = L ? 1 : -1,
        l = L ? this.arm.L : this.arm.R,
        hand = L ? b.handL : b.handR;
      const o = L ? p.lo : p.ro,
        u = L ? p.lu : p.ru,
        f = L ? p.lf : p.rf;
      const target = this.tmp.set(o * side, u, f).multiplyScalar(this.armL).add(l.upper.position);
      const g = L ? this.grasp.L : this.grasp.R;
      if (g.k > 0) {
        const w = this.tmp2.copy(g.at);
        this.body.worldToLocal(w);
        w.applyMatrix4(this.inv.copy(chest).invert());
        target.lerp(w, g.k);
      }
      const swing = L ? p.le : p.re;
      const pole = this.tmp3.set((0.55 + Math.sin(swing) * 1.2) * side, -0.55 + Math.max(0, swing) * 0.9, -0.62 + (1 - Math.cos(swing)) * 0.4);
      reach(l, target, pole);
      const tw = (L ? p.lt : p.rt) * side,
        wb = (L ? p.lb : p.rb) * side;
      l.lower.quaternion.multiply(qc.setFromAxisAngle(l.d2, tw * 0.45));
      hand.quaternion.setFromAxisAngle(this.hinge[L ? "L" : "R"], tw * 0.55).multiply(qb.setFromAxisAngle(FZ, wb));
      const curl = (bone: T.Bone | undefined, a: number) => bone && bone.quaternion.setFromAxisAngle(FZ, -a * side);
      const i = L ? p.li : p.ri,
        q = L ? p.lr : p.rr,
        h = L ? p.lh : p.rh;
      const S = L ? "L" : "R";
      curl(b["fa" + S], i * 1.25);
      curl(b["fb" + S], i * 1.75);
      curl(b["ga" + S], q * 1.25);
      curl(b["gb" + S], q * 1.75);
      const t = b["th" + S];
      if (t) t.quaternion.setFromAxisAngle(FZ, -h * 0.7 * side).multiply(qb.setFromAxisAngle(l.d2, h * 0.9 * side));
    }
    // Legs, planted in the body's own space.
    const hq = qc.setFromEuler(b.hips.rotation).invert();
    for (const L of [true, false]) {
      const side = L ? 1 : -1,
        l = L ? this.leg.L : this.leg.R,
        S = L ? "L" : "R";
      const fr = r["foot" + S];
      const pitch = L ? p.ap : p.bp,
        yaw = (L ? p.aw : p.bw) * side;
      const t = this.tmp.set(fr.x + (L ? p.ax : p.bx) * side * M, fr.y + (L ? p.ay : p.by) * M, fr.z + (L ? p.az : p.bz) * M);
      // Rising on the toes lifts the ankle.
      if (pitch > 0) {
        t.y += Math.sin(pitch) * 0.075 * M;
        t.z += (1 - Math.cos(pitch)) * 0.075 * M;
      }
      t.sub(b.hips.position).applyQuaternion(hq);
      const kn = L ? p.ak : p.bk;
      const pole = this.tmp3.set((0.16 + kn) * side + Math.sin(yaw) * 0.6, 0.05, 1).applyQuaternion(hq);
      reach(l, t, pole);
      const want = qa.setFromEuler(this.eul.set(pitch, yaw, 0, "YXZ"));
      b["foot" + S].quaternion.copy(l.q).invert().multiply(qb.copy(hq)).multiply(want);
      const toe = b["toe" + S];
      if (toe) toe.rotation.x = -Math.max(0, pitch) * 0.8;
    }
  }
  private tmp = V();
  private tmp2 = V();
  private tmp3 = V();
  private inv = new T.Matrix4();
  private chestM = new T.Matrix4();
  private eul = new T.Euler();

  private aim(dt: number, chest: T.Matrix4) {
    let yaw = 0,
      pitch = 0,
      gx = 0,
      gy = 0;
    if (this.gaze) {
      const w = this.tmp2.copy(this.gaze);
      this.body.worldToLocal(w);
      w.applyMatrix4(this.inv.copy(chest).invert());
      w.y -= this.rest.head.y - this.rest.chest.y + 0.28;
      const ry = Math.atan2(w.x, w.z),
        rp = -Math.atan2(w.y, Math.hypot(w.x, w.z));
      yaw = clamp(ry, -1.25, 1.25) * 0.86 * this.gazeK;
      pitch = clamp(rp, -0.7, 0.75) * 0.8 * this.gazeK;
      gx = clamp((ry - this.look.yaw) * 1.5, -1, 1) * this.gazeK;
      gy = clamp(-(rp - this.look.pitch) * 1.6, -1, 1) * this.gazeK;
    }
    const w = 11;
    for (const [v, s, to] of [["yaw", "vy", yaw], ["pitch", "vp", pitch]] as const) {
      const a = w * w * (to - this.look[v]) - 2 * w * 0.86 * this.look[s];
      this.look[s] += a * dt;
      this.look[v] += this.look[s] * dt;
    }
    const dart = Math.sin(this.time * 0.9 + this.life) > 0.86 ? 0.16 : 0;
    this.eye.x = damp(this.eye.x, gx + dart * Math.sin(this.life * 9 + this.time * 0.4), 24, dt);
    this.eye.y = damp(this.eye.y, gy, 24, dt);
  }
  private eye = { x: 0, y: 0 };

  private express(dt: number) {
    const s = this.shown,
      m = this.mood;
    for (const k in m) s[k as keyof Look] = damp(s[k as keyof Look], m[k as keyof Look], this.moodSpeed, dt);
    // Behind a mask only the jaw moves.
    if (!this.face) {
      if (this.arm && this.bones.jaw) this.bones.jaw.rotation.x = Math.max(this.voice * 0.62, s.mouth * 0.5) + 0.03 * Math.sin(this.time * 2.1);
      return;
    }
    const b = this.blink;
    b.t -= dt;
    if (b.t < 0) {
      b.t = Math.random() < 0.18 ? 0.22 : 1.6 + Math.random() * 3.4;
      b.k = 1;
    }
    b.k = Math.max(0, b.k - dt * 7.5);
    const shut = this.blinks && s.open > 0.3 ? Math.sin(Math.min(1, b.k) * Math.PI) : 0;
    const v = this.voice;
    this.face.set({
      ...s,
      open: s.open * (1 - shut),
      gx: s.gx + this.eye.x,
      gy: s.gy + this.eye.y,
      mouth: v > 0.02 ? Math.max(0.08, v * 1.05) + s.mouth * 0.25 : s.mouth,
      round: v > 0.02 ? clamp(this.vowel * 0.8 + s.round * 0.3, 0, 1) : s.round,
      wide: v > 0.02 ? s.wide * (1 - this.vowel * 0.16) : s.wide,
      teeth: v > 0.02 ? 0 : s.teeth,
    });
    this.face.uniforms.uTime.value = this.time;
  }

  /** After the figure stands in the world: hair, sleeves and tails catch up. */
  follow(dt: number) {
    this.root.updateMatrixWorld(true);
    for (const c of this.balls) c.bone.localToWorld(c.world.copy(c.at));
    if (!this.chain.length) return;
    const first = this.springy;
    this.springy = false;
    if (dt < 1e-6 && !first) return this.settle();
    const steps = first ? 1 : Math.min(3, Math.max(1, Math.round(dt * 90)));
    const h = dt / steps;
    // Speeds are kept as last step's travel, so a change of clock must rescale them.
    const pace = first ? 0 : h / this.lastH;
    this.lastH = Math.max(h, 1e-5);
    const pw = new T.Quaternion(),
      at = V(),
      dir = V(),
      nxt = V(),
      d = V();
    for (const list of this.chain)
      for (const j of list) {
        const parent = j.bone.parent!;
        parent.updateWorldMatrix(false, false);
        parent.matrixWorld.decompose(at, pw, d);
        at.copy(j.bone.position).applyMatrix4(parent.matrixWorld);
        dir.copy(j.axis).applyQuaternion(pw);
        if (first || j.now.distanceToSquared(at) > 4) {
          j.now.copy(at).addScaledVector(dir, j.length);
          j.was.copy(j.now);
        }
        for (let i = 0; i < steps; i++) {
          nxt.copy(j.now).addScaledVector(d.subVectors(j.now, j.was), Math.max(0, 1 - j.drag) ** (h * 90) * (i ? 1 : pace));
          nxt.addScaledVector(dir, j.stiff * j.length * h * h * 14);
          nxt.y -= j.weight * h * h;
          nxt.addScaledVector(this.wind, h * h);
          for (const c of this.balls) {
            d.subVectors(nxt, c.world);
            const l = d.length();
            if (l < c.r) nxt.addScaledVector(d, (c.r - l) / (l || 1));
          }
          if (nxt.y < this.floor + 0.02) nxt.y = this.floor + 0.02;
          d.subVectors(nxt, at).normalize();
          const lean = d.dot(dir);
          if (lean < j.cos) d.addScaledVector(dir, -lean).normalize().multiplyScalar(j.sin).addScaledVector(dir, j.cos);
          j.was.copy(j.now);
          j.now.copy(at).addScaledVector(d, j.length);
        }
        d.subVectors(j.now, at).normalize();
        qa.setFromUnitVectors(dir, d).multiply(pw); // world orientation
        j.bone.quaternion.copy(pw).invert().multiply(qa);
        j.bone.updateMatrixWorld(true);
      }
  }
  private lastH = 1 / 90;
  /** Time stands still: keep hair and cloth where they hang. */
  private settle() {
    for (const list of this.chain) for (const j of list) j.bone.updateWorldMatrix(true, false);
  }
  /** A frame inside the fist: Y runs out past the thumb, Z towards the knuckles. */
  grip(side: "L" | "R") {
    const name = "grip" + side;
    const hand = this.bones["hand" + side];
    const old = hand.getObjectByName(name);
    if (old) return old;
    const g = new T.Group();
    g.name = name;
    const z = V().subVectors(this.rest["hand" + side], this.rest["fore" + side]);
    z.z = 0;
    z.normalize();
    const y = V(0, 0, 1),
      x = V().crossVectors(y, z);
    g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    // The palm lies on the side the fingers curl towards.
    const palm = V(side === "L" ? z.y : -z.y, side === "L" ? -z.x : z.x, 0);
    g.position.copy(z).multiplyScalar(0.058 * this.unit).addScaledVector(palm, 0.016 * this.unit);
    hand.add(g);
    return g;
  }
  /** World position of a bone (plus an offset in model units). */
  where(name: string, out = V(), dx = 0, dy = 0, dz = 0) {
    const b = this.bones[name];
    return b.localToWorld(out.set(dx, dy, dz));
  }
  lit(env: T.Texture | null, strength = 1) {
    for (const m of this.materials) {
      if (m.envMap !== env) {
        const had = !!m.envMap;
        m.envMap = env;
        if (had !== !!env) m.needsUpdate = true;
      }
      m.envMapIntensity = strength;
    }
  }
  free() {
    this.root.removeFromParent();
    for (const m of this.meshes) m.geometry.dispose();
    const one = this.materials[0];
    one?.map?.dispose();
    one?.normalMap?.dispose();
    one?.roughnessMap?.dispose();
    for (const m of this.materials) m.dispose();
  }
}
const FZ = V(0, 0, 1);
