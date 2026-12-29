// The three performers: jointed carved figures with planted feet, cloth and gaze.
import * as T from "three";
import { Kit, surface, type Mat } from "./surface";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const mix = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp;
const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
export type Role = "shinobi" | "princess" | "sentry";
export type Face =
  | "calm"
  | "half"
  | "closed"
  | "smile"
  | "wide"
  | "worry"
  | "fierce"
  | "tender";
const faces: Face[] = [
  "calm",
  "half",
  "closed",
  "smile",
  "wide",
  "worry",
  "fierce",
  "tender",
];

// --- Painted faces ---------------------------------------------------------
function paint(role: Role) {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S * 4;
  c.height = S * 2;
  const g = c.getContext("2d")!;
  g.lineCap = "round";
  const ink = role === "princess" ? "#2a1220" : "#150d14";
  faces.forEach((f, k) => {
    g.save();
    g.translate((k % 4) * S + S / 2, Math.floor(k / 4) * S);
    for (const s of [-1, 1]) {
      const x = s * (role === "princess" ? 47 : 44),
        y = role === "princess" ? 131 : 112;
      const w = role === "princess" ? 25 : 21;
      const open =
        { calm: 1, half: 0.5, closed: 0, smile: 0, wide: 1.22, worry: 0.92, fierce: 0.66, tender: 0.72 }[f] *
        (role === "princess" ? 28 : 18);
      if (open > 0) {
        g.save();
        g.beginPath();
        g.moveTo(x - w, y + 2);
        g.quadraticCurveTo(x, y - open * 1.7, x + w, y - (role === "princess" ? 0 : s * -3));
        g.quadraticCurveTo(x, y + open * 1.25, x - w, y + 2);
        g.clip();
        g.fillStyle = "#f7efe6";
        g.fillRect(x - 40, y - 50, 80, 100);
        const r = role === "princess" ? 20 : 14;
        const iris = g.createRadialGradient(x, y + 4, 2, x, y, r);
        iris.addColorStop(0, role === "sentry" ? "#d78a2c" : role === "princess" ? "#8d4a4b" : "#4e5a86");
        iris.addColorStop(1, role === "sentry" ? "#54200c" : "#1c0d1a");
        g.fillStyle = iris;
        g.beginPath();
        g.ellipse(x, y - 1, r * 0.88, r, 0, 0, 7);
        g.fill();
        g.fillStyle = "#0c0710";
        g.beginPath();
        g.ellipse(x, y - 1, r * 0.4, r * 0.5, 0, 0, 7);
        g.fill();
        g.fillStyle = "#fff";
        g.beginPath();
        g.ellipse(x + 5, y - 7, 4.4, 5, 0, 0, 7);
        g.ellipse(x - 5, y + 6, 2, 2.2, 0, 0, 7);
        g.fill();
        g.fillStyle = "#28101c66";
        g.fillRect(x - 40, y - 50, 80, 50 - open * 0.62);
        g.restore();
      }
      g.strokeStyle = ink;
      g.lineWidth = role === "princess" ? 5.6 : 5;
      g.beginPath();
      if (open > 0) {
        g.moveTo(x - w - (s < 0 ? 4 : 0), y + (s < 0 ? -1 : 2));
        g.quadraticCurveTo(x, y - open * 1.72, x + w + (s > 0 ? 4 : 0), y + (s > 0 ? -1 : 2));
      } else {
        const bow = f === "smile" ? -13 : 11;
        g.moveTo(x - w, y + (f === "smile" ? 5 : 1));
        g.quadraticCurveTo(x, y + bow, x + w, y + (f === "smile" ? 5 : 1));
      }
      g.stroke();
      if (role === "princess") {
        g.lineWidth = 2.6;
        for (const q of [0, 1]) {
          g.beginPath();
          g.moveTo(x + s * (w - 1 - q * 5), y - 2 - q * 5);
          g.lineTo(x + s * (w + 7 - q * 3), y - 8 - q * 6);
          g.stroke();
        }
      }
      // Brows carry most of the emotion at a distance.
      const tilt =
        { calm: 0, half: 0, closed: 0, smile: -2, wide: -3, worry: -10, fierce: 11, tender: -5 }[f] +
        (role === "princess" ? 0 : 5);
      const up = { wide: 8, worry: 4, fierce: -5, smile: 4 }[f as string] ?? 0;
      g.lineWidth = role === "princess" ? 5 : 8;
      g.strokeStyle = role === "princess" ? "#3a1c28cc" : ink;
      g.beginPath();
      g.moveTo(x - s * 17, y - 33 - up + tilt);
      g.quadraticCurveTo(x, y - 42 - up, x + s * 21, y - 34 - up - tilt * 0.5);
      g.stroke();
      if (role === "princess") {
        const b = g.createRadialGradient(s * 62, 160, 2, s * 62, 160, 24);
        b.addColorStop(0, f === "smile" || f === "tender" ? "#ff6a6a77" : "#ff7a7044");
        b.addColorStop(1, "#ff7a7000");
        g.fillStyle = b;
        g.fillRect(s * 62 - 26, 130, 52, 60);
      }
    }
    if (role === "princess") {
      g.strokeStyle = "#b86a5c";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-2, 160);
      g.quadraticCurveTo(3, 164, 5, 160);
      g.stroke();
    }
    g.restore();
  });
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.repeat.set(0.25, 0.5);
  t.anisotropy = 4;
  return t;
}
function lips() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  for (const [i, w, h, smile] of [
    [0, 9, 3.5, 1],
    [1, 13, 3.5, 5],
    [2, 8, 6, 1],
    [3, 10, 10, 2],
  ]) {
    const x = i * 128 + 64;
    g.fillStyle = i > 1 ? "#5c1420" : "#b52a36";
    g.beginPath();
    g.moveTo(x - w, 64 - smile);
    g.quadraticCurveTo(x, 64 - h * 0.5 + smile, x + w, 64 - smile);
    g.quadraticCurveTo(x, 64 + h * 2 + smile, x - w, 64 - smile);
    g.fill();
    if (i > 1) {
      g.strokeStyle = "#c03440";
      g.lineWidth = 3;
      g.stroke();
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.repeat.set(0.25, 1);
  return t;
}
const RX = 0.158,
  RY = 0.196,
  RZ = 0.172;
/** Head form: rounded crown, narrower jaw. */
function carve(g: T.BufferGeometry, grow = 1) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const jaw = y < 0 ? 1 - 0.34 * (-y) ** 1.7 : 1;
    p.setXYZ(
      i,
      x * RX * jaw * grow,
      y * RY * grow,
      z * RZ * (y < 0 ? 1 - 0.12 * y * y : 1) * grow + (y < 0 ? 0.012 * -y : 0),
    );
  }
  g.computeVertexNormals();
  return g;
}
const skull = (d = 28) => new T.SphereGeometry(1, d, Math.round(d * 0.75));
/** Shell around the head with an opening cut out by a predicate on unit-sphere coordinates. */
function shell(grow: number, cut: (x: number, y: number, z: number) => boolean) {
  const g = new T.SphereGeometry(1, 84, 60);
  const p = g.attributes.position,
    index = g.index!.array,
    keep: number[] = [];
  // Whole quads only, so the opening follows the grid instead of a sawtooth.
  for (let i = 0; i < index.length; ) {
    const count = i < 84 * 3 || i >= index.length - 84 * 3 ? 3 : 6;
    const t = [...index.slice(i, i + count)];
    const m = [0, 1, 2].map(
      (a) => t.reduce((s, v) => s + p.getComponent(v, a), 0) / count,
    );
    if (!cut(m[0], m[1], m[2])) keep.push(...t);
    i += count;
  }
  g.setIndex(keep);
  const inside = g.clone();
  inside.setIndex(
    keep.map((_, i) => keep[i - (i % 3) + [0, 2, 1][i % 3]]),
  );
  return [carve(g, grow), carve(inside, grow * 0.985)];
}

// --- Cloth ------------------------------------------------------------------
type RibbonShape = {
  n: number;
  length: number;
  width: number[];
  thick: number;
  drag?: number;
  weight?: number;
};
export class Ribbon {
  mesh: T.Mesh;
  private p: T.Vector3[] = [];
  private q: T.Vector3[] = [];
  private ring = 8;
  private acc = 0;
  private still = true;
  private axis = V(1, 0, 0);
  constructor(
    scene: T.Object3D,
    mat: Mat,
    private s: RibbonShape,
  ) {
    for (let i = 0; i < s.n; i++) {
      this.p.push(V());
      this.q.push(V());
    }
    const kit = new Kit();
    // Tube topology; positions are rewritten each frame.
    const g = new T.PlaneGeometry(1, s.length, this.ring, s.n - 1);
    kit.add(mat, g, 0, 0, 0, { uv: [s.width[0] * 4, s.length * 2] });
    this.mesh = kit.build(scene);
    this.mesh.material = surface(true);
    this.mesh.frustumCulled = false;
  }
  reset() {
    this.still = true;
  }
  update(
    dt: number,
    anchor: T.Vector3,
    side: T.Vector3,
    rest: T.Vector3,
    balls: [T.Vector3, number][],
    wind: T.Vector3,
    floor: number,
  ) {
    const { n, length } = this.s;
    const seg = length / (n - 1);
    if (this.still || this.p[0].distanceTo(anchor) > 1.6) {
      this.p.forEach((v, i) => {
        v.copy(anchor).addScaledVector(rest, seg * i);
        this.q[i].copy(v);
      });
      this.still = false;
    }
    this.acc = Math.min(this.acc + dt, 0.1);
    const d = V();
    while (this.acc >= 1 / 90) {
      this.acc -= 1 / 90;
      const h2 = (1 / 90) ** 2;
      const drag = this.s.drag ?? 0.94;
      for (let i = 1; i < n; i++) {
        const v = this.p[i],
          o = this.q[i];
        d.subVectors(v, o).multiplyScalar(drag);
        o.copy(v);
        v.add(d);
        v.y -= (this.s.weight ?? 6) * h2;
        v.addScaledVector(wind, h2 * (0.4 + i / n));
      }
      this.p[0].copy(anchor);
      for (let k = 0; k < 5; k++) {
        for (let i = 1; i < n; i++) {
          d.subVectors(this.p[i], this.p[i - 1]);
          const l = d.length() || 1e-5;
          d.multiplyScalar((l - seg) / l);
          if (i > 1) {
            this.p[i - 1].addScaledVector(d, 0.5);
            this.p[i].addScaledVector(d, -0.5);
          } else this.p[i].sub(d);
        }
        // First joint keeps some of its rest direction: a tied knot, a hair root.
        d.copy(anchor).addScaledVector(rest, seg);
        this.p[1].lerp(d, 0.12);
        for (let i = 1; i < n; i++) {
          for (const [c, r] of balls) {
            d.subVectors(this.p[i], c);
            const l = d.length();
            if (l < r) this.p[i].addScaledVector(d, (r - l) / (l || 1));
          }
          if (this.p[i].y < floor) this.p[i].y = floor;
        }
      }
    }
    this.axis.copy(side).normalize();
    const pos = this.mesh.geometry.attributes.position as T.BufferAttribute,
      nor = this.mesh.geometry.attributes.normal as T.BufferAttribute;
    const t = V(),
      b = V(),
      w = V();
    for (let i = 0; i < n; i++) {
      t.subVectors(this.p[Math.min(n - 1, i + 1)], this.p[Math.max(0, i - 1)]).normalize();
      w.copy(this.axis).addScaledVector(t, -this.axis.dot(t)).normalize();
      b.crossVectors(w, t);
      const f = (i / (n - 1)) * (this.s.width.length - 1),
        k = Math.min(this.s.width.length - 2, Math.floor(f));
      const half = mix(this.s.width[k], this.s.width[k + 1], f - k) / 2,
        thick = (this.s.thick / 2) * (i === n - 1 ? 0.3 : 1);
      for (let j = 0; j <= this.ring; j++) {
        const a = (j / this.ring) * Math.PI * 2;
        const c = Math.cos(a),
          s = Math.sin(a);
        const at = i * (this.ring + 1) + j;
        pos.setXYZ(
          at,
          this.p[i].x + w.x * c * half + b.x * s * thick,
          this.p[i].y + w.y * c * half + b.y * s * thick,
          this.p[i].z + w.z * c * half + b.z * s * thick,
        );
        const nx = c * thick,
          ny = s * half,
          l = Math.hypot(nx, ny) || 1;
        nor.setXYZ(
          at,
          (w.x * nx + b.x * ny) / l,
          (w.y * nx + b.y * ny) / l,
          (w.z * nx + b.z * ny) / l,
        );
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}

// --- Two-bone limb ------------------------------------------------------------
const lu = V(),
  lp = V(),
  la = V(),
  lb = V(),
  lx = V(),
  ly = V(),
  lz = V(),
  lm = new T.Matrix4(),
  lq = new T.Quaternion();
function limb(
  upper: T.Object3D,
  lower: T.Object3D,
  target: T.Vector3,
  pole: T.Vector3,
  l1: number,
  l2: number,
  fold = 1, // knees fold back, elbows forward
) {
  lu.subVectors(target, upper.position);
  const c = clamp(lu.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002);
  lu.normalize();
  lp.copy(pole).addScaledVector(lu, -pole.dot(lu)).normalize();
  const cos = clamp((l1 * l1 + c * c - l2 * l2) / (2 * l1 * c), -1, 1);
  la.copy(lu)
    .multiplyScalar(cos)
    .addScaledVector(lp, Math.sqrt(1 - cos * cos));
  lb.copy(lu).multiplyScalar(c).addScaledVector(la, -l1).normalize();
  // Hinge axis perpendicular to the bend plane.
  lx.crossVectors(lp, lu).normalize().multiplyScalar(fold);
  ly.copy(la).negate();
  lz.crossVectors(lx, ly);
  upper.quaternion.setFromRotationMatrix(lm.makeBasis(lx, ly, lz));
  ly.copy(lb).negate();
  lz.crossVectors(lx, ly);
  lq.setFromRotationMatrix(lm.makeBasis(lx, ly, lz));
  lower.quaternion.copy(upper.quaternion).invert().multiply(lq);
}

// --- Pose -------------------------------------------------------------------
export type Pose = {
  crouch: number;
  lean: number;
  bend: number;
  twist: number;
  nod: number;
  tilt: number;
  lift: number; // whole figure above the ground
  topple: number; // rotation about the heels
  split: number; // fore-aft foot stance
  spread: number;
  left: [number, number, number];
  right: [number, number, number];
  aim: [number, number, number]; // weapon direction in torso space
};
const rest: Record<Role, Pose> = {
  shinobi: {
    crouch: 0.03, lean: 0.03, bend: 0, twist: 0, nod: 0, tilt: 0, lift: 0, topple: 0, split: 0.03, spread: 0.1,
    left: [0.25, -0.06, 0.07], right: [-0.25, -0.06, 0.07], aim: [-0.2, -0.5, 0.8],
  },
  princess: {
    crouch: 0.02, lean: 0.02, bend: 0, twist: 0, nod: 0.05, tilt: 0, lift: 0, topple: 0, split: 0, spread: 0.05,
    left: [0.05, 0.1, 0.2], right: [-0.05, 0.09, 0.21], aim: [0, 1, 0],
  },
  sentry: {
    crouch: 0.03, lean: 0.02, bend: 0, twist: 0, nod: 0.02, tilt: 0, lift: 0, topple: 0, split: 0.02, spread: 0.13,
    left: [0.3, -0.04, 0.08], right: [-0.34, 0.16, 0.17], aim: [0, 1, 0.04],
  },
};
export type Act = Partial<Pose> & {
  speed?: number; // how quickly the pose is taken
  face?: Face;
  talk?: boolean;
  look?: T.Vector3 | null;
  hold?: "left" | "right"; // hand that reaches a world point
  touch?: T.Vector3;
  drawn?: boolean;
  arms?: number; // 0 frees the arms from the running swing
};
type Where = {
  x: number;
  z: number;
  y: number;
  yaw: number;
  distance?: number;
};

export class Performer {
  root = new T.Group();
  hips = new T.Group();
  torso = new T.Group();
  head = new T.Group();
  weapon = new T.Group();
  lantern?: T.Object3D;
  velocity = V();
  pose: Pose;
  yaw = 0;
  /** Called as each foot lands. */
  onStep?: (x: number, z: number, speed: number) => void;
  private arms: [T.Group, T.Group][] = [];
  private legs: [T.Group, T.Group, T.Group][] = [];
  private face: T.Mesh;
  private mouth?: T.Mesh;
  private hilt?: T.Mesh;
  private eyes: T.Texture;
  private lipsMap?: T.Texture;
  private cloth: {
    r: Ribbon;
    at: T.Object3D;
    from: T.Vector3;
    side: T.Vector3;
    rest: T.Vector3;
    gusty: number;
  }[] = [];
  private skirt?: T.Mesh;
  private sway = V();
  private swayV = V();
  private phase = 0;
  private started = false;
  private gaze = V(0, 0, 1);
  private accel = V();
  private last = V();
  private size: { hip: number; thigh: number; shin: number; upper: number; fore: number };
  constructor(
    private scene: T.Object3D,
    readonly role: Role,
  ) {
    this.pose = structuredClone(rest[role]);
    const big = role === "sentry";
    this.size = big
      ? { hip: 0.83, thigh: 0.39, shin: 0.38, upper: 0.25, fore: 0.25 }
      : role === "shinobi"
        ? { hip: 0.75, thigh: 0.35, shin: 0.34, upper: 0.215, fore: 0.215 }
        : { hip: 0.72, thigh: 0.33, shin: 0.33, upper: 0.2, fore: 0.2 };
    scene.add(this.root);
    this.root.add(this.hips);
    this.hips.add(this.torso);
    this.torso.position.y = 0.06;
    this.head.position.y = big ? 0.6 : role === "shinobi" ? 0.57 : 0.55;
    this.torso.add(this.head, this.weapon);
    const skin: Mat = {
      c: role === "princess" ? 0xf5d3bd : role === "shinobi" ? 0xd9a27c : 0xb3785a,
      r: 0.55,
    };
    const h = new Kit();
    h.add(skin, carve(skull()));
    h.rod(skin, 0, -0.22, -0.01, 0.056, 0.066, 0.14);
    this.eyes = paint(role);
    const patch = new T.SphereGeometry(1, 24, 20, Math.PI / 2 - 0.95, 1.9, 0.95, 1.4);
    carve(patch, 1.006);
    this.face = new T.Mesh(
      patch,
      new T.MeshStandardMaterial({
        map: this.eyes,
        transparent: true,
        roughness: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        depthWrite: false,
      }),
    );
    this.face.receiveShadow = true;
    this.head.add(this.face);
    for (const s of [1, -1]) {
      const sh = new T.Group(),
        el = new T.Group();
      sh.position.set(s * (big ? 0.23 : role === "shinobi" ? 0.165 : 0.142), big ? 0.38 : 0.345, 0);
      el.position.y = -this.size.upper;
      sh.add(el);
      this.torso.add(sh);
      this.arms.push([sh, el]);
      const th = new T.Group(),
        kn = new T.Group(),
        ft = new T.Group();
      th.position.set(s * 0.085, 0, 0);
      kn.position.y = -this.size.thigh;
      ft.position.y = -this.size.shin;
      kn.add(ft);
      th.add(kn);
      this.hips.add(th);
      this.legs.push([th, kn, ft]);
    }
    if (role === "shinobi") this.dressShinobi(h, skin);
    else if (role === "princess") this.dressPrincess(h, skin);
    else this.dressSentry(h, skin);
    h.build(this.head);
  }
  private hang(
    r: Ribbon,
    at: T.Object3D,
    from: T.Vector3,
    side: T.Vector3,
    restDir: T.Vector3,
    gusty = 1,
  ) {
    this.cloth.push({ r, at, from, side, rest: restDir.normalize(), gusty });
  }
  private sleeve(i: number, cloth: Mat, wrap: Mat, hand: Mat, r = 1) {
    const [sh, el] = this.arms[i];
    const { upper, fore } = this.size;
    const k = new Kit();
    k.oval(cloth, 0, -0.005, 0, 0.068 * r, 0.066 * r, 0.07 * r);
    k.turn(cloth, [[0.05 * r, -upper - 0.02], [0.062 * r, -upper * 0.6], [0.066 * r, -0.04], [0.03, 0.03]]);
    k.build(sh);
    const f = new Kit();
    f.oval(cloth, 0, 0, 0, 0.052 * r, 0.052 * r, 0.052 * r);
    f.turn(wrap, [[0.034 * r, -fore + 0.035], [0.04 * r, -fore * 0.7], [0.05 * r, -fore * 0.25], [0.048 * r, 0]]);
    for (let q = 0; q < 3; q++)
      f.add(wrap, new T.TorusGeometry(0.042 * r, 0.006, 5, 14), 0, -fore * (0.42 + q * 0.17), 0, { rx: Math.PI / 2, rz: 0.2 });
    // Mitten hand with a separate thumb.
    f.oval(hand, 0, -fore - 0.012, 0.004, 0.027 * r, 0.046 * r, 0.037 * r, {}, 12);
    f.oval(hand, (i ? 1 : -1) * 0.022, -fore, 0.026, 0.012, 0.028, 0.013, { rx: -0.5 }, 8);
    f.build(el);
    return f;
  }
  private dressShinobi(h: Kit, skin: Mat) {
    const navy: Mat = { c: 0x2a3560, s: "cloth", r: 0.85 },
      dark: Mat = { c: 0x171b33, s: "cloth", r: 0.88 },
      wrap: Mat = { c: 0x39415f, s: "cloth", r: 0.9 },
      red: Mat = { c: 0xb01c22, s: "cloth", r: 0.72 },
      steel: Mat = { c: 0xaeb6c4, s: "metal", r: 0.34, m: 0.9 },
      brass: Mat = { c: 0xd09a4a, s: "metal", r: 0.38, m: 0.85 },
      lacquer: Mat = { c: 0x14101a, r: 0.28 };
    // Hood: open only at the eyes.
    for (const g of shell(1.09, (_, y, z) => z > 0.28 && y > -0.2 && y < 0.4)) h.add(navy, g);
    for (const g of shell(1.12, (x, y, z) => y > -0.19 || (z < -0.2 && y > -0.3) || Math.abs(x) > 2)) h.add(dark, g);
    // Forehead guard with its tied tails.
    const band = new T.CylinderGeometry(0.163, 0.172, 0.05, 28, 1, true);
    h.add(dark, band, 0, 0.082, 0, { sz: 1.08, sx: 1.02 });
    h.add(steel, new T.CylinderGeometry(0.168, 0.177, 0.046, 12, 1, true, -0.42, 0.84), 0, 0.083, 0.002, { sz: 1.08, sx: 1.02 });
    h.add(brass, new T.TorusGeometry(0.011, 0.004, 6, 14), 0, 0.086, 0.187);
    void skin;
    const t = new Kit();
    t.turn(navy, [[0.118, 0], [0.128, 0.1], [0.156, 0.24], [0.15, 0.33], [0.085, 0.405], [0.05, 0.42]], 0, 0, 0, { sz: 0.8 });
    for (const s of [-1, 1])
      t.box(dark, s * 0.05, 0.25, 0.112, 0.034, 0.3, 0.018, { rz: s * -0.3, rx: -0.06 });
    t.turn({ c: 0x6d1a1e, s: "cloth", r: 0.8 }, [[0.127, -0.03], [0.138, -0.015], [0.138, 0.055], [0.128, 0.07]], 0, 0, 0, { sz: 0.84 });
    t.oval({ c: 0x6d1a1e, s: "cloth", r: 0.8 }, 0.03, 0.02, -0.125, 0.04, 0.03, 0.03, {}, 10);
    // Scarf rolled around the neck.
    t.add(red, new T.TorusGeometry(0.088, 0.044, 10, 26), 0, 0.405, 0.004, { rx: Math.PI / 2 - 0.12, sz: 0.95 });
    t.add(red, new T.TorusGeometry(0.08, 0.036, 10, 26), 0, 0.445, 0.012, { rx: Math.PI / 2 + 0.16 });
    t.oval(red, 0.045, 0.41, -0.115, 0.036, 0.034, 0.03, {}, 10);
    // Scabbard slung across the back.
    t.box(lacquer, 0.015, 0.16, -0.15, 0.034, 0.62, 0.05, { rz: 0.72, bevel: 0.012 });
    for (const q of [-0.18, 0.1, 0.28])
      t.box(brass, 0.015 - Math.sin(0.72) * q, 0.16 + Math.cos(0.72) * q, -0.15, 0.04, 0.016, 0.056, { rz: 0.72 });
    t.box(dark, 0.0, 0.2, 0.0, 0.034, 0.52, 0.262, { rz: -0.72 });
    t.build(this.torso);
    const grip = (k: Kit, y = 0) => {
      k.rod({ c: 0x20202c, s: "cloth", r: 0.7 }, 0, y - 0.02, 0, 0.013, 0.014, 0.17, {}, 8);
      for (let q = 0; q < 4; q++)
        k.add(brass, new T.TorusGeometry(0.0145, 0.0028, 4, 8), 0, y - 0.08 + q * 0.04, 0, { rx: Math.PI / 2 });
      k.box(brass, 0, y + 0.075, 0, 0.056, 0.01, 0.06);
      return k;
    };
    const hidden = new Kit();
    grip(hidden);
    this.hilt = hidden.build(this.torso);
    this.hilt.position.set(0.015 - Math.sin(0.72) * 0.4, 0.16 + Math.cos(0.72) * 0.4, -0.15);
    this.hilt.rotation.z = 0.72 + Math.PI;
    const sword = grip(new Kit());
    sword.box({ c: 0xdfe8f2, s: "metal", r: 0.16, m: 1 }, 0, 0.36, 0, 0.008, 0.56, 0.032, { bevel: 0.003 });
    sword.box({ c: 0xeef6ff, r: 0.1, m: 0.6, g: 0.12 }, 0, 0.36, 0.0165, 0.003, 0.56, 0.006, { bevel: 0.001 });
    sword.build(this.weapon);
    this.weapon.visible = false;
    const p = new Kit();
    p.turn(dark, [[0.02, -0.1], [0.115, -0.07], [0.128, 0.0], [0.12, 0.08]], 0, 0, 0, { sz: 0.86 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      p.box(navy, Math.sin(a) * 0.137, -0.06, Math.cos(a) * 0.115, 0.13, 0.19, 0.012, { ry: a, rx: -0.12, bevel: 0.004 });
    }
    p.oval({ c: 0x4a3524, s: "cloth", r: 0.8 }, 0.13, -0.02, 0.045, 0.034, 0.045, 0.04, {}, 10);
    p.build(this.hips);
    for (const i of [0, 1]) {
      this.sleeve(i, navy, wrap, dark);
      const [th, kn, ft] = this.legs[i];
      const { thigh, shin } = this.size;
      new Kit()
        .oval(navy, 0, 0, 0, 0.082, 0.08, 0.085)
        .turn(navy, [[0.06, -thigh - 0.02], [0.092, -thigh * 0.72], [0.094, -thigh * 0.35], [0.076, 0]])
        .build(th);
      const l = new Kit();
      l.oval(navy, 0, 0.005, 0, 0.063, 0.07, 0.066);
      l.turn(wrap, [[0.036, -shin + 0.03], [0.044, -shin * 0.66], [0.055, -shin * 0.28], [0.052, 0]]);
      for (let q = 0; q < 5; q++)
        l.add(wrap, new T.TorusGeometry(0.05 - q * 0.0026, 0.007, 5, 14), 0, -shin * (0.26 + q * 0.14), 0, { rx: Math.PI / 2, ry: 0.22 });
      l.build(kn);
      new Kit()
        .oval(dark, 0, -0.028, 0.045, 0.046, 0.04, 0.098, {}, 14)
        .oval(dark, 0, 0, -0.005, 0.042, 0.05, 0.046, {}, 12)
        .box({ c: 0xa58a55, s: "tatami", r: 1 }, 0, -0.06, 0.04, 0.085, 0.014, 0.2)
        .build(ft);
    }
    for (const [s, len] of [[-1, 0.95], [1, 0.78]]) {
      const r = new Ribbon(this.scene, red, { n: 11, length: len, width: [0.05, 0.105, 0.12, 0.13], thick: 0.014, weight: 2.6, drag: 0.965 });
      this.hang(r, this.torso, V(0.045 + s * 0.02, 0.41, -0.135), V(1, s * 0.4, 0), V(s * 0.1, -0.35, -1), 1);
    }
    for (const s of [-1, 1])
      this.hang(
        new Ribbon(this.scene, dark, { n: 6, length: 0.24, width: [0.018, 0.026], thick: 0.006, weight: 4 }),
        this.head, V(s * 0.012, 0.075, -0.19), V(0.3, 1, 0), V(s * 0.25, -0.5, -1), 0.7,
      );
  }
  private dressPrincess(h: Kit, skin: Mat) {
    const hair: Mat = { c: 0x1d1118, r: 0.62, s: "timber", u: 5 },
      crimson: Mat = { c: 0xc3202c, s: "brocade", r: 0.6 },
      inner: Mat = { c: 0xf6e6d2, s: "cloth", r: 0.8 },
      gold: Mat = { c: 0xe2ad52, s: "brocade", r: 0.5, m: 0.35 },
      brass: Mat = { c: 0xf0c060, s: "metal", r: 0.28, m: 0.9 },
      sash: Mat = { c: 0x2d6f6c, s: "cloth", r: 0.7 };
    for (const g of shell(1.09, (x, y, z) => z > 0.12 && y < 0.5 - Math.abs(x) * 0.5 && Math.abs(x) < 0.86)) h.add(hair, g);
    // A rolled edge gives the parting a clean line.
    {
      const line = Array.from({ length: 19 }, (_, i) => {
        const x = (i - 9) * 0.0945,
          y = 0.475 - Math.abs(x) * 0.5;
        return V(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))).multiplyScalar(1.02);
      });
      h.add(hair, carve(new T.TubeGeometry(new T.CatmullRomCurve3(line), 60, 0.085, 8), 1.05));
    }
    // Swept fringe, side locks cut at the jaw, gathered top knot.
    for (const s of [-1, 1]) {
      h.oval(hair, s * 0.062, 0.115, 0.132, 0.083, 0.046, 0.042, { rz: s * -0.5, rx: 0.5 });
      h.oval(hair, s * 0.121, 0.075, 0.1, 0.046, 0.075, 0.05, { rz: s * 0.25 });
      h.oval(hair, s * 0.157, -0.045, 0.045, 0.024, 0.15, 0.052, { rz: s * -0.05 });
      h.oval(hair, s * 0.153, -0.15, 0.052, 0.018, 0.075, 0.036, { rz: s * -0.02 });
    }
    h.oval(hair, 0, 0.215, -0.075, 0.086, 0.07, 0.082);
    h.oval(hair, 0, 0.19, -0.04, 0.115, 0.042, 0.1);
    h.add({ c: 0xb8202c, s: "cloth", r: 0.6 }, new T.TorusGeometry(0.07, 0.013, 8, 22), 0, 0.185, -0.07, { rx: Math.PI / 2 - 0.15 });
    // Ornament: gilt comb, blossoms, and drops that catch the light.
    h.add(brass, new T.TorusGeometry(0.06, 0.009, 6, 18, Math.PI), 0, 0.2, 0.012, { rx: -0.35 });
    h.rod(brass, 0.02, 0.225, -0.07, 0.004, 0.004, 0.32, { rz: 1.42 }, 6);
    h.oval(brass, 0.178, 0.201, -0.07, 0.014, 0.014, 0.014, {}, 8);
    for (const [bx, by, bz, r] of [[-0.142, 0.13, 0.06, 0.032], [-0.158, 0.075, 0.075, 0.024], [-0.12, 0.175, 0.045, 0.024]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        h.oval({ c: 0xffb9bd, r: 0.6 }, bx - 0.006, by + Math.sin(a) * r * 0.7, bz + Math.cos(a) * r * 0.7, 0.008, r * 0.5, r * 0.5, {}, 8);
      }
      h.oval(brass, bx - 0.014, by, bz, 0.007, r * 0.24, r * 0.24, {}, 8);
    }
    for (let i = 0; i < 3; i++)
      h.rod(brass, -0.16, 0.02 - i * 0.025, 0.09 - i * 0.014, 0.003, 0.004, 0.045 + i * 0.008, {}, 5);
    const patch = this.face.geometry.clone();
    this.lipsMap = lips();
    this.mouth = new T.Mesh(
      new T.PlaneGeometry(0.15, 0.15),
      new T.MeshStandardMaterial({ map: this.lipsMap, transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    );
    patch.dispose();
    this.mouth.position.set(0, -0.092, 0.1625);
    this.mouth.rotation.x = 0.36;
    this.head.add(this.mouth);
    const t = new Kit();
    t.turn(crimson, [[0.11, 0], [0.115, 0.08], [0.128, 0.22], [0.128, 0.31], [0.08, 0.385], [0.052, 0.4]], 0, 0, 0, { sz: 0.8 });
    for (const [m, r, w] of [[gold, 0.0, 0.034], [inner, 0.012, 0.026], [{ c: 0xe8878a, s: "cloth", r: 0.8 } as Mat, 0.022, 0.018]] as [Mat, number, number][])
      for (const s of [-1, 1]) {
        t.box(m, s * (0.05 - r), 0.265 + r, 0.104 - r * 0.1, w, 0.25, 0.014, { rz: s * -0.4, rx: -0.2, bevel: 0.005 });
        t.box(m, s * (0.072 - r * 0.6), 0.398 + r * 0.3, 0.0, 0.016, 0.034, 0.13, { rz: s * 0.4 });
      }
    // Wide sash, cord and the butterfly knot behind.
    t.turn(gold, [[0.12, -0.035], [0.131, -0.02], [0.133, 0.1], [0.126, 0.122]], 0, 0, 0, { sz: 0.84 });
    t.add(sash, new T.TorusGeometry(0.133, 0.009, 6, 26), 0, 0.045, 0, { rx: Math.PI / 2, sz: 1 });
    t.oval(brass, 0, 0.045, 0.118, 0.017, 0.013, 0.009, {}, 10);
    for (const s of [-1, 1]) {
      t.oval(gold, s * 0.09, 0.11, -0.148, 0.098, 0.062, 0.034, { rz: s * 0.32 });
      t.oval(gold, s * 0.06, 0.0, -0.145, 0.048, 0.1, 0.022, { rz: s * 0.22 });
    }
    t.box(gold, 0, 0.075, -0.158, 0.055, 0.085, 0.05, { bevel: 0.016 });
    t.build(this.torso);
    for (const i of [0, 1]) {
      const [sh, el] = this.arms[i];
      const { upper, fore } = this.size;
      new Kit()
        .oval(crimson, 0, -0.005, 0, 0.066, 0.064, 0.07)
        .turn(crimson, [[0.062, -upper - 0.02], [0.066, -upper * 0.5], [0.06, 0.0]])
        .build(sh);
      new Kit()
        .oval(crimson, 0, 0, 0, 0.062, 0.062, 0.062)
        .turn(crimson, [[0.07, -fore + 0.045], [0.072, -fore * 0.55], [0.062, 0.01]])
        .turn(inner, [[0.05, -fore + 0.05], [0.066, -fore + 0.043]])
        .turn(skin, [[0.021, -fore], [0.027, -fore * 0.6]])
        .oval(skin, 0, -fore - 0.022, 0.003, 0.021, 0.045, 0.028, {}, 12)
        .oval(skin, (i ? 1 : -1) * 0.016, -fore - 0.01, 0.022, 0.009, 0.026, 0.01, { rx: -0.5 }, 8)
        .build(el);
      // Hanging sleeve.
      this.hang(
        new Ribbon(this.scene, crimson, { n: 6, length: 0.42, width: [0.2, 0.24, 0.25], thick: 0.034, weight: 9, drag: 0.93 }),
        el, V(0, -fore * 0.66, -0.015), V(0, -1, -0.25), V(0, -1, -0.1), 0.35,
      );
      const [, , ft] = this.legs[i];
      new Kit()
        .oval({ c: 0xf7f1ea, s: "cloth", r: 0.8 }, 0, -0.025, 0.04, 0.036, 0.034, 0.084, {}, 12)
        .box({ c: 0x8d2028, r: 0.4 }, 0, -0.056, 0.035, 0.072, 0.02, 0.19, { bevel: 0.008 })
        .build(ft);
    }
    // Skirt: a live lathe whose hem lags and is pushed by the knees.
    const g = new T.PlaneGeometry(1, 1, 34, 11);
    const kit = new Kit();
    kit.add({ ...crimson }, g, 0, 0, 0, { uv: [3, 2.2] });
    this.skirt = kit.build(this.hips);
    this.skirt.material = surface(true);
    this.skirt.frustumCulled = false;
    const color = this.skirt.geometry.attributes.color;
    const c = new T.Color();
    for (let r = 0; r < 12; r++)
      for (let k = 0; k <= 34; k++) {
        const a = (k / 34) * Math.PI * 2 - Math.PI;
        c.set(0xc3202c);
        c.lerp(new T.Color(0x5b0d2a), smooth(4, 11, r) * 0.55);
        const edge = a - 0.2 - r * 0.012;
        if (edge > 0 && edge < 0.17) c.set(0xf6e6d2);
        else if (edge >= 0.17 && edge < 0.36) c.set(0xe2ad52);
        if (r === 11) c.set(0xf0c887);
        color.setXYZ(r * 35 + k, c.r, c.g, c.b);
      }
    this.hang(
      new Ribbon(this.scene, hair, { n: 9, length: 0.7, width: [0.2, 0.235, 0.21, 0.17, 0.06], thick: 0.072, weight: 8, drag: 0.93 }),
      this.head, V(0, -0.015, -0.15), V(1, 0, 0), V(0, -1, -0.16), 0.3,
    );
    for (const s of [-1, 1])
      this.hang(
        new Ribbon(this.scene, gold, { n: 7, length: 0.36, width: [0.06, 0.075, 0.08], thick: 0.01, weight: 7 }),
        this.torso, V(s * 0.04, 0.03, -0.172), V(1, 0, 0), V(s * 0.12, -1, -0.2), 0.4,
      );
  }
  private dressSentry(h: Kit, _skin: Mat) {
    const iron: Mat = { c: 0x23222c, s: "metal", r: 0.42, m: 0.65 },
      lacquer: Mat = { c: 0x4a1218, r: 0.32, s: "plain" },
      lace: Mat = { c: 0xb8452c, s: "cloth", r: 0.8 },
      black: Mat = { c: 0x16131b, s: "cloth", r: 0.9 },
      brass: Mat = { c: 0xc58f3c, s: "metal", r: 0.36, m: 0.9 },
      olive: Mat = { c: 0x34343f, s: "cloth", r: 0.95 };
    // Half mask with moustache ridge; eyes stay in the shadow of the hat.
    for (const g of shell(1.07, (_, y, z) => y > -0.12 || z < -0.1)) h.add(iron, g);
    h.oval(iron, 0, -0.045, 0.178, 0.028, 0.034, 0.03, {}, 10);
    for (const s of [-1, 1]) h.oval(brass, s * 0.045, -0.088, 0.168, 0.036, 0.007, 0.009, { rz: s * -0.35 }, 8);
    for (const g of shell(1.06, (_, y, z) => y < 0.28 && z > -0.2)) h.add(black, g);
    h.turn({ c: 0x18141c, r: 0.3 }, [[0.36, 0.078], [0.366, 0.084], [0.22, 0.165], [0.06, 0.25], [0.001, 0.262]], 0, 0, 0, {}, 30);
    h.turn({ c: 0x5c1a1c, r: 0.7 }, [[0.001, 0.215], [0.2, 0.14], [0.356, 0.08]], 0, 0, 0, {}, 30);
    h.add(brass, new T.TorusGeometry(0.361, 0.007, 6, 40), 0, 0.081, 0, { rx: Math.PI / 2 });
    h.oval(brass, 0, 0.17, 0.196, 0.034, 0.034, 0.008, { rx: -0.95 }, 14);
    for (const s of [-1, 1]) h.rod({ c: 0xb8452c, s: "cloth" }, s * 0.13, -0.03, 0.03, 0.007, 0.007, 0.24, { rz: s * -0.25 }, 6);
    const t = new Kit();
    t.turn(black, [[0.13, 0], [0.16, 0.2], [0.18, 0.34], [0.1, 0.43], [0.06, 0.46]], 0, 0, 0, { sz: 0.8 });
    // Laced breastplate, one overlapping lame at a time.
    for (let i = 0; i < 5; i++) {
      const y = 0.0 + i * 0.068,
        r = 0.158 + i * 0.0095;
      t.turn(i % 2 ? lacquer : iron, [[r - 0.006, y - 0.012], [r + 0.012, y], [r + 0.008, y + 0.06], [r - 0.006, y + 0.068]], 0, 0, 0, { sz: 0.86 }, 30);
      for (let q = 0; q < 14; q++) {
        const a = (q / 14) * Math.PI * 2;
        t.box(lace, Math.sin(a) * (r + 0.012), y + 0.052, Math.cos(a) * (r + 0.012) * 0.86, 0.014, 0.03, 0.007, { ry: a, bevel: 0.002 });
      }
    }
    t.add(brass, new T.TorusGeometry(0.04, 0.007, 6, 20), 0, 0.27, 0.178, { rx: -0.05 });
    t.add(lace, new T.TorusGeometry(0.165, 0.022, 8, 26), 0, -0.02, 0, { rx: Math.PI / 2, sy: 0.88 });
    t.build(this.torso);
    const p = new Kit();
    p.turn(black, [[0.02, -0.12], [0.14, -0.08], [0.15, 0.06]], 0, 0, 0, { sz: 0.86 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      for (let q = 0; q < 3; q++) {
        const r = 0.165 + q * 0.022;
        p.box(q % 2 ? lacquer : iron, Math.sin(a) * r, -0.045 - q * 0.066, Math.cos(a) * r * 0.88, 0.128 + q * 0.008, 0.075, 0.014, { ry: a, rx: -0.2, bevel: 0.004 });
        p.box(lace, Math.sin(a) * (r + 0.007), -0.02 - q * 0.066, Math.cos(a) * (r + 0.007) * 0.88, 0.1, 0.013, 0.014, { ry: a, rx: -0.2, bevel: 0.003 });
      }
    }
    p.build(this.hips);
    for (const i of [0, 1]) {
      const s = i ? -1 : 1;
      this.sleeve(i, black, iron, { c: 0x2b2026, s: "cloth", r: 0.9 }, 1.2);
      const pad = new Kit();
      for (let q = 0; q < 4; q++) {
        pad.box(q % 2 ? lacquer : iron, s * (0.058 + q * 0.008), 0.0 - q * 0.056, 0, 0.016, 0.066, 0.19, { rz: s * 0.16, bevel: 0.004 });
        pad.box(lace, s * (0.067 + q * 0.008), 0.022 - q * 0.056, 0, 0.012, 0.012, 0.17, { rz: s * 0.16, bevel: 0.003 });
      }
      pad.build(this.arms[i][0]);
      const [th, kn, ft] = this.legs[i];
      const { thigh, shin } = this.size;
      new Kit().oval(olive, 0, 0, 0, 0.1, 0.1, 0.1).turn(olive, [[0.085, -thigh - 0.02], [0.118, -thigh * 0.7], [0.115, -thigh * 0.3], [0.09, 0]]).build(th);
      const l = new Kit();
      l.oval(olive, 0, 0, 0, 0.083, 0.08, 0.083);
      l.turn(black, [[0.042, -shin + 0.03], [0.055, -shin * 0.6], [0.07, 0]]);
      for (let q = -2; q < 3; q++)
        l.box(iron, Math.sin(q * 0.5) * 0.062, -shin * 0.5, Math.cos(q * 0.5) * 0.062, 0.026, shin * 0.72, 0.01, { ry: q * 0.5, rx: 0.06, bevel: 0.004 });
      l.build(kn);
      new Kit().oval(black, 0, -0.025, 0.05, 0.055, 0.045, 0.11, {}, 14).box({ c: 0x8d7444, s: "tatami" }, 0, -0.06, 0.045, 0.1, 0.014, 0.23).build(ft);
    }
    const w = new Kit();
    w.rod({ c: 0x3a1614, s: "timber", r: 0.4, u: 2 }, 0, 0.18, 0, 0.0145, 0.0165, 2.0, {}, 10);
    for (const y of [-0.8, 0.95, 1.1]) w.rod(brass, 0, y, 0, 0.02, 0.02, 0.035, {}, 10);
    const blade: Mat = { c: 0xdde6f0, s: "metal", r: 0.18, m: 1 };
    w.add(blade, new T.CylinderGeometry(0.002, 0.03, 0.34, 4), 0, 1.35, 0, { sz: 0.35 });
    for (const s of [-1, 1]) w.add(blade, new T.CylinderGeometry(0.002, 0.018, 0.12, 4), s * 0.065, 1.23, 0, { rz: s * -1.35, sz: 0.4 });
    for (let i = 0; i < 9; i++) w.rod({ c: 0xa3262a, s: "cloth" }, Math.sin(i * 0.7) * 0.024, 1.07, Math.cos(i * 0.7) * 0.024, 0.005, 0.013, 0.13, { rx: 0.1 * Math.cos(i * 0.7), rz: -0.1 * Math.sin(i * 0.7) }, 5);
    w.build(this.weapon);
    const lamp = new T.Group();
    lamp.position.set(0.24, -0.06, 0.1);
    const lk = new Kit();
    lk.turn({ c: 0xffa450, s: "washi", g: 3.4 }, [[0.04, -0.17], [0.075, -0.13], [0.084, -0.07], [0.075, -0.01], [0.04, 0.03]]);
    for (const y of [-0.175, 0.035]) lk.rod({ c: 0x17121a, r: 0.4 }, 0, y, 0, 0.043, 0.043, 0.02);
    lk.build(lamp, false);
    this.hips.add(lamp);
    this.lantern = lamp;
  }
  reset() {
    this.started = false;
    for (const c of this.cloth) c.r.reset();
  }
  show(on: boolean) {
    this.root.visible = on;
    for (const c of this.cloth) c.r.mesh.visible = on;
  }
  /** World position of a point on the figure. */
  point(part: "head" | "chest" | "tip" | "right" | "left", out = V()) {
    if (part === "head") return this.head.getWorldPosition(out);
    if (part === "chest") return this.torso.localToWorld(out.set(0, 0.25, 0));
    if (part === "tip") return this.weapon.localToWorld(out.set(0, this.role === "sentry" ? 1.4 : 0.62, 0));
    return this.arms[part === "left" ? 0 : 1][1].localToWorld(out.set(0, -this.size.fore, 0));
  }
  update(dt: number, time: number, at: Where, act: Act, wind: T.Vector3) {
    const { size } = this,
      pos = this.root.position;
    if (!this.started) {
      pos.set(at.x, at.y, at.z);
      this.velocity.set(0, 0, 0);
      this.yaw = at.yaw;
      this.started = true;
      this.last.set(0, 0, 0);
      Object.assign(this.pose, structuredClone(rest[this.role]));
      this.blend(act, 1);
    }
    // A critically damped body: momentum on starts, stops and corners.
    const step = Math.min(dt, 0.05);
    if (step > 0) {
      const w = 17;
      const tvx = (at.x - this.goal.x) / step,
        tvz = (at.z - this.goal.z) / step;
      const jump = Math.hypot(tvx, tvz) > 14;
      const fx = jump ? 0 : tvx * 0.74,
        fz = jump ? 0 : tvz * 0.74;
      const v = this.velocity;
      const n = Math.ceil(step * 120);
      for (let i = 0; i < n; i++) {
        const h = step / n;
        v.x += (w * w * (at.x - pos.x) + 2 * w * (fx - v.x)) * h;
        v.z += (w * w * (at.z - pos.z) + 2 * w * (fz - v.z)) * h;
        pos.x += v.x * h;
        pos.z += v.z * h;
      }
      this.accel.lerp(lu.subVectors(v, this.last).divideScalar(step), Math.min(1, step * 9));
      this.last.copy(v);
    }
    this.goal.set(at.x, 0, at.z);
    pos.y = at.y;
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const turn = Math.atan2(Math.sin(at.yaw - this.yaw), Math.cos(at.yaw - this.yaw));
    const spin = turn * (1 - Math.exp(-step * 10));
    this.yaw += spin;
    this.root.rotation.y = this.yaw;
    this.blend(act, 1 - Math.exp(-step * (act.speed ?? 9)));
    const p = this.pose,
      lady = this.role === "princess";
    // Gait: phase advances with ground covered, so planted feet do not slide.
    const sinY = Math.sin(this.yaw),
      cosY = Math.cos(this.yaw);
    const ahead = this.velocity.x * sinY + this.velocity.z * cosY;
    const run = smooth(1.4, 3.6, speed),
      go = smooth(0.12, 0.75, speed);
    const cycle = (lady ? 0.42 : 0.5) + speed * (lady ? 0.24 : 0.34);
    const before = this.phase;
    this.phase = (this.phase + (ahead * step) / cycle + 1) % 1;
    if (go > 0.3 && Math.floor(before * 2) !== Math.floor(this.phase * 2)) this.onStep?.(pos.x, pos.z, speed);
    const duty = mix(0.6, 0.4, run);
    const reach = (duty * cycle) / 2;
    const bob = go * (0.5 - 0.5 * Math.cos(this.phase * Math.PI * 4)) * mix(0.018, 0.05, run) * (lady ? 0.55 : 1);
    const breath = Math.sin(time * 1.9 + (lady ? 1 : 0)) * 0.006 * (1 - go * 0.5);
    this.root.position.y += p.lift;
    this.root.rotation.x = p.topple;
    this.root.rotation.order = "YXZ";
    this.hips.position.set(
      Math.sin(this.phase * Math.PI * 2) * go * -0.014,
      size.hip * (1 - p.crouch) + bob - go * run * 0.035,
      0,
    );
    const swing = Math.sin(this.phase * Math.PI * 2);
    this.hips.rotation.y = swing * go * (lady ? 0.06 : 0.14);
    const surge = clamp((this.accel.x * sinY + this.accel.z * cosY) * 0.018, -0.16, 0.2);
    const bank = clamp((spin / (step || 1)) * 0.022 * speed, -0.16, 0.16);
    this.torso.rotation.set(
      p.lean + go * mix(0.05, lady ? 0.12 : 0.24, run) + surge,
      p.twist - swing * go * (lady ? 0.08 : 0.24) - this.hips.rotation.y,
      p.bend - bank,
    );
    this.torso.position.y = 0.06 + breath;
    for (const [i, [th, kn, ft]] of this.legs.entries()) {
      const s = i ? -1 : 1;
      const f = (this.phase + (i ? 0.5 : 0)) % 1;
      let z: number,
        y = 0,
        pitch = 0;
      if (f < duty) {
        z = mix(reach, -reach, f / duty);
        pitch = f > duty * 0.72 ? ((f / duty - 0.72) / 0.28) * 0.6 : 0;
        y = pitch * 0.055;
      } else {
        const k = (f - duty) / (1 - duty);
        z = mix(-reach, reach, k * k * (3 - 2 * k));
        y = Math.sin(k * Math.PI) * mix(0.07, 0.17, run) * (lady ? 0.5 : 1) + (1 - k) * 0.033;
        pitch = mix(0.75, -0.22, smooth(0, 0.8, k));
      }
        const target = V(
        mix(s * p.spread, s * 0.052, go),
        mix(0, y, go) + 0.066 - this.hips.position.y,
        mix(s * p.split, z, go),
      );
      // Hips carry the legs; undo their yaw so feet stay planted.
      target.applyAxisAngle(lx.set(0, 1, 0), -this.hips.rotation.y);
      limb(th, kn, target, lz.set(s * 0.12, 0, 1).clone(), size.thigh, size.shin);
      ft.quaternion
        .copy(th.quaternion)
        .multiply(kn.quaternion)
        .invert()
        .multiply(lq.setFromAxisAngle(lx.set(1, 0, 0), pitch * go));
    }
    // Arms: reach by hand position; the running swing is layered on top.
    const free = (act.arms ?? 1) * go;
    const hands: T.Vector3[] = [];
    for (const [i, name] of (["left", "right"] as const).entries()) {
      const s = i ? -1 : 1;
      const target = V(...p[name]);
      if (!lady) {
        target.z += s * -swing * free * mix(0.1, 0.24, run);
        target.y += free * (mix(0.04, 0.16, run) + s * -swing * 0.05 * run);
      } else {
        target.y += Math.sin(this.phase * Math.PI * 4) * go * 0.012;
        target.x += swing * go * 0.012;
      }
      hands.push(target);
    }
    const armed = this.role === "sentry" || !!act.drawn;
    if (this.hilt) {
      this.hilt.visible = !act.drawn;
      this.weapon.visible = !!act.drawn;
    }
    if (armed) {
      const aim = V(...p.aim).normalize();
      this.weapon.position.copy(hands[1]);
      this.weapon.quaternion.setFromUnitVectors(lx.set(0, 1, 0), aim);
      // A levelled spear, or a sword on guard, takes both hands.
      const both = this.role === "sentry" ? smooth(0.75, 0.35, aim.y) : smooth(9, 12, act.speed ?? 0) * 0;
      hands[0].lerp(V().copy(hands[1]).addScaledVector(aim, this.role === "sentry" ? 0.5 : -0.07), both);
    }
    if (act.touch && act.hold) {
      this.root.updateMatrixWorld();
      const k = act.hold === "left" ? 0 : 1;
      const world = this.torso.worldToLocal(lz.copy(act.touch));
      this.grip = Math.min(1, this.grip + step * 2.2);
      hands[k].lerp(world, smooth(0, 1, this.grip));
    } else this.grip = Math.max(0, this.grip - step * 3);
    for (const [i, [sh, el]] of this.arms.entries())
      limb(sh, el, hands[i], lz.set((i ? -1 : 1) * 0.42, -0.45, -0.9).clone(), size.upper, size.fore, -1);
    // Gaze: eyes lead, head follows within the neck's limits.
    this.root.updateMatrixWorld();
    let ny = 0,
      nx = 0;
    if (act.look) {
      this.torso.worldToLocal(lp.copy(act.look)).sub(this.head.position);
      ny = clamp(Math.atan2(lp.x, lp.z), -1.15, 1.15);
      nx = clamp(-Math.atan2(lp.y, Math.hypot(lp.x, lp.z)), -0.7, 0.5);
    } else nx = -this.torso.rotation.x * 0.7;
    const k = 1 - Math.exp(-step * 6.5);
    this.gaze.x += (ny - this.gaze.x) * k;
    this.gaze.y += (nx - this.gaze.y) * k;
    this.head.rotation.set(
      this.gaze.y + p.nod + Math.sin(time * 1.3) * 0.012,
      this.gaze.x * 0.86 + Math.sin(time * 0.7) * 0.02,
      p.tilt - this.torso.rotation.z * 0.6,
      "YXZ",
    );
    // Blinks, expression, speech.
    const beat = (time + (lady ? 1.7 : 0)) % (lady ? 3.9 : 4.6);
    let face = act.face ?? "calm";
    if (face !== "smile" && face !== "closed") {
      if (beat < 0.05 || (beat > 0.1 && beat < 0.15)) face = "half";
      else if (beat < 0.1) face = "closed";
    }
    const f = faces.indexOf(face);
    this.eyes.offset.set((f % 4) * 0.25, f < 4 ? 0.5 : 0);
    if (this.lipsMap) {
      const word = act.talk
        ? 2 + +(Math.sin(time * 19) + Math.sin(time * 31) > 0.3) - (Math.sin(time * 11) < -0.75 ? 2 : 0)
        : act.face === "smile" || act.face === "tender"
          ? 1
          : 0;
      this.lipsMap.offset.x = Math.max(0, word) * 0.25;
    }
    if (this.skirt) this.drape(step, go, reach, time);
    if (this.lantern) this.lantern.rotation.set(Math.sin(time * 5) * 0.12 * go - this.hips.rotation.x, 0, Math.sin(time * 3.4) * 0.09);
    this.root.updateMatrixWorld();
    const chest = this.torso.localToWorld(V(0, 0.2, 0)),
      belly = this.hips.localToWorld(V(0, -0.02, 0)),
      thigh = this.hips.localToWorld(V(0, -0.25, 0)),
      skullAt = this.head.getWorldPosition(V());
    const balls: [T.Vector3, number][] = lady
      ? [[chest, 0.165], [belly, 0.19], [thigh, 0.21]]
      : [[chest, 0.17], [belly, 0.17], [skullAt, 0.18]];
    const turnQ = this.torso.getWorldQuaternion(new T.Quaternion());
    for (const c of this.cloth) {
      const own = c.at === this.torso ? turnQ : c.at.getWorldQuaternion(new T.Quaternion());
      const gust = V()
        .copy(wind)
        .multiplyScalar(c.gusty * (0.75 + 0.45 * Math.sin(time * 2.3 + c.from.x * 40) + 0.3 * Math.sin(time * 6.1)));
      const anchor = c.at.localToWorld(c.from.clone());
      const down = c.rest.clone();
      // Sleeves hang from gravity, not from the arm.
      if (this.arms.some(([, e]) => e === c.at)) down.set(0, -1, 0);
      else down.applyQuaternion(turnQ);
      const side = c.side.clone().applyQuaternion(own);
      if (this.arms.some(([, e]) => e === c.at)) {
        side.y *= 0.3;
        side.add(V(sinY * 0.4, 0, cosY * 0.4));
      }
      c.r.update(step, anchor, side, down, balls, gust, at.y + 0.02);
    }
  }
  private goal = V();
  private grip = 0;
  private blend(act: Act, k: number) {
    const p = this.pose as Record<string, number | number[]>,
      base = rest[this.role] as Record<string, number | number[]>;
    for (const key in base) {
      const to = (act as Record<string, number | number[] | undefined>)[key] ?? base[key];
      if (typeof to === "number") p[key] = mix(p[key] as number, to, k);
      else (p[key] as number[]).forEach((v, i, a) => (a[i] = mix(v, to[i], k)));
    }
  }
  private drape(step: number, go: number, reach: number, time: number) {
    // Hem follows a damped spring in body space.
    const sinY = Math.sin(this.yaw),
      cosY = Math.cos(this.yaw);
    const vx = this.velocity.x * cosY - this.velocity.z * sinY,
      vz = this.velocity.x * sinY + this.velocity.z * cosY;
    const goal = lu.set(clamp(-vx * 0.05, -0.12, 0.12), 0, clamp(-vz * 0.052, -0.15, 0.1));
    this.swayV.addScaledVector(goal.sub(this.sway), 120 * step).multiplyScalar(Math.exp(-step * 9));
    this.sway.addScaledVector(this.swayV, step);
    const g = this.skirt!.geometry,
      pos = g.attributes.position as T.BufferAttribute;
    const top = 0.085,
      bottom = 0.012 - this.hips.position.y;
    const sit = Math.max(0, this.size.hip - this.hips.position.y - 0.08);
    const feet = [0, 1].map((i) => {
      const f = Math.sin((this.phase + (i ? 0.5 : 0)) * Math.PI * 2 + 0.6);
      return f * reach * go * 0.55;
    });
    for (let r = 0; r < 12; r++) {
      const t = r / 11;
      const base = 0.112 + 0.075 * smooth(0, 0.35, t) + 0.055 * t * t + sit * 0.42 * smooth(0.1, 0.8, t);
      for (let k = 0; k <= 34; k++) {
        const a = (k / 34) * Math.PI * 2 - Math.PI;
        const s = Math.sin(a),
          c = Math.cos(a);
        const fold = 1 + (Math.cos(a * 9 + 0.4) * 0.035 + Math.cos(a * 5 - 1 + time * 0.3) * 0.025) * smooth(0.25, 1, t);
        const back = c < 0 ? 1 + 0.32 * t * t * -c : 1 - 0.06 * t;
        const push = feet[s > 0 ? 0 : 1] * smooth(0.25, 1, t) * smooth(-0.2, 0.7, Math.abs(s) + 0.3);
        const wrap = a > 0.2 && a < 0.5 ? 1.03 : 1;
        pos.setXYZ(
          r * 35 + k,
          s * base * fold * wrap + this.sway.x * t * t + Math.sin(time * 1.7 + r * 0.5) * 0.003 * t,
          mix(top, bottom, t) + (c < 0 ? 0 : 0.028 * t * c),
          c * base * 0.9 * fold * back * wrap + this.sway.z * t * t + (c > 0 ? Math.max(0, push) : Math.min(0, push)),
        );
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    // Close the lighting seam at the back.
    const nor = g.attributes.normal as T.BufferAttribute;
    for (let r = 0; r < 12; r++) {
      const i = r * 35,
        j = i + 34;
      const x = nor.getX(i) + nor.getX(j),
        y = nor.getY(i) + nor.getY(j),
        z = nor.getZ(i) + nor.getZ(j),
        l = Math.hypot(x, y, z) || 1;
      nor.setXYZ(i, x / l, y / l, z / l);
      nor.setXYZ(j, x / l, y / l, z / l);
    }
  }
}
