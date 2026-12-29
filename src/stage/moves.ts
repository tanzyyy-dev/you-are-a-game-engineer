// The movement library. Gaits are functions of the stride so planted feet never slide;
// one-off actions are key poses with their own timing.
import * as T from "three";
import { flip, mixPose, pose, stand, type Part, type Pose } from "./puppet";

const { lerp, clamp } = T.MathUtils;
const TAU = Math.PI * 2;
export const ease = {
  line: (k: number) => k,
  soft: (k: number) => k * k * (3 - 2 * k),
  in: (k: number) => k * k * k,
  out: (k: number) => 1 - (1 - k) ** 3,
  over: (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2,
  snap: (k: number) => 1 - (1 - k) ** 6,
};
export type Ease = keyof typeof ease;
const soft = ease.soft;
const wave = (u: number, ph = 0) => Math.sin((u + ph) * TAU);

export type Gait = { period: number; length: number; at: (u: number) => Pose };

function foot(u: number, duty: number, len: number, lift: number, heel: number, toe: number) {
  u = ((u % 1) + 1) % 1;
  if (u < duty) {
    const k = u / duty;
    return {
      z: len * (0.5 - k),
      y: 0,
      p: k < 0.16 ? -heel * (1 - k / 0.16) : k > 0.62 ? toe * soft((k - 0.62) / 0.38) : 0,
    };
  }
  const k = (u - duty) / (1 - duty);
  return {
    z: len * (-0.5 + soft(k)),
    y: lift * Math.sin(Math.PI * k ** 0.85),
    p: lerp(toe, -heel, soft(Math.min(1, k * 1.15))) + 0.35 * toe * Math.sin(Math.PI * k),
  };
}
type Style = {
  duty: number;
  lift: number;
  heel: number;
  toe: number;
  bob: number;
  low: number;
  wide?: number;
  hips?: number;
  roll?: number;
  extra: (u: number) => Part;
};
/** Build a gait: u = 0 when the left foot lands. */
function gait(period: number, length: number, s: Style): Gait {
  return {
    period,
    length,
    at(u) {
      const step = length * s.duty; // ground covered while a foot is down
      const l = foot(u, s.duty, step, s.lift, s.heel, s.toe),
        r = foot(u + 0.5, s.duty, step, s.lift, s.heel, s.toe);
      const c = Math.cos((u - 0.06) * TAU * 2);
      return pose({
        ax: s.wide ?? 0, az: l.z, ay: l.y, ap: l.p,
        bx: s.wide ?? 0, bz: r.z, by: r.y, bp: r.p,
        y: -s.low - s.bob * c,
        yaw: -(s.hips ?? 0.12) * Math.cos(u * TAU),
        roll: (s.roll ?? 0.05) * wave(u, -0.05),
        x: 0.012 * wave(u, 0.02),
        twist: (s.hips ?? 0.12) * 1.7 * Math.cos(u * TAU),
        turn: -(s.hips ?? 0.12) * 0.7 * Math.cos(u * TAU),
        ...s.extra(u),
      });
    },
  };
}
const swing = (u: number, a: number, base: Part): Part => {
  const c = Math.cos(u * TAU) * a;
  return {
    ...base,
    lf: (base.lf ?? 0) - c, rf: (base.rf ?? 0) + c,
    lu: (base.lu ?? -0.8) + Math.abs(c) * 0.12, ru: (base.ru ?? -0.8) + Math.abs(c) * 0.12,
  };
};

export const gaits = {
  walk: gait(0.86, 0.78, {
    duty: 0.6, lift: 0.07, heel: 0.35, toe: 0.55, bob: 0.014, low: 0.012,
    extra: (u) => ({ ...swing(u, 0.34, { lo: 0.36, ro: 0.36, lu: -0.82, ru: -0.82, lf: 0.12, rf: 0.12, le: 0.1, re: 0.1 }), bend: 0.05, pitch: 0.03 }),
  }),
  // Cat-burglar tiptoe: high knees, soft landings, paws up.
  sneak: gait(1.5, 0.74, {
    duty: 0.62, lift: 0.15, heel: -0.3, toe: 0.75, bob: 0.024, low: 0.062, wide: 0.012, hips: 0.1, roll: 0.09,
    extra: (u) => {
      const a = wave(u, 0.02);
      return {
        pitch: 0.2, bend: 0.3, nod: -0.36, side: 0.07 * a, tilt: -0.05 * a,
        lo: 0.36, lu: 0.16 + 0.16 * a, lf: 0.72, lb: -0.5, li: 0.25, lr: 0.3, lh: 0.1, le: 0.5,
        ro: 0.36, ru: 0.16 - 0.16 * a, rf: 0.72, rb: -0.5, ri: 0.25, rr: 0.3, rh: 0.1, re: 0.5,
        ap: Math.max(0, foot(u, 0.62, 1, 1, -0.3, 0.75).p), bp: Math.max(0, foot(u + 0.5, 0.62, 1, 1, -0.3, 0.75).p),
      };
    },
  }),
  // The shinobi sprint: body thrown forward, arms left behind.
  dash: gait(0.36, 1.75, {
    duty: 0.34, lift: 0.17, heel: 0.1, toe: 0.95, bob: 0.03, low: 0.05, hips: 0.16, roll: 0.05,
    extra: (u) => ({
      pitch: 0.46, bend: 0.3, nod: -0.62, z: -0.02,
      lo: 0.4, lu: 0.1 + 0.05 * wave(u * 2), lf: -0.88, li: 0.1, lr: 0.15, lh: 0, le: -0.2,
      ro: 0.4, ru: 0.1 - 0.05 * wave(u * 2), rf: -0.88, ri: 0.1, rr: 0.15, rh: 0, re: -0.2,
    }),
  }),
  run: gait(0.44, 1.5, {
    duty: 0.38, lift: 0.14, heel: 0.2, toe: 0.85, bob: 0.03, low: 0.035, hips: 0.18, roll: 0.06,
    extra: (u) => ({
      ...swing(u, 0.72, { lo: 0.36, ro: 0.36, lu: -0.34, ru: -0.34, lf: 0.28, rf: 0.28, li: 0.8, ri: 0.8, lr: 0.9, rr: 0.9 }),
      pitch: 0.24, bend: 0.14, nod: -0.28,
    }),
  }),
  // The princess in a hurry: short quick steps, one hand gathering her hem.
  patter: gait(0.34, 1.05, {
    duty: 0.42, lift: 0.09, heel: 0.1, toe: 0.7, bob: 0.024, low: 0.02, hips: 0.12, roll: 0.09,
    extra: (u) => ({
      pitch: 0.16, bend: 0.06, nod: -0.14, side: 0.06 * wave(u),
      lo: 0.5, lu: -0.72 + 0.05 * wave(u * 2), lf: 0.3, li: 0.9, lr: 0.9, lh: 0.6,
      ro: 0.45, ru: 0.1 + 0.16 * wave(u * 2), rf: 0.55 + 0.2 * wave(u), ri: 0.2, rr: 0.2, rh: 0.1,
    }),
  }),
  tiptoe: gait(0.92, 0.5, {
    duty: 0.62, lift: 0.07, heel: -0.2, toe: 0.7, bob: 0.016, low: 0.03, hips: 0.07, roll: 0.07,
    extra: (u) => {
      const a = wave(u, 0.02);
      return {
        pitch: 0.12, bend: 0.2, nod: -0.22, tilt: -0.05 * a,
        lo: 0.2, lu: 0.12 + 0.05 * a, lf: 0.72, li: 0.3, lr: 0.35, lb: -0.4,
        ro: 0.2, ru: 0.12 - 0.05 * a, rf: 0.72, ri: 0.3, rr: 0.35, rb: -0.4,
        ap: Math.max(0.12, foot(u, 0.62, 1, 1, -0.2, 0.7).p), bp: Math.max(0.12, foot(u + 0.5, 0.62, 1, 1, -0.2, 0.7).p),
      };
    },
  }),
  // A guard's rolling stroll, belly first.
  amble: gait(1.02, 0.72, {
    duty: 0.62, lift: 0.06, heel: 0.4, toe: 0.5, bob: 0.016, low: 0.01, hips: 0.16, roll: 0.11, wide: 0.03,
    extra: (u) => ({ ...swing(u, 0.26, { lo: 0.55, ro: 0.55, lu: -0.74, ru: -0.74, lf: 0.05, rf: 0.05 }), bend: -0.1, side: 0.05 * wave(u) }),
  }),
  // Something very heavy.
  stomp: gait(1.5, 1.7, {
    duty: 0.66, lift: 0.16, heel: 0.5, toe: 0.4, bob: 0.03, low: 0.03, hips: 0.2, roll: 0.09, wide: 0.05,
    extra: (u) => ({ ...swing(u, 0.2, { lo: 0.6, ro: 0.6, lu: -0.66, ru: -0.66, lf: 0.1, rf: 0.1 }), bend: 0.12, side: 0.07 * wave(u) }),
  }),
} satisfies Record<string, Gait>;
export type GaitName = keyof typeof gaits;
/** The same steps, taken backwards. */
export const reversed = (g: Gait): Gait => ({ ...g, at: (u) => g.at(1 - (((u % 1) + 1) % 1)) });

// --- Still poses ------------------------------------------------------------
const still = <K extends string>(o: Record<K, Part>) => o;
export const poses = still({
  stand: {},
  ready: { y: -0.05, bend: 0.14, pitch: 0.06, nod: -0.1, ax: 0.03, bx: 0.03, az: 0.07, bz: -0.09, lo: 0.42, lu: -0.4, lf: 0.55, li: 0.4, ro: 0.5, ru: -0.55, rf: -0.1, ri: 0.4 },
  crouch: { y: -0.15, z: -0.02, pitch: 0.28, bend: 0.36, nod: -0.5, ax: 0.03, bx: 0.03, az: 0.09, bz: -0.1, bp: 0.7, lo: 0.4, lu: -0.8, lf: 0.45, ro: 0.45, ru: -0.62, rf: 0.2 },
  // One arm flung out: stop.
  halt: { y: -0.05, bend: 0.1, pitch: 0.04, nod: -0.06, az: 0.08, bz: -0.07, lo: 0.98, lu: 0.05, lf: -0.08, li: 0, lr: 0, lh: 0, lb: 0.2, ro: 0.4, ru: -0.5, rf: 0.5, ri: 0.6, rr: 0.7 },
  listen: { y: -0.08, bend: 0.2, nod: -0.05, tilt: 0.2, turn: -0.4, az: 0.08, bz: -0.06, lo: 0.3, lu: -0.4, lf: 0.6, ro: 0.42, ru: 0.7, rf: 0.42, rb: -0.4, ri: 0, rr: 0 },
  kneel: { y: -0.19, z: -0.01, bend: 0.24, nod: -0.16, az: 0.11, ax: 0.02, bz: -0.15, bp: 1.15, lo: 0.4, lu: -0.62, lf: 0.55, ro: 0.4, ru: -0.8, rf: 0.2, li: 0.7, lr: 0.8 },
  bow: { y: -0.19, z: -0.02, bend: 0.62, nod: 0.3, az: 0.11, ax: 0.02, bz: -0.15, bp: 1.15, lo: 0.3, lu: -0.62, lf: 0.62, li: 1, lr: 1, lh: 0.8, ro: 0.34, ru: -0.86, rf: 0.28 },
  // Reaching into the pouch, winding up, and the throw itself.
  pouch: { y: -0.05, bend: 0.12, twist: -0.24, nod: -0.05, az: 0.08, bz: -0.08, lo: 0.4, lu: -0.4, lf: 0.6, ro: 0.42, ru: -0.72, rf: -0.4, ri: 0.8, rr: 0.9 },
  aim: { y: -0.06, bend: 0.12, twist: -0.4, turn: 0.34, nod: -0.05, az: 0.12, bz: -0.1, bp: 0.2, lo: 0.32, lu: -0.05, lf: 0.94, li: 0, lr: 0.9, ro: 0.62, ru: 0.32, rf: -0.45, ri: 0.8, rr: 0.9, rh: 0.6 },
  cast: { y: -0.08, z: 0.05, bend: 0.3, pitch: 0.1, twist: 0.42, turn: -0.3, nod: -0.24, az: 0.14, bz: -0.14, bp: 0.8, lo: 0.55, lu: -0.5, lf: -0.4, ro: 0.1, ru: -0.05, rf: 0.98, ri: 0.1, rr: 0.15, rh: 0 },
  // Leaning back on the heels, everything flung up.
  startle: { y: 0.0, z: -0.05, bend: -0.34, pitch: -0.12, nod: 0.08, az: 0.1, bz: -0.06, ap: -0.4, lo: 0.75, lu: 0.5, lf: 0.3, li: 0, lr: 0, lh: 0, lb: 0.5, ro: 0.75, ru: 0.5, rf: 0.3, ri: 0, rr: 0, rh: 0, rb: 0.5 },
  frozen: { y: -0.01, z: -0.035, bend: -0.22, pitch: -0.05, nod: 0.12, az: 0.05, bz: -0.04, lo: 0.62, lu: -0.3, lf: 0.45, li: 0, lr: 0, ro: 0.62, ru: -0.3, rf: 0.45, ri: 0, rr: 0, lb: 0.7, rb: 0.7 },
  clutch: { y: -0.03, bend: 0.18, nod: 0.02, tilt: 0.1, az: 0.03, bz: -0.03, aw: -0.15, bw: -0.15, lo: 0.02, lu: 0.12, lf: 0.68, li: 0.9, lr: 0.9, ro: 0.04, ru: 0.06, rf: 0.7, ri: 0.9, rr: 0.9, le: 0.3, re: 0.3 },
  demure: { nod: 0.05, lo: -0.02, lu: -0.52, lf: 0.6, li: 0.5, lr: 0.6, ro: 0.0, ru: -0.5, rf: 0.64, ri: 0.5, rr: 0.6, az: 0, bz: 0, aw: -0.1, bw: -0.1 },
  seal: { y: -0.05, bend: 0.06, nod: 0.08, az: 0.06, bz: -0.05, ax: 0.03, bx: 0.03, lo: -0.12, lu: 0.0, lf: 0.74, li: 0, lr: 1, lh: 0.8, lt: 0.5, ro: -0.1, ru: -0.12, rf: 0.72, ri: 0, rr: 1, rh: 0.8, rt: 0.5, le: 0.7, re: 0.7 },
  slam: { y: -0.2, z: 0.03, pitch: 0.42, bend: 0.62, nod: -0.55, az: 0.14, ax: 0.05, bz: -0.16, bx: 0.03, bp: 1.0, lo: 0.6, lu: -0.4, lf: -0.4, ro: 0.05, ru: -0.95, rf: 0.42, ri: 0, rr: 0, rh: 0 },
  // Left forearm across the face, braced on the right hand.
  guard: { y: -0.11, z: -0.03, bend: 0.1, pitch: 0.05, nod: 0.04, twist: -0.2, az: 0.14, ax: 0.04, bz: -0.15, bx: 0.04, bp: 0.4, lo: -0.18, lu: 0.52, lf: 0.72, li: 1, lr: 1, lh: 1, le: 1.0, ro: -0.05, ru: 0.12, rf: 0.72, ri: 0.4, rr: 0.4, re: 0.5 },
  fling: { y: -0.05, z: 0.04, bend: -0.06, twist: 0.5, nod: -0.1, az: 0.16, bz: -0.14, bp: 0.6, lo: 0.92, lu: 0.55, lf: 0.25, li: 1, lr: 1, lh: 1, ro: 0.5, ru: -0.5, rf: -0.4 },
  tuck: { y: 0.02, pitch: 0.2, bend: 0.75, nod: 0.35, ay: 0.2, az: 0.12, ap: 0.5, by: 0.2, bz: 0.1, bp: 0.5, lo: 0.3, lu: -0.55, lf: 0.6, li: 1, lr: 1, ro: 0.3, ru: -0.55, rf: 0.6, ri: 1, rr: 1 },
  leap: { y: 0.03, pitch: 0.3, bend: 0.1, nod: -0.3, ay: 0.15, az: 0.2, ap: 0.2, by: 0.09, bz: -0.24, bp: 1.1, lo: 0.6, lu: 0.35, lf: -0.6, li: 0, lr: 0, ro: 0.5, ru: 0.2, rf: 0.7, ri: 0.3, rr: 0.3 },
  fall: { y: 0.03, pitch: 0.06, bend: 0.12, nod: -0.05, ay: 0.09, az: 0.1, ap: 0.4, by: 0.05, bz: -0.08, bp: 0.6, lo: 0.8, lu: 0.55, lf: 0.0, li: 0, lr: 0, ro: 0.8, ru: 0.55, rf: 0.0, ri: 0, rr: 0 },
  land: { y: -0.19, pitch: 0.36, bend: 0.45, nod: -0.55, az: 0.1, ax: 0.05, bz: -0.06, bx: 0.05, bp: 0.5, lo: 0.7, lu: -0.3, lf: -0.5, ro: 0.2, ru: -0.95, rf: 0.35, ri: 0, rr: 0, squash: -0.1 },
  skid: { y: -0.12, z: -0.06, pitch: -0.16, bend: 0.4, nod: -0.2, yaw: 0.5, twist: -0.3, turn: -0.2, az: 0.24, ax: 0.03, ap: -0.35, bz: -0.12, bp: 0.3, bx: 0.05, lo: 0.7, lu: -0.1, lf: -0.4, ro: 0.55, ru: -0.7, rf: 0.45 },
  // Hanging head-down from the rafters by the knees.
  bat: { spin: Math.PI, y: 0.0, bend: 0.12, nod: -0.5, ay: 0.12, az: -0.06, ap: 0.9, by: 0.12, bz: -0.06, bp: 0.9, lo: 0.3, lu: 0.5, lf: 0.72, ro: 0.3, ru: 0.5, rf: 0.72, li: 0.6, ri: 0.6 },
  // Carrying someone in both arms, and being carried.
  cradle: { bend: -0.1, nod: -0.02, lo: 0.16, lu: -0.34, lf: 0.78, li: 0.4, lr: 0.4, lt: -0.5, ro: 0.16, ru: -0.34, rf: 0.78, ri: 0.4, rr: 0.4, rt: -0.5 },
  carried: { pitch: -1.05, bend: 0.62, nod: 0.3, ay: 0.36, az: 0.32, ap: 0.4, by: 0.33, bz: 0.32, bp: 0.4, lo: 0.3, lu: 0.4, lf: 0.55, ro: 0.1, ru: 0.1, rf: 0.7, li: 0.6, ri: 0.6 },
  tug: { y: -0.05, pitch: 0.2, bend: 0.1, nod: -0.2, az: 0.1, bz: -0.12, bp: 0.6, lo: 0.4, lu: -0.4, lf: 0.5, ro: 0.45, ru: -0.05, rf: -0.85, ri: 0.8, rr: 0.8 },
  cheer: { y: 0.02, bend: -0.1, nod: -0.15, lo: 0.42, lu: 0.88, lf: 0.15, ro: 0.42, ru: 0.88, rf: 0.15, li: 1, lr: 1, ri: 1, rr: 1 },
  point: { y: -0.03, bend: 0.04, twist: 0.2, az: 0.06, bz: -0.05, lo: 0.5, lu: -0.5, lf: -0.25, ro: 0.14, ru: 0.12, rf: 0.97, ri: 0, rr: 1, rh: 1 },
  hush: { y: -0.03, bend: 0.14, nod: 0.02, az: 0.05, bz: -0.04, lo: 0.4, lu: -0.62, lf: 0.4, ro: -0.08, ru: 0.42, rf: 0.62, ri: 0, rr: 1, rh: 1, re: 0.4 },
});
export type PoseName = keyof typeof poses;

// --- Key-pose timelines ------------------------------------------------------
export type Key = [at: number, p: Part | PoseName, e?: Ease];
export type Clip = { length: number; at: (t: number) => Pose };
const full = (p: Part | PoseName) => pose(typeof p === "string" ? poses[p] : p);
export function clip(keys: Key[], alive?: (t: number, p: Pose) => void): Clip {
  const ks = keys.map(([at, p, e]) => ({ at, p: full(p), e: ease[e ?? "soft"] }));
  return {
    length: ks[ks.length - 1].at,
    at(t) {
      let i = ks.findIndex((k) => k.at > t);
      if (i < 0) i = ks.length;
      const a = ks[Math.max(0, i - 1)],
        b = ks[Math.min(ks.length - 1, i)];
      const k = b.at > a.at ? clamp((t - a.at) / (b.at - a.at), 0, 1) : 1;
      const p = mixPose(a.p, b.p, b.e(k));
      alive?.(t, p);
      return p;
    },
  };
}
/** Held pose that still breathes and shifts its weight. */
export const hold = (p: Part | PoseName, amount = 1): Clip => {
  const base = full(p);
  return {
    length: Infinity,
    at(t) {
      const a = Math.sin(t * 2.1) * amount,
        b = Math.sin(t * 0.83 + 1) * amount;
      return {
        ...base,
        y: base.y - 0.004 + a * 0.004,
        x: base.x + b * 0.006,
        side: base.side + b * 0.014,
        bend: base.bend + a * 0.01,
        lu: base.lu + a * 0.012,
        ru: base.ru + a * 0.012,
        tilt: base.tilt + b * 0.02,
      };
    },
  };
};
/** A tremble laid over any clip. */
export const shiver = (c: Clip, amount = 1, hz = 13): Clip => ({
  length: c.length,
  at(t) {
    const p = c.at(t);
    const a = Math.sin(t * hz * TAU) * amount;
    return { ...p, x: p.x + a * 0.004, side: p.side + a * 0.012, lo: p.lo + a * 0.012, ro: p.ro - a * 0.012, turn: p.turn + a * 0.016 };
  },
});
export const mirrored = (c: Clip): Clip => ({ length: c.length, at: (t) => pose(flip(c.at(t)), stand) });
