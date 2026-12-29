// What several of the endings need: a river instead of the road, another body for whatever they
// ride, people up to their necks in water, and something written across the whole picture.
import * as T from "three";
import type { Actor } from "../actor";
import type { Rig } from "../camera";
import { gaits } from "../moves";
import type { Part } from "../puppet";
import { Water } from "../sky";
import type { Stage } from "../stage";
import { V } from "../acts/kit";

const { sin, cos, PI } = Math;
export type Way = (u: number, at: T.Vector3) => number;

/** The road home, under water. */
export function river(s: Stage, way: Way, wide = 7.4) {
  const w = new Water(s.fx.noise, { y: 0, moon: [0.4, 0.3, 0.86], deep: 0x071224 }),
    n = 220,
    p: number[] = [],
    index: number[] = [],
    c = V();
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 * PI - PI;
    way(u, c);
    const l = Math.hypot(c.x, c.z);
    for (const q of [-0.5, 0.5]) p.push(c.x * (1 + (q * wide) / l), c.y + DEEP, c.z * (1 + (q * wide) / l));
    if (i < n) index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  w.mesh.geometry.dispose();
  w.mesh.geometry = g;
  w.mesh.frustumCulled = false;
  (w.mesh.material as T.ShaderMaterial).side = T.DoubleSide;
  s.add(w.mesh);
  s.each.add(() => void (w.uniforms.uTime.value = s.time));
  s.sound.bed("river", 0.8);
  return w;
}
/** How far above the road it stands. */
export const DEEP = 0.42;

/** Up to the neck, and getting along. Whoever swims is moved by somebody else. */
export const paddle = (beat = 5.2, from = 0) => (t: number): Part => {
  const a = t * beat + from;
  return {
    pitch: 0.42, bend: 0.06, nod: -0.42, side: 0.04 * sin(a), y: 0.02 * sin(2 * a),
    lo: 0.35 + 0.25 * sin(a), lu: 0.42 + 0.16 * cos(a), lf: 0.62 + 0.3 * sin(a), li: 0, lr: 0.1, lh: 0.1,
    ro: 0.35 - 0.25 * sin(a), ru: 0.42 - 0.16 * cos(a), rf: 0.62 - 0.3 * sin(a), ri: 0, rr: 0.1, rh: 0.1,
    az: -0.3 * sin(a), bz: 0.3 * sin(a), ap: 0.8, bp: 0.8,
  };
};
/** The water closes round their necks and leaves a trail. */
export function wake(s: Stage, who: Actor, level: () => number) {
  let told = 0;
  s.each.add(() => {
    if (!who.shown || s.time - told < 0.09) return;
    told = s.time;
    const y = level() + 0.03,
      back = who.forward(V()).multiplyScalar(-0.24);
    for (const q of [-1, 1]) {
      const at = V(who.pos.x + q * 0.24 * cos(who.yaw), y, who.pos.z - q * 0.24 * sin(who.yaw)).add(back);
      s.fx.smoke.emit(at, V(q * 0.35 * cos(who.yaw), 0.02, -q * 0.35 * sin(who.yaw)), { life: 1.1, size: 0.07, grow: 0.42, alpha: 0.13, drag: 1.5, c: 0xdce8fa });
    }
  });
}

/** Somebody else's body, moved by the toad's: what it had on is put away until the scene is over. */
export function costume(toad: Actor, thing: T.Object3D) {
  for (const m of toad.p.meshes) m.visible = false;
  thing.position.sub(toad.p.rest.hips);
  toad.p.bones.hips.add(thing);
}
/** Wherever the script seats them, they are to sit here instead. In the toad's own measure. */
export function reseated(s: Stage, toad: Actor, riders: Actor[], where: (who: Actor, x: number, z: number) => [x: number, y: number, z: number], yaw?: (who: Actor) => number) {
  const mine = new WeakSet<object>(),
    { hips } = toad.p.rest,
    each = () => {
      for (const a of riders) {
        const m = a.mount;
        if (!m || m.host !== toad || mine.has(m)) continue;
        const e = m.at.elements,
          k = Math.hypot(e[0], e[1], e[2]),
          [x, y, z] = where(a, e[12] / k, (e[14] + 0.65) / k);
        const at = new T.Matrix4().makeRotationY(yaw?.(a) ?? 0).scale(V(k, k, k)).setPosition(x - hips.x, y - hips.y, z - hips.z);
        mine.add((a.mount = { host: toad, bone: "hips", at, k: 1 }));
        a.ride();
      }
    };
  s.each.add(each);
  return () => s.each.delete(each);
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
/** Something written over the picture, by the same hand that writes it on the photograph. */
export function written(s: Stage, name: string, draw: Draw) {
  const e = s.hud.panel(`written ${name}`, "<canvas></canvas>"),
    c = e.querySelector("canvas")!,
    { width, height } = e.getBoundingClientRect(),
    k = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.max(2, Math.round(width * k));
  c.height = Math.max(2, Math.round(height * k));
  draw(c.getContext("2d")!, c.width, c.height);
  return e;
}

export type Lane = { who: Actor; ahead: number; side: number; over?: Part; gait?: keyof typeof gaits };
/** Home on foot. Everybody keeps their place in the procession; the road bends, and so do they. */
export function stroll(s: Stage, way: Way, lanes: Lane[], pace = 0.92) {
  const go = { u: 0, pace },
    at = V(),
    left = V(),
    steps = new Map(lanes.map((l, i) => [l.who, 0.23 * i]));
  const each = (dt: number) => {
    go.u += (go.pace * dt) / 46;
    for (const { who, ahead, side, gait } of lanes) {
      who.mount = undefined;
      who.yaw = way(go.u + ahead / 46, at);
      who.pos.copy(at).addScaledVector(left.set(cos(who.yaw), 0, -sin(who.yaw)), side);
      who.up.set(0, 1, 0);
      const was = steps.get(who)!,
        now = was + (go.pace * dt) / (gaits[gait ?? "walk"].length * who.p.unit);
      steps.set(who, now);
      if (Math.floor(now * 2) > Math.floor(was * 2)) s.step(who, who.p.unit > 1 ? 1.6 : 0.7);
    }
    s.floor = lanes[0].who.pos.y;
  };
  for (const { who, over, gait } of lanes) {
    who.halt();
    who.unfollow();
    who.loose = undefined;
    who.layer("jog", null, 99);
    who.layer("walk", () => ({ ...gaits[gait ?? "walk"].at(steps.get(who)!), ...over }), 60);
  }
  s.each.add(each);
  return {
    go,
    place(u: number) {
      go.u = u;
      each(0);
    },
    stop() {
      s.each.delete(each);
      for (const { who } of lanes) who.layer("walk", null, 12);
    },
    /** Measured from the middle of the road: so far behind, to the left, up; looking so far ahead. */
    view(back: number, side: number, up: number, ahead: number, look: number, fov: number, o: { facing?: 1 | -1; creep?: number; aside?: number } = {}): Rig {
      const p = V(),
        f = V(),
        l = V();
      return (q, t) => {
        const yaw = way(go.u, p);
        f.set(sin(yaw), 0, cos(yaw)).multiplyScalar(o.facing ?? 1);
        l.set(cos(yaw), 0, -sin(yaw));
        q.at.copy(p).addScaledVector(f, -back + (o.creep ?? 0) * t).addScaledVector(l, side);
        q.at.y += up;
        q.to.copy(p).addScaledVector(f, ahead).addScaledVector(l, o.aside ?? 0);
        q.to.y += look;
        q.fov = fov;
      };
    },
  };
}
/** On somebody's shoulder, at the height of their ear. */
export const perched: Part = { y: -0.2, bend: 0.04, ax: 0.05, bx: 0.05, az: 0.34, bz: 0.32, ap: -0.7, bp: -0.75, aw: 0.05, bw: 0.05, lo: 0.3, lu: -0.4, lf: 0.55, li: 0.5, lr: 0.6, ro: 0.3, ru: -0.4, rf: 0.55, ri: 0.5, rr: 0.6 };
export function shoulder(host: Actor, who: Actor, side: 1 | -1, y = 0.3) {
  who.halt();
  who.unfollow();
  who.loose = undefined;
  who.up.set(0, 1, 0);
  who.mount = { host, bone: "chest", at: new T.Matrix4().makeRotationY(-0.12 * side).setPosition(0.46 * side, y, 0.02), k: 1 };
  who.play(perched, 0.01);
}
