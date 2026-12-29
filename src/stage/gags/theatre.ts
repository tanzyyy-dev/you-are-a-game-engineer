// A small playhouse that can be put up anywhere: boards, a painted pine, lanterns, and the striped
// curtain, which gathers to one side when it is drawn and has a pole along the bottom when it is
// let down.
import * as T from "three";
import type { Rig } from "../camera";
import type { Script } from "../clock";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { way } from "../acts/away";
import { lerp, R, V } from "../acts/kit";
import { print, slab } from "./kit";

const { sin, cos, PI } = Math;
const mincho = `"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif`;

/** Black, persimmon and moss, over and over: every playhouse in the country has the same one. */
const stripes = (s: Stage) => {
  const t = s.paint("stripes", 384, 64, (g) => {
    ["#14110f", "#b9481a", "#27503a"].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(i * 128, 0, 128, 64);
      g.fillStyle = "rgba(255,255,255,.045)";
      for (let y = 0; y < 64; y += 2) g.fillRect(i * 128, y, 128, 1);
    });
  });
  t.wrapS = T.RepeatWrapping;
  return t;
};
export type Tug = (x: number, y: number) => number;
export class Drape {
  readonly root = new T.Group();
  /** How far across it has been drawn, and how far down it has been let. */
  k = 1;
  long = 1;
  /** Whoever is behind it, leaning on it: so much towards the audience, for each place on the cloth. */
  tug?: Tug;
  /** The same, sideways. */
  haul?: Tug;
  private mesh: T.Mesh;
  private pole?: T.Mesh;
  private was = 1;
  private stir = 0;
  private time = 0;
  private folds: number;
  private n: number;
  private rows = 10;
  /** Hangs from `h` over a width of `w` about the middle, and gathers towards `side`. */
  constructor(
    s: Stage,
    readonly w: number,
    readonly h: number,
    readonly side: 1 | -1,
    o: { pole?: boolean } = {},
  ) {
    this.folds = Math.round(w * 2.6);
    this.n = this.folds * 6;
    const g = new T.PlaneGeometry(1, 1, this.n, this.rows),
      uv = g.attributes.uv,
      map = stripes(s);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.55, uv.getY(i));
    this.mesh = new T.Mesh(g, s.matter({ map, side: T.DoubleSide, roughness: 0.92, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1 }));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    if (o.pole) {
      this.pole = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, w + 0.3, 14).rotateZ(PI / 2), s.matter({ color: 0x6b2a18, roughness: 0.4 }));
      this.pole.castShadow = true;
      this.root.add(this.pole);
    }
    this.lay(0);
    s.each.add((dt) => this.lay(dt));
  }
  /** Where the free edge is, across. */
  get edge() {
    return this.side * (this.w / 2 - this.span);
  }
  private get span() {
    return this.w * lerp(0.1, 1, this.k);
  }
  private lay(dt: number) {
    if (!this.root.visible) return;
    this.time += dt;
    if (dt > 0) this.stir += (Math.min(1.6, Math.abs(this.k - this.was) / dt) - this.stir) * (1 - Math.exp(-dt * 5));
    this.was = this.k;
    const { position: p, normal: q } = this.mesh.geometry.attributes,
      { n, rows, span, side, h, w } = this,
      deep = lerp(0.17, 0.055, this.k ** 0.7),
      low = h * (1 - this.long),
      turn = (2 * PI * this.folds) / n,
      pitch = span / this.folds;
    for (let j = 0, v = 0; j <= rows; j++) {
      const down = j / rows,
        y = lerp(h, low, down);
      for (let i = 0; i <= n; i++, v++) {
        // Counted from the post it is tied to.
        const u = side > 0 ? 1 - i / n : i / n,
          a = u * n * turn + 0.5 * sin(u * 9),
          sway = (0.02 + 0.1 * this.stir) * down * sin(this.time * 2.1 + u * 7 + down * 1.3),
          x = side * (w / 2 - u * span),
          fold = deep * (0.55 + 0.45 * down);
        p.setXYZ(v, x + (this.haul?.(x, y) ?? 0), y, fold * sin(a) + sway + (this.tug?.(x, y) ?? 0));
        const slope = (fold * cos(a) * 2 * PI) / pitch,
          l = Math.hypot(slope, 1);
        q.setXYZ(v, (side * slope) / l, 0, 1 / l);
      }
    }
    p.needsUpdate = q.needsUpdate = true;
    this.pole?.position.set(0, low, 0);
  }
}
/** Drawn all the way, by somebody running along behind it. */
export function* draw(s: Stage, d: Drape, to: number, time: number): Script {
  const from = d.k;
  s.sound.play("silk", 1, undefined, { rate: 0.55, vary: 0 });
  s.sound.play("whoosh", 0.35, undefined, { rate: 0.6 });
  yield* s.tween(time, (k) => (d.k = lerp(from, to, k)), "soft");
}
/** The clappers: slow, and then not. */
export function* clappers(s: Stage, n = 9, from = 0.34, to = 0.07): Script {
  for (let i = 0; i < n; i++) {
    s.sound.play("clap", 0.35 + (0.35 * i) / n, undefined, { rate: 1.45, vary: 0.02 });
    yield lerp(from, to, Math.sqrt(i / n));
  }
}

/** A pine nobody has ever seen, on gold nobody could afford. */
const scenery = (s: Stage) =>
  s.paint("matsubame", 1400, 920, (g) => {
    const gold = g.createLinearGradient(0, 0, 0, 920);
    gold.addColorStop(0, "#c99a3c");
    gold.addColorStop(0.6, "#e2bb62");
    gold.addColorStop(1, "#c08c34");
    g.fillStyle = gold;
    g.fillRect(0, 0, 1400, 920);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++) {
        g.fillStyle = `rgba(${(i * 7 + j * 5) % 3 ? "255,236,170" : "110,66,10"},${0.05 + 0.04 * ((i * 5 + j * 3) % 4)})`;
        g.fillRect(i * 175, j * 154, 175, 154);
        g.strokeStyle = "rgba(110,66,10,.32)";
        g.lineWidth = 2;
        g.strokeRect(i * 175, j * 154, 175, 154);
      }
    // The trunk leans as only a painted one would.
    g.strokeStyle = "#4a2c1c";
    g.lineCap = "round";
    const limb = (w: number, pts: number[]) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      g.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
      g.stroke();
    };
    limb(74, [640, 940, 560, 700, 860, 640, 720, 420]);
    limb(50, [735, 470, 640, 330, 760, 260, 690, 150]);
    limb(34, [745, 560, 980, 520, 1000, 430, 1180, 440]);
    limb(34, [700, 430, 500, 400, 430, 330, 260, 350]);
    limb(24, [715, 300, 860, 250, 900, 220, 1010, 235]);
    g.strokeStyle = "#8a5a38";
    g.setLineDash([26, 34]);
    limb(12, [622, 930, 545, 700, 845, 640, 706, 430]);
    g.setLineDash([]);
    const cloud = (x: number, y: number, w: number, h: number) => {
      for (const [c, dy, k] of [["#143524", 10, 1], ["#23623c", 0, 0.95], ["#4a9458", -10, 0.7]] as const) {
        g.fillStyle = c;
        g.beginPath();
        for (const [px, py, r] of [[-0.62, 0.1, 0.44], [-0.24, -0.22, 0.6], [0.2, -0.26, 0.62], [0.62, 0.06, 0.44], [0, 0.18, 0.6]]) {
          g.moveTo(x + px * w, y + dy + py * h);
          g.ellipse(x + px * w * k, y + dy + py * h * k, r * w * 0.62 * k, r * h * k, 0, 0, 7);
        }
        g.fill();
      }
    };
    cloud(250, 330, 210, 100);
    cloud(1190, 420, 200, 98);
    cloud(690, 130, 260, 112);
    cloud(1030, 215, 170, 78);
    cloud(470, 520, 150, 66);
  });
const paper = (s: Stage, name: string, text: string, ink: string, bg: string) =>
  s.paint(`lamp-${name}`, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "rgba(90,40,10,.22)";
    g.lineWidth = 3;
    for (let y = 14; y < 256; y += 22) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
    g.fillStyle = "#1a1210";
    g.fillRect(0, 0, 512, 20);
    g.fillRect(0, 236, 512, 20);
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 100px ${mincho}`;
    // Once for each side of it.
    for (const x of [128, 384]) [...text].forEach((c, i) => g.fillText(c, x, 128 + (i - (text.length - 1) / 2) * 96));
  });
const sign = (s: Stage, text: string) =>
  s.paint("header" + text, 1600, 220, (g) => {
    g.fillStyle = "#5d1a2a";
    g.fillRect(0, 0, 1600, 220);
    g.fillStyle = "#e8c468";
    g.fillRect(0, 0, 1600, 14);
    g.fillRect(0, 206, 1600, 14);
    g.fillStyle = "#fbeec8";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 128px ${mincho}`;
    g.fillText(text, 800, 116, 1180);
    for (const x of [130, 1470]) {
      g.lineWidth = 9;
      g.strokeStyle = "#e8c468";
      g.beginPath();
      g.arc(x, 110, 62, 0, 7);
      g.stroke();
      g.font = `900 78px ${mincho}`;
      g.fillStyle = "#e8c468";
      g.fillText("忍", x, 116);
    }
  });

export const WIDE = 7,
  TALL = 4.5,
  FRONT = 3.6,
  BACK = -3.1;
export type House = ReturnType<typeof house>;
/** Its floor is at nought and it faces along z. `halves`: the curtain parts in the middle. */
export function house(s: Stage, text = "忍 屋　一 座　口 上", halves = false) {
  const g = new T.Group(),
    wood = s.matter({ color: 0xcfa777, roughness: 0.5 }),
    dark = s.matter({ color: 0x3b1512, roughness: 0.45 }),
    red = s.matter({ color: 0x9c2a1d, roughness: 0.5 }),
    deep = FRONT - BACK,
    mid = (FRONT + BACK) / 2;
  g.add(slab(dark, [WIDE + 0.5, 0.9, deep + 0.3], [0, -0.47, mid]));
  for (let i = 0; i < 10; i++) g.add(slab(wood, [(WIDE + 0.4) / 10 - 0.015, 0.05, deep + 0.36], [((i + 0.5) / 10 - 0.5) * (WIDE + 0.4), 0, mid]));
  for (const q of [-1, 1]) {
    g.add(slab(red, [0.24, TALL + 0.6, 0.24], [q * (WIDE / 2 + 0.1), (TALL + 0.6) / 2, FRONT + 0.02]), slab(red, [0.16, TALL, 0.16], [q * (WIDE / 2 + 0.1), TALL / 2, BACK]));
    g.add(slab(red, [0.14, 0.16, deep], [q * (WIDE / 2 + 0.1), TALL + 0.02, mid]));
  }
  const back = print(s, scenery(s), WIDE + 0.2, TALL, 0.34);
  back.position.set(0, TALL / 2, BACK + 0.02);
  const rear = slab(dark, [WIDE + 0.2, TALL, 0.05], [0, TALL / 2, BACK - 0.04]),
    top = print(s, sign(s, text), WIDE + 0.5, 0.92, 0.3);
  top.position.set(0, TALL + 0.32, FRONT + 0.17);
  g.add(back, rear, top, slab(red, [WIDE + 0.5, 0.94, 0.16], [0, TALL + 0.32, FRONT + 0.07]));
  // Lanterns, and the small ones along the edge that light the faces from below.
  const lamp = (map: T.Texture, r: number, h: number, at: [number, number, number], glow: number) => {
    const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 20, 3), s.matter({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, roughness: 0.8 }));
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.16 * cos((p.getY(i) / h) * PI);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    o.position.set(...at);
    o.rotation.y = PI / 2;
    g.add(o);
    return o;
  };
  const lamps: T.Mesh[] = [];
  for (let i = 0; i < 6; i++) lamps.push(lamp(paper(s, i % 2 ? "in" : "oo", i % 2 ? "忍" : "大入", i % 2 ? "#fff3d6" : "#a3201a", i % 2 ? "#c2331f" : "#fff0cf"), 0.19, 0.52, [(i - 2.5) * 1.16, TALL - 0.42, FRONT + 0.3], 0.95));
  for (let i = 0; i < 5; i++) lamp(paper(s, "foot", "", "#000", "#ffe9bd"), 0.1, 0.2, [(i - 2) * 1.45, 0.13, FRONT + 0.06], 1.5);
  const drapes = halves ? [new Drape(s, WIDE / 2, TALL, -1), new Drape(s, WIDE / 2, TALL, 1)] : [new Drape(s, WIDE, TALL, -1)],
    [curtain] = drapes;
  drapes.forEach((d, i) => {
    d.root.position.set(halves ? (i - 0.5) * (WIDE / 2) : 0, 0, FRONT - 0.2);
    g.add(d.root);
  });
  /** They swing when something has hit the beam. */
  let push = 0;
  s.each.add((dt) => {
    push *= Math.exp(-dt * 1.6);
    lamps.forEach((l, i) => (l.rotation.z = 0.02 * sin(s.time * 1.1 + i) + push * sin(s.time * 6 + i * 0.5)));
  });
  const m = new T.Matrix4();
  return {
    g,
    curtain,
    drapes,
    knock: (v: number) => void (push = v),
    /** A place on the boards. */
    spot: (x: number, z: number, y = 0.03) => (g.updateWorldMatrix(true, false), V(x, y, z).applyMatrix4(m.copy(g.matrixWorld))),
    /** A camera that stands where the audience does. */
    seen(at: [number, number, number], to: [number, number, number], fov: number, o: { creep?: [number, number, number]; blur?: number } = {}): Rig {
      const c = o.creep ?? [0, 0, 0];
      return (q, t) => {
        q.at.set(at[0] + c[0] * t, at[1] + c[1] * t, at[2] + c[2] * t).applyMatrix4(g.matrixWorld);
        q.to.set(...to).applyMatrix4(g.matrixWorld);
        q.fov = fov;
        q.blur = o.blur ?? 0;
      };
    },
  };
}

/** Where on the road home it is put up. */
const PITCH = -1.24;
/** Puts it up there, and tells how high the road is so far in front of it. */
export function pitch(s: Stage, h: House, road = way) {
  const at = V(),
    yaw = road(PITCH, at);
  h.g.position.copy(at).add(V(0, 0.5, 0));
  h.g.rotation.y = yaw + PI;
  s.add(h.g);
  h.g.updateMatrixWorld(true);
  const floor = h.g.position.y;
  s.fx.torch = { at: h.spot(0, FRONT + 0.6, 1.6), c: new T.Color(0xffc48a), k: 3 };
  return (z: number) => road(PITCH - z / 46, at) && at.y - floor;
}

const flat = { li: 0, lr: 0, lh: 0, ri: 0, rr: 0, rh: 0 };
/** One hand at the audience, the other behind the ear, and the eyes as wide as they will go. */
export const mie: Part = { y: -0.13, z: 0.02, pitch: 0.02, bend: -0.02, nod: 0.02, twist: 0.12, ax: 0.13, bx: 0.13, az: 0.16, bz: -0.16, aw: 0.5, bw: 0.5, lo: 0.7, lu: 0.12, lf: 0.55, lb: 0.9, ro: 0.72, ru: 0.6, rf: -0.25, rb: 0.8, re: 0.7, ...flat };
export const neat: Part = { lo: 0.1, lu: -0.62, lf: 0.55, ro: 0.1, ru: -0.62, rf: 0.55, ...flat };
/** From the waist, all together, for as long as anybody is clapping. */
export const bow: Part = { pitch: 0.12, bend: 0.62, nod: 0.3 };
/** Paper from the gallery. */
export const petals = (s: Stage, at: T.Vector3, wide: number, n = 26) => {
  for (let i = 0; i < n; i++) s.fx.chips.emit(V(at.x + R(-wide, wide), at.y + R(0, 0.8), at.z + R(-0.8, 0.8)), V(R(-0.4, 0.4), R(-0.2, 0.3), R(-0.4, 0.4)), [0.05, 0.004, 0.036], { life: 2.4, c: [0xe8564a, 0xf6c445, 0xf7efe0, 0xf08fae][i % 4], floor: -99 });
};
