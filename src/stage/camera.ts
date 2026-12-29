// The camera is a rig: a function that says where to stand and what to look at. The play
// camera trails the hero like a game; cutaways cut or glide in, then hand back.
import * as T from "three";
import type { Actor, Point } from "./actor";
import { vec } from "./actor";
import { ease, type Ease } from "./moves";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { clamp, damp, lerp, smoothstep } = T.MathUtils;
export class Shot {
  at = V(0, 1.5, -3);
  to = V(0, 1, 0);
  fov = 50;
  roll = 0;
  focus = 0; // 0: whatever it looks at
  blur = 0;
  copy(s: Shot) {
    this.at.copy(s.at);
    this.to.copy(s.to);
    this.fov = s.fov;
    this.roll = s.roll;
    this.focus = s.focus;
    this.blur = s.blur;
    return this;
  }
}
export type Rig = (s: Shot, t: number, dt: number) => void;
type Num3 = [number, number, number];

export class Eye {
  cam = new T.PerspectiveCamera(50, 1, 0.05, 220);
  shot = new Shot();
  private rig: Rig = () => {};
  private t = 0;
  private old?: { rig: Rig; t: number; shot: Shot; k: number; time: number; e: Ease };
  private fresh = new Shot();
  private trauma = 0;
  private clock = 0;
  hand = 0.35; // how much a held camera breathes
  private held = 0.35;
  /** How many cuts there have been: some people change things whenever nobody is looking. */
  cuts = 0;
  /** Somebody else has the camera. The film goes on being shot, only not by this one. */
  other?: Rig;
  private otherT = 0;
  /** Volume the lens must stay inside; keeps it out of walls. */
  box?: T.Box3;
  aspect = 16 / 9;

  cut(rig: Rig) {
    this.rig = rig;
    this.t = 0;
    this.old = undefined;
    this.cuts++;
  }
  glide(rig: Rig, time = 0.9, e: Ease = "soft") {
    this.old = { rig: this.rig, t: this.t, shot: new Shot().copy(this.shot), k: 0, time, e };
    this.rig = rig;
    this.t = 0;
  }
  kick(amount: number) {
    this.trauma = Math.min(1.2, Math.max(this.trauma, amount));
  }
  update(dt: number) {
    this.t += dt;
    this.clock += dt;
    const s = this.fresh;
    s.roll = s.focus = s.blur = 0;
    this.rig(s, this.t, dt);
    const o = this.old;
    if (o) {
      o.t += dt;
      o.k += dt / o.time;
      o.rig(o.shot, o.t, dt);
      const k = ease[o.e](Math.min(1, o.k));
      this.shot.at.lerpVectors(o.shot.at, s.at, k);
      this.shot.to.lerpVectors(o.shot.to, s.to, k);
      for (const c of ["fov", "roll", "focus", "blur"] as const) this.shot[c] = lerp(o.shot[c], s[c], k);
      if (o.k >= 1) this.old = undefined;
    } else this.shot.copy(s);
    if (this.other) {
      const o = this.shot;
      o.roll = o.focus = o.blur = 0;
      this.other(o, (this.otherT += dt), dt);
    } else this.otherT = 0;
    const c = this.cam,
      q = this.shot;
    if (this.box) this.box.clampPoint(q.at, q.at);
    this.trauma = Math.max(0, this.trauma - dt * (0.9 + this.trauma * 1.4));
    this.held = damp(this.held, this.hand, 4, dt);
    const n = (seed: number, hz: number) =>
      Math.sin(this.clock * hz + seed) * 0.5 + Math.sin(this.clock * hz * 1.73 + seed * 2.1) * 0.3 + Math.sin(this.clock * hz * 2.9 + seed * 3.7) * 0.2;
    const k = this.trauma ** 2,
      h = this.held;
    c.position.copy(q.at);
    c.up.set(0, 1, 0);
    c.lookAt(q.to);
    c.rotateZ(q.roll + n(1, 31) * k * 0.05 + n(4, 0.9) * h * 0.004);
    c.rotateX(n(2, 37) * k * 0.05 + n(5, 1.1) * h * 0.006);
    c.rotateY(n(3, 34) * k * 0.05 + n(6, 0.8) * h * 0.006);
    c.translateX(n(7, 29) * k * 0.09);
    c.translateY(n(8, 33) * k * 0.09);
    // Every shot is composed for 16:9. A tablet keeps nearly all of its width, a phone held
    // upright rather less, or everybody would be tiny.
    const tan = Math.tan((q.fov * Math.PI) / 360);
    const keep = lerp(0.62, 0.94, smoothstep(this.aspect, 0.75, 1.3));
    const need = (tan * (16 / 9) * keep) / this.aspect;
    c.fov = clamp((Math.atan(Math.max(tan, need)) * 360) / Math.PI, 5, 106);
    c.aspect = this.aspect;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
}

// --- Rigs --------------------------------------------------------------------
export type FollowOptions = {
  back?: number; up?: number; side?: number; look?: number; ahead?: number; fov?: number;
  yaw?: number; // fixed heading; otherwise swings round behind the hero
  lag?: number; swing?: number; blur?: number;
};
/** The play view: over the shoulder, a little late, looking where the hero is going. */
export function follow(a: Actor, o: FollowOptions = {}): Rig {
  const p = V(),
    f = V(),
    r = V();
  let yaw = o.yaw ?? a.yaw,
    fov = o.fov ?? 52,
    ready = false;
  return (s, _t, dt) => {
    const back = o.back ?? 2.7,
      lag = o.lag ?? 7;
    if (o.yaw !== undefined) yaw = o.yaw;
    else {
      const d = ((((a.yaw - yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      yaw += d * (1 - Math.exp(-(o.swing ?? 3) * dt));
    }
    f.set(Math.sin(yaw), 0, Math.cos(yaw));
    r.set(-f.z, 0, f.x);
    if (!ready || p.distanceToSquared(a.pos) > 9) p.copy(a.pos);
    ready = true;
    const k = 1 - Math.exp(-lag * dt);
    p.x += (a.pos.x - p.x) * k * 0.75;
    p.z += (a.pos.z - p.z) * k;
    p.y += (a.pos.y - p.y) * k * 0.5;
    fov = damp(fov, (o.fov ?? 52) + clamp(a.speed - 2.2, 0, 4) * 2.6, 4, dt);
    s.to.copy(p).addScaledVector(f, o.ahead ?? 1.1).addScaledVector(r, (o.side ?? 0) * 0.55);
    s.to.y += o.look ?? 0.95;
    s.at.copy(p).addScaledVector(f, -back).addScaledVector(r, o.side ?? 0);
    s.at.y += o.up ?? 1.6;
    s.fov = fov;
    s.focus = back;
    s.blur = o.blur ?? 0;
  };
}
/** A placed camera, optionally creeping. */
export const fixed = (at: Num3, to: Num3 | Actor, fov = 45, o: { creep?: Num3; blur?: number; roll?: number; look?: number; lag?: number; focus?: number } = {}): Rig => {
  const p = V();
  let ready = false;
  return (s, t, dt) => {
    s.at.set(...at);
    if (o.creep) s.at.addScaledVector(V(...o.creep), t);
    if (Array.isArray(to)) s.to.set(...to);
    else {
      const q = to.head(V()).setY(to.pos.y + (o.look ?? 0.95));
      if (!ready) p.copy(q);
      ready = true;
      p.lerp(q, 1 - Math.exp(-(o.lag ?? 9) * dt));
      s.to.copy(p);
    }
    s.fov = fov;
    s.roll = o.roll ?? 0;
    s.blur = o.blur ?? 0;
    s.focus = o.focus ?? 0;
  };
};
/** From one framing to another over time. */
export const move = (a: [Num3, Num3, number], b: [Num3, Num3, number], time: number, o: { e?: Ease; blur?: number; roll?: [number, number] } = {}): Rig => (s, t) => {
  const k = ease[o.e ?? "soft"](Math.min(1, t / time));
  s.at.set(...a[0]).lerp(V(...b[0]), k);
  s.to.set(...a[1]).lerp(V(...b[1]), k);
  s.fov = lerp(a[2], b[2], k);
  s.roll = o.roll ? lerp(o.roll[0], o.roll[1], k) : 0;
  s.blur = o.blur ?? 0;
};
/** Mounted on a figure's own frame: right, up, forward. */
export const beside = (a: Actor, at: Num3, to: Num3, fov = 40, o: { lag?: number; blur?: number; yaw?: number; roll?: number; creep?: Num3; focus?: number } = {}): Rig => {
  const p = V(),
    f = V(),
    r = V();
  let ready = false,
    yaw = o.yaw ?? a.yaw;
  return (s, t, dt) => {
    if (!ready) p.copy(a.pos);
    ready = true;
    p.lerp(a.pos, 1 - Math.exp(-(o.lag ?? 12) * dt));
    if (o.yaw === undefined) yaw = damp(yaw, a.yaw, 6, dt);
    f.set(Math.sin(yaw), 0, Math.cos(yaw));
    r.set(-f.z, 0, f.x);
    const c = o.creep ?? [0, 0, 0];
    s.at.copy(p).addScaledVector(r, at[0] + c[0] * t).addScaledVector(f, at[2] + c[2] * t);
    s.at.y += at[1] + c[1] * t;
    s.to.copy(p).addScaledVector(r, to[0]).addScaledVector(f, to[2]);
    s.to.y += to[1];
    s.fov = fov;
    s.roll = o.roll ?? 0;
    s.blur = o.blur ?? 0;
    s.focus = o.focus ?? 0;
  };
};
/** A close-up that finds the face wherever the body has put it: right, up, forward of the head. */
export const face = (a: Actor, at: Num3, fov = 30, o: { aim?: Num3; blur?: number; roll?: number; creep?: Num3; lag?: number; yaw?: number } = {}): Rig => {
  const h = V(),
    p = V();
  const yaw = o.yaw ?? a.yaw,
    f = V(Math.sin(yaw), 0, Math.cos(yaw)),
    r = V(-f.z, 0, f.x);
  let ready = false;
  return (s, t, dt) => {
    a.head(p);
    if (ready) h.lerp(p, 1 - Math.exp(-(o.lag ?? 2.5) * dt));
    else h.copy(p);
    ready = true;
    const c = o.creep ?? [0, 0, 0],
      m = o.aim ?? [0, 0, 0];
    s.at.copy(h).addScaledVector(r, at[0] + c[0] * t).addScaledVector(f, at[2] + c[2] * t);
    s.at.y += at[1] + c[1] * t;
    s.to.copy(h).addScaledVector(r, m[0]).addScaledVector(f, m[2]);
    s.to.y += m[1];
    s.fov = fov;
    s.roll = o.roll ?? 0;
    s.blur = o.blur ?? 0;
  };
};
export const chase = (at: () => T.Vector3, to: () => T.Vector3, fov = 45, blur = 0): Rig => (s) => {
  s.at.copy(at());
  s.to.copy(to());
  s.fov = fov;
  s.blur = blur;
};
export const point = (p: Point) => vec(p);
