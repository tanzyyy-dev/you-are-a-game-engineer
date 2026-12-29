// Small things several scenes share: aiming, throwing, carrying, running along a wall.
import * as T from "three";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import { clip, ease, type Ease, type PoseName } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const R = (a: number, b: number) => a + Math.random() * (b - a);
export const { clamp, lerp, damp, smoothstep } = T.MathUtils;
const Y = V(0, 1, 0);
export const pick = <K extends string, U>(o: Partial<Record<K, U>>, ...keys: K[]) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]])) as Partial<Record<K, U>>;

/** Light added to the picture, seen from either side. */
export const light = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, forceSinglePass: true } as const;

/** Dots along a throw and a ring where it will land. */
export class Aim {
  root = new T.Group();
  private dots: T.InstancedMesh;
  private ring: T.Mesh;
  private k = 0;
  to = 0;
  private t = 0;
  constructor(
    readonly from: T.Vector3,
    readonly at: T.Vector3,
    private rise = 0.7,
    colour = 0xfff0c4,
  ) {
    const m = (o: number) => new T.MeshBasicMaterial({ ...light, color: new T.Color(colour).multiplyScalar(1.7), opacity: o });
    this.dots = new T.InstancedMesh(new T.SphereGeometry(0.021, 8, 6), m(0.95), 17);
    this.dots.frustumCulled = false;
    const g = new T.RingGeometry(0.21, 0.245, 48, 1);
    this.ring = new T.Mesh(g, m(0.95));
    const mark = new T.Mesh(new T.RingGeometry(0.035, 0.06, 24), this.ring.material);
    this.ring.add(mark);
    for (let i = 0; i < 4; i++) {
      const b = new T.Mesh(new T.PlaneGeometry(0.12, 0.026), this.ring.material);
      const a = (i * Math.PI) / 2;
      b.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
      b.rotation.z = a;
      this.ring.add(b);
    }
    this.root.add(this.dots, this.ring);
  }
  curve(k: number, out = V()) {
    out.lerpVectors(this.from, this.at, k);
    out.y += this.rise * 4 * k * (1 - k);
    return out;
  }
  /** normal: which way the target surface faces. */
  update(dt: number, normal = Y) {
    this.t += dt;
    this.k = damp(this.k, this.to, 12, dt);
    const m = new T.Matrix4(),
      p = V();
    for (let i = 0; i < 17; i++) {
      const u = ((i + this.t * 2.2) % 17) / 17;
      const s = this.k * smoothstep(u, 0.02, 0.14) * smoothstep(1 - u, 0.0, 0.1) * (1 - u * 0.35);
      m.makeScale(s, s, s).setPosition(this.curve(u, p));
      this.dots.setMatrixAt(i, m);
    }
    this.dots.instanceMatrix.needsUpdate = true;
    this.ring.position.copy(this.at).addScaledVector(normal, 0.012);
    this.ring.quaternion.setFromUnitVectors(V(0, 0, 1), normal);
    this.ring.rotateZ(this.t * 0.8);
    this.ring.scale.setScalar(this.k * (1 + 0.06 * Math.sin(this.t * 7)) + 0.0001);
    this.root.visible = this.k > 0.01;
  }
  free() {
    this.root.removeFromParent();
    this.dots.dispose();
  }
}

/** Doors close on the picture; whatever comes next may take its time behind them. */
export function* shut(s: Stage): Script {
  s.sound.play("panel", 0.5);
  s.hud.doors(true);
  yield* s.pause(0.5);
  s.lens.fade = 0;
}
/** And open again on a new room. */
export function* rise(s: Stage, seconds = 0.35): Script {
  s.hud.doors(false);
  yield* s.fade(1, seconds);
}

/** Put a thing in someone's fist. Things are modelled point-up along Y with their edge along Z. */
export function hold(a: Actor, side: "L" | "R", thing: T.Object3D, o: { slide?: number; turn?: number; size?: number; at?: T.Vector3; rot?: T.Euler } = {}) {
  const g = a.p.grip(side);
  thing.position.copy(o.at ?? V(0, o.slide ?? 0, 0));
  if (o.rot) thing.rotation.copy(o.rot);
  else thing.rotation.set(0, o.turn ?? 0, 0);
  thing.scale.setScalar(o.size ?? 1);
  g.add(thing);
  return thing;
}
/** Take a thing out of someone's hand and leave it where it is in the world. */
export function release(s: Stage, thing: T.Object3D) {
  s.scene.updateMatrixWorld(true);
  s.extras.attach(thing);
  return thing;
}
/** Every candle of a set, given its flame. */
export function kindle(s: Stage, spots: [x: number, y: number, z: number][], size = 0.13, on = 1) {
  return spots.map(([x, y, z]) => s.flames.add(V(x, y, z), size, on));
}

/** Throw a thing along an arc; it spins on the way. */
export function* toss(s: Stage, thing: T.Object3D, from: T.Vector3, to: T.Vector3, rise: number, time: number, spin = 9): Script {
  yield* s.tween(
    time,
    (k) => {
      thing.position.lerpVectors(from, to, k);
      thing.position.y += rise * 4 * k * (1 - k);
      thing.rotation.set(k * spin, k * spin * 0.6, 0);
    },
    "line",
  );
}

/** Tucked under one arm like a parcel, face forward, feet kicking. */
const parcel = (fuss: { k: number }) => (t: number): Part => {
  const a = Math.sin(t * 17) * fuss.k,
    b = Math.sin(t * 17 + 2.4) * fuss.k,
    c = Math.sin(t * 12) * fuss.k;
  return {
    bend: -0.2, nod: -0.75 + 0.05 * c, turn: 0.12 * c, side: 0.06 * c, y: 0, pitch: 0,
    lo: 0.55, lu: 0.62 + 0.25 * a, lf: 0.35 + 0.2 * a, li: 0.1, lr: 0.1,
    ro: 0.55, ru: 0.62 + 0.25 * b, rf: 0.35 + 0.2 * b, ri: 0.1, rr: 0.1,
    ax: 0.02, ay: 0.03 + 0.05 * a, az: -0.05 - 0.1 * a, ap: 0.9, bx: 0.02, by: 0.03 + 0.05 * b, bz: -0.05 - 0.1 * b, bp: 0.9,
  };
};
export function carry(host: Actor, load: Actor) {
  const tilt = 1.3,
    at = new T.Matrix4().compose(
      V(-0.33, 0.045 - 0.45 * Math.cos(tilt), 0.12 - 0.45 * Math.sin(tilt)),
      new T.Quaternion().setFromEuler(new T.Euler(tilt, 0, 0)),
      V(1, 1, 1),
    );
  const fuss = { k: 1 };
  load.halt();
  load.unfollow();
  load.mount = { host, bone: "hips", at, k: 1 };
  load.layer("carried", parcel(fuss), 30);
  host.layer("arms", { side: 0.16, roll: 0.04, ro: 0.46, ru: -0.5, rf: 0.34, re: 0.7, rt: 0.3, ri: 0.7, rr: 0.7, rh: 0.4 }, 16);
  return fuss;
}
export function* setDown(s: Stage, host: Actor, load: Actor, to: T.Vector3, yaw: number, time = 0.42): Script {
  const a = load.root.position.clone(),
    q0 = load.root.quaternion.clone(),
    q1 = new T.Quaternion().setFromAxisAngle(Y, yaw);
  load.mount = undefined;
  const free = (load.loose = { at: a.clone(), q: q0.clone() });
  load.layer("carried", null, 7);
  host.layer("arms", null, 6);
  yield* s.tween(time, (k) => {
    free.at.lerpVectors(a, to, k);
    free.at.y += 0.14 * Math.sin(Math.PI * k);
    free.q.slerpQuaternions(q0, q1, k);
  });
  load.loose = undefined;
  load.root.scale.set(1, 1, 1);
  load.pos.copy(to);
  load.yaw = yaw;
  load.speed = 0;
}

/** Drive a figure along a curve with its own idea of which way is up. */
export function* ride(s: Stage, a: Actor, points: [at: T.Vector3, up: T.Vector3, t: number][], each?: (k: number) => void): Script {
  a.halt();
  const curve = new T.CatmullRomCurve3(points.map((p) => p[0]), false, "centripetal");
  const n = points.length - 1,
    total = points[n][2];
  let t = 0;
  const was = V();
  while (t < total) {
    yield;
    t = Math.min(total, t + s.dt);
    let i = points.findIndex((p) => p[2] >= t);
    i = Math.max(1, i < 0 ? n : i);
    const [, u0, t0] = points[i - 1],
      [, u1, t1] = points[i];
    const k = clamp((t - t0) / (t1 - t0), 0, 1);
    was.copy(a.pos);
    curve.getPoint((i - 1 + k) / n, a.pos);
    a.up.lerpVectors(u0, u1, ease.soft(k)).normalize();
    if (s.dt > 0) a.speed = was.distanceTo(a.pos) / s.dt;
    each?.(t / total);
  }
  a.up.set(0, 1, 0);
}

/** A paper lantern hanging from a fist: it swings, flickers, and lights whatever it passes. */
export function lantern(s: Stage, a: Actor, side: "L" | "R", power = 0.9) {
  const mesh = s.props.make("lantern"),
    at = V(),
    was = V(),
    speed = V(),
    lean = new T.Vector2(),
    push = new T.Vector2();
  let fresh = true;
  const o = { mesh, power, size: 1 };
  s.add(mesh);
  const torch = (s.fx.torch = { at: V(), c: new T.Color(0xff9a40), k: 0 });
  const each = (dt: number) => {
    mesh.visible = a.shown;
    a.p.grip(side).getWorldPosition(at);
    if (fresh || at.distanceToSquared(was) > 0.6) was.copy(at);
    fresh = false;
    if (dt > 0) {
      speed.subVectors(at, was).divideScalar(dt);
      was.copy(at);
      push.x += (-26 * lean.x - speed.x * 5 - push.x * 2.6) * dt;
      push.y += (-26 * lean.y - speed.z * 5 - push.y * 2.6) * dt;
      lean.addScaledVector(push, dt).clampLength(0, 0.7);
    }
    mesh.position.copy(at);
    mesh.rotation.set(-lean.y, 0, lean.x);
    mesh.scale.setScalar(o.size);
    torch.at.set(at.x + Math.sin(lean.x) * 0.3, at.y - 0.28, at.z + Math.sin(lean.y) * 0.3);
    torch.k = a.shown ? o.power * (1 + 0.07 * Math.sin(s.time * 13) * Math.sin(s.time * 5.7)) : 0;
  };
  s.each.add(each);
  return Object.assign(o, {
    free: () => {
      s.each.delete(each);
      mesh.removeFromParent();
      if (s.fx.torch === torch) s.fx.torch = undefined;
    },
  });
}

/** A pole in someone's fist that stands or points wherever it is told. */
export function pole(s: Stage, a: Actor, side: "L" | "R" = "R", kind = "staff") {
  const mesh = s.props.make(kind),
    rest = V(0.06, 1, -0.04),
    lie = rest.clone().normalize();
  const o = { mesh, aim: rest.clone(), slide: 0.32, fist: V(), rest: () => (o.aim.copy(rest), (o.slide = 0.32)) };
  s.add(mesh);
  const each = (dt: number) => {
    mesh.visible = a.shown;
    a.p.grip(side).getWorldPosition(o.fist);
    lie.lerp(V().copy(o.aim).normalize(), 1 - Math.exp(-16 * dt)).normalize();
    mesh.quaternion.setFromUnitVectors(Y, lie);
    mesh.position.copy(o.fist).addScaledVector(lie, o.slide);
  };
  s.each.add(each);
  return Object.assign(o, { free: () => (s.each.delete(each), mesh.removeFromParent()) });
}
/** How a watchman carries lantern and staff. */
export const watch = {
  lamp: { lo: 0.18, lu: 0.12, lf: 0.85, li: 0.9, lr: 0.9, lh: 0.6 },
  pole: { ro: 0.5, ru: -0.5, rf: 0.5, ri: 0.9, rr: 0.9, rh: 0.6 },
};

/** A wall that turns about its middle, taking along whoever leans on it. */
export function* revolve(s: Stage, wall: T.Object3D, by: number, time: number, riders: { who: Actor; x: number; z: number; face: number }[], e: "soft" | "in" | "out" = "soft"): Script {
  const from = wall.rotation.y;
  s.sound.play("revolve", 0.9, V(wall.position.x, 1, wall.position.z), { rate: clamp(0.8 / time, 0.8, 1.7) }); // its thump comes as the wall comes home
  yield* s.tween(
    time,
    (k) => {
      const a = from + by * k,
        c = Math.cos(a - from),
        n = Math.sin(a - from);
      // Both faces are painted alike; always show the one the room's light was baked on.
      wall.rotation.y = Math.abs(by * k) > Math.PI / 2 ? a - Math.sign(by) * Math.PI : a;
      for (const r of riders) {
        r.who.pos.set(wall.position.x + r.x * c + r.z * n, r.who.pos.y, wall.position.z - r.x * n + r.z * c);
        r.who.yaw = r.face + by * k;
      }
    },
    e,
  );
}

/** Among so much gold a true mirror would turn copper; steel must stay cold. */
export function steel(old: T.MeshStandardMaterial, shine = { value: 1 }, glint = { value: -1 }) {
  const m = old.clone();
  m.name = "steel";
  m.onBeforeCompile = (q, r) => {
    old.onBeforeCompile.call(old, q, r);
    Object.assign(q.uniforms, { uShine: shine, uGlint: glint });
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAlong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = position;");
    q.fragmentShader = q.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAlong; uniform float uShine, uGlint;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nfloat steel = smoothstep(.0, .04, vColor.b - vColor.r); metalnessFactor = mix(metalnessFactor, .55, steel); roughnessFactor = mix(roughnessFactor, .3, steel);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += steel * vec3(.10, .135, .2) * uShine * (.5 + 1.6 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.));\nfloat gl = (vAlong.y + vAlong.z * .8) / 1.78 - uGlint; totalEmissiveRadiance += steel * vec3(1.6, 1.9, 2.4) * exp(-gl * gl * 900.);");
  };
  m.customProgramCacheKey = () => "prop:steel";
  return m;
}

/** A great sword in both fists. Where it points is given in the swordsman's own frame (left, up,
 *  forward); the edge leads whichever way it moves, and a fast edge leaves light behind. */
export function sword(s: Stage, a: Actor, size = 1.5) {
  const mesh = s.props.make("odachi");
  mesh.scale.setScalar(size);
  s.add(mesh);
  const shine = { value: 1 }, // how cold it looks
    glint = { value: -1 }; // where a glimmer stands: 0 at the guard, 1 at the tip
  for (const c of mesh.children as T.Mesh[]) {
    const old = c.material as T.MeshStandardMaterial;
    if (old.name === "gold") c.material = steel(old, shine, glint);
  }
  const o = {
    mesh, size,
    held: true,
    both: 1, // the left hand is on the grip too
    slide: 0.1, // how far the guard sits beyond the fist
    lie: V(0.1, 1, 0.1).normalize(),
    mark: V(), // a point in the world the blade is meant to meet
    bite: 0, // and how much it minds
    fist: V(),
    shine,
    glint,
    dir: V(0, 1, 0),
    edge: V(0, 0, 1),
    /** A point on the blade: 0 at the guard, 1 at the tip. */
    at: (k: number, out = V()) => out.set(0, 1.78 * k, -0.13 * k * k).multiplyScalar(size).applyQuaternion(mesh.quaternion).add(mesh.position),
  };
  const was = V(0, 1, 0),
    old = V(),
    hold0 = V(),
    from = V(),
    want = V(),
    x = V(),
    m = new T.Matrix4(),
    trail = s.fx.arc(0xc4dcff, 1.25, 0.1);
  let fresh = true,
    heat = 0; // how far this swing has come; its light fades in, not on
  const each = (dt: number) => {
    const hand = a.p.grasp.L;
    if (!o.held) {
      hand.k = damp(hand.k, 0, 14, dt);
      fresh = true;
      return;
    }
    mesh.visible = a.shown;
    const c = Math.cos(a.yaw),
      n = Math.sin(a.yaw),
      l = o.lie;
    a.p.grip("R").getWorldPosition(o.fist);
    o.dir.set(l.x * c + l.z * n, l.y, -l.x * n + l.z * c).normalize();
    if (o.bite > 0) bend(o.dir, want.subVectors(o.mark, o.fist).normalize(), o.bite, o.dir);
    if (fresh) was.copy(o.dir);
    const speed = dt > 0 ? o.dir.angleTo(was) / dt : 0;
    if (speed > 1.2) o.edge.lerp(x.subVectors(o.dir, was).normalize(), fresh ? 1 : 1 - Math.exp(-38 * dt));
    const turned = fresh ? 0 : o.dir.angleTo(was);
    old.copy(was);
    was.copy(o.dir);
    o.edge.addScaledVector(o.dir, -o.edge.dot(o.dir));
    if (o.edge.lengthSq() < 1e-4) o.edge.set(c, 0.3, -n).addScaledVector(o.dir, -0.3 * o.dir.y);
    o.edge.normalize();
    mesh.quaternion.setFromRotationMatrix(m.makeBasis(x.crossVectors(o.dir, o.edge), o.dir, o.edge));
    mesh.position.copy(o.fist).addScaledVector(o.dir, o.slide * size);
    hand.at.copy(o.fist).addScaledVector(o.dir, -0.27 * size);
    hand.k = o.both;
    // A fast blade crosses a wide angle between two frames: fill the arc in.
    const heat0 = heat;
    heat = speed > 3 && !fresh ? heat + turned : 0;
    if (heat > 0) {
      const steps = Math.max(1, Math.min(14, Math.ceil(turned / 0.07)));
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        bend(old, o.dir, k, x);
        from.lerpVectors(hold0, o.fist, k);
        trail.add(V().copy(from).addScaledVector(x, (o.slide + 0.95) * size), V().copy(from).addScaledVector(x, (o.slide + 1.78) * size).addScaledVector(o.edge, -0.13 * size), smoothstep(speed, 4, 13) * smoothstep(lerp(heat0, heat, k), 0, 1.1));
      }
    }
    hold0.copy(o.fist);
    fresh = false;
  };
  s.each.add(each);
  return Object.assign(o, {
    trail,
    free: () => {
      s.each.delete(each);
      a.p.grasp.L.k = 0;
      mesh.removeFromParent();
      if (s.fx.arcs.has(trail)) s.fx.drop(trail);
    },
  });
}
export type Sword = ReturnType<typeof sword>;
/** Turn one direction towards another along the shortest way. */
function bend(a: T.Vector3, b: T.Vector3, k: number, out: T.Vector3) {
  const w = a.angleTo(b);
  if (w < 1e-4) return out.copy(b);
  const n = Math.sin(w),
    p = Math.sin((1 - k) * w) / n,
    q = Math.sin(k * w) / n;
  return out.set(a.x * p + b.x * q, a.y * p + b.y * q, a.z * p + b.z * q);
}
/** Body and blade keyed together: when, how he stands, where the point is. */
export function* stroke(s: Stage, a: Actor, o: Sword, keys: [at: number, body: Part | PoseName, lie: [number, number, number], e?: Ease][], blend = 0.06): Script {
  a.play(clip(keys.map(([t, p, , e]) => [t, p, e])), blend);
  const list = [{ t: 0, v: o.lie.clone(), e: "soft" as Ease }, ...keys.filter((k) => k[0] > 0).map(([t, , v, e]) => ({ t, v: V(...v).normalize(), e: e ?? ("soft" as Ease) }))];
  const end = list[list.length - 1].t;
  let t = 0;
  while (t < end) {
    yield;
    t = Math.min(end, t + s.dt);
    const i = Math.max(1, list.findIndex((k) => k.t >= t)),
      p = list[i - 1],
      q = list[i];
    bend(p.v, q.v, ease[q.e]((t - p.t) / (q.t - p.t)), o.lie);
  }
}

/** Light falling through a doorway across the floor: near edge, far edge, colour. */
export function pool(s: Stage, near: [x0: number, x1: number, z: number], far: [x0: number, x1: number, z: number], colour: number, power = 1) {
  const g = new T.BufferGeometry(),
    c = new T.Color(colour).multiplyScalar(power);
  const pos: number[] = [],
    col: number[] = [],
    idx: number[] = [];
  const nx = 12,
    nz = 10;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / nz;
      pos.push(lerp(lerp(near[0], near[1], u), lerp(far[0], far[1], u), v), 0.016, lerp(near[2], far[2], v));
      const k = (1 - v) ** 1.6 * smoothstep(Math.min(u, 1 - u), 0, 0.06 + 0.3 * v);
      col.push(c.r * k, c.g * k, c.b * k);
      if (i && j) {
        const a = j * (nx + 1) + i;
        idx.push(a, a - 1, a - nx - 1, a - 1, a - nx - 2, a - nx - 1);
      }
    }
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ ...light, vertexColors: true }));
  m.renderOrder = 1;
  s.add(m);
  return m;
}

/** The floor splits along a line, throwing up boards as it runs. Drive `k` from 0 to 1. */
export class Fissure {
  root = new T.Group();
  k = 0;
  private boards;
  private spots: { u: number; at: T.Vector3; q: T.Quaternion; s: T.Vector3 }[] = [];
  private gap: T.Mesh;
  private n = 30;
  constructor(
    private s: Stage,
    readonly from: T.Vector3,
    readonly to: T.Vector3,
    width = 0.13,
    boards = 20,
  ) {
    const d = V().subVectors(to, from),
      len = d.length();
    d.normalize();
    const side = V(d.z, 0, -d.x),
      pos: number[] = [],
      idx: number[] = [],
      line: T.Vector3[] = [];
    let off = 0;
    for (let i = 0; i <= this.n; i++) {
      const u = i / this.n;
      off = off * 0.7 + R(-0.09, 0.09);
      const c = from.clone().addScaledVector(d, len * u).addScaledVector(side, off);
      line.push(c);
      const w = width * R(0.5, 1.15) * (1 - u) ** 0.55 + 0.006;
      for (const q of [-1, 1]) pos.push(c.x + side.x * w * q, 0.0135, c.z + side.z * w * q);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.gap = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x060304, side: T.DoubleSide }));
    this.gap.frustumCulled = false;
    this.boards = s.props.many("plank", boards);
    const yaw = Math.atan2(d.x, d.z);
    for (let i = 0; i < boards; i++) {
      const u = (i + R(0, 0.6)) / boards,
        q = i % 2 ? 1 : -1,
        l = R(0.18, 0.42) * (1.1 - 0.55 * u);
      const at = line[Math.floor(u * this.n)].clone().addScaledVector(side, q * R(0.12, 0.2));
      this.spots.push({
        u, at,
        q: new T.Quaternion().setFromEuler(new T.Euler(R(-0.35, 0.35), yaw + R(-0.5, 0.5), -q * R(0.35, 0.95), "YXZ")),
        s: V(R(0.35, 0.7), R(0.6, 1), l),
      });
    }
    this.root.add(this.gap, this.boards.root);
    s.add(this.root);
    this.set(0);
  }
  private last = -1;
  set(k: number) {
    this.k = k;
    const n = Math.floor(k * this.n);
    this.gap.geometry.setDrawRange(0, n * 6);
    this.spots.forEach((b, i) => {
      const a = clamp((k - b.u) * 7, 0, 1),
        e = ease.over(a);
      this.boards.put(i, V(b.at.x, -0.02 + 0.09 * e, b.at.z), new T.Quaternion().slerp(b.q, e), V(b.s.x, b.s.y, b.s.z).multiplyScalar(a > 0 ? 1 : 0));
    });
    // Splinters and dust ride on the leading end.
    for (; this.last < n - 1; this.last++) {
      const u = (this.last + 1) / this.n,
        p = V().lerpVectors(this.from, this.to, u);
      this.s.fx.splinters(p, 3, 0.85 * (1.15 - 0.6 * u));
      if (this.last % 2) this.s.fx.splinters(p, 1, 0.8, 0x8a1a24);
      this.s.fx.dust(p, 1, { spread: 0.5, up: 0.9, alpha: 0.34, size: 0.16, grow: 0.7, life: 0.9 });
    }
  }
}

/** The end of a cut log, rings and all. */
export function rings(s: Stage, r: number) {
  const t = s.paint("rings", 192, 192, grain);
  t.anisotropy = 4;
  const m = new T.Mesh(new T.CircleGeometry(r, 30), new T.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 }));
  m.receiveShadow = true;
  s.add(m);
  return m;
}
function grain(g: CanvasRenderingContext2D) {
  g.fillStyle = "#d8a767";
  g.fillRect(0, 0, 192, 192);
  for (let i = 1; i < 17; i++) {
    g.beginPath();
    for (let a = 0; a <= 64; a++) {
      const w = (a / 64) * Math.PI * 2,
        q = i * 6 * (1 + 0.05 * Math.sin(w * 2 + 1) + 0.03 * Math.sin(w * 5 + i));
      g.lineTo(100 + Math.cos(w) * q, 94 + Math.sin(w) * q);
    }
    g.strokeStyle = i % 3 ? "#b57d42" : "#8f5c2c";
    g.lineWidth = i % 3 ? 1.5 : 2.4;
    g.stroke();
  }
}
