// What each performer does with the state the simulation hands them.
import * as T from "three";
import { World, beats } from "./world";
import { ground } from "./mansion";
import type { Act } from "./cast";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const ramp = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
const PI = Math.PI;
export type Film = {
  w: World;
  age: number; // seconds in the current mode, in stretched time
  outro: number; // real seconds since the result
  intro: number; // real seconds of prologue left behind, >= INTRO once the game runs
  clock: number;
  still: number; // seconds the hero has been stationary
};
export const ROOF = 5.4,
  DROP = 8.35,
  INTRO = 9.3;
/** Score time inside the ending; bars at 72 BPM. */
export const BAR = (4 * 60) / 72;
export type Part = { x: number; z: number; y: number; yaw: number; act: Act; on: boolean };
type Actor = World["hero"];
const place = (a: Actor): Part => ({ x: a.x, z: -a.d, y: ground(a.d), yaw: a.yaw, act: {}, on: true });

export function hero(f: Film, eyes: { lady: T.Vector3; guard: T.Vector3 }): Part {
  const { w, age, intro } = f;
  const h = w.hero,
    p = place(h);
  let a: Act = { look: null, face: "calm" };
  if (intro < ROOF) {
    // Waiting on the ridge, then gone.
    const j = Math.max(0, intro - (ROOF - 0.75)) / 0.75;
    p.x = 0.1 + j * 0.5;
    p.z = -12.6 - j * j * 2.4;
    p.y = 5.78 + Math.sin(Math.min(1, j * 1.25) * PI * 0.62) * 0.7 * (j > 0 ? 1 : 0) - j * j * 1.2;
    p.yaw = PI - 0.25;
    a =
      j > 0
        ? { crouch: 0.2, lean: 0.55, split: 0.3, left: [0.4, 0.25, -0.1], right: [-0.4, 0.25, -0.1], speed: 14, arms: 0 }
        : { crouch: 0.44, lean: 0.34, split: 0.22, spread: 0.12, left: [0.2, -0.16, 0.26], right: [-0.24, -0.3, 0.26], look: V(-2, 6.5, -40), nod: -0.05, tilt: 0.04 };
  } else if (intro < INTRO) {
    const t = intro - DROP;
    p.on = t > -0.34;
    p.y = Math.max(0, 2.9 * Math.min(1, (-t / 0.34) ** 1) * (t < 0 ? 1 : 0));
    a =
      t < 0.42
        ? { crouch: t < 0 ? 0.18 : 0.5, lean: 0.5, split: 0.2, left: [0.36, 0.1, 0.1], right: [-0.2, -0.36, 0.3], speed: 22, look: eyes.lady }
        : { crouch: 0.12, lean: 0.12, look: eyes.lady, speed: 6 };
  } else if (w.result) {
    if (w.result !== "escape") a = h.hurt ? { crouch: 0.52, lean: 0.62, split: 0.24, left: [0.1, 0.02, 0.2], right: [-0.2, -0.3, 0.3], face: "closed", speed: 5 } : { crouch: 0.2, lean: 0.3, look: eyes.lady, face: "wide" };
    else return finale(f, p, true, eyes.lady);
  } else
    switch (w.mode) {
      case "rescue":
        a =
          w.cage < 0.5
            ? { crouch: 0.16, lean: 0.24, split: 0.1, look: age > 0.5 && age < 2 ? eyes.lady : V(0.26, 0.95, 0.1), hold: "right", touch: V(0.22, 0.98, 0.15), left: [0.2, 0.02, 0.24], face: "calm" }
            : { lean: 0.06, look: eyes.lady, left: [0.16, 0.06, 0.38], face: "tender", speed: 5 };
        break;
      case "inspect":
        p.z = -8.52;
        a = { lean: 0.1, look: V(0.4 * Math.sin(age * 3.4), 1.5, -11), hold: "right", touch: V(-0.23, 1.3, -8.94), face: "half" };
        break;
      case "scout":
        a = { crouch: 0.13, lean: 0.16, look: V(-6, 0.9, -9.5), face: "calm" };
        break;
      case "retreat": {
        // Thrown back from the trap, eyes never leaving it.
        const hop = age < 0.52;
        if (hop) p.yaw = PI - 0.2;
        a = hop
          ? { lift: 0.42 * Math.sin((age / 0.52) * PI), crouch: 0.16, lean: -0.26, split: -0.26, left: [0.42, 0.22, 0.14], right: [-0.42, 0.18, 0.18], look: V(-6, 1, -9), face: "wide", speed: 26, arms: 0 }
          : { crouch: 0.08, look: age < 1 ? V(-6, 1, -9) : eyes.lady, face: age < 1 ? "wide" : "half" };
        break;
      }
      case "unlock":
        p.z = -8.42 + w.wall * 0.5;
        a =
          w.wall < 0.18
            ? { crouch: 0.05, lean: 0.12, look: V(5.7, 1.35, -9), hold: "right", touch: V(5.72, 1.32, -8.95), left: [0.16, 0.12, 0.3], face: "half" }
            : { lean: 0.26, split: 0.16, look: V(5.6, 1.3, -11), left: [0.1, 0.2, 0.4], right: [-0.1, 0.2, 0.4], face: "calm" };
        break;
      case "hide":
        a = { crouch: 0.36, lean: 0.34, split: 0.18, left: [0.2, -0.06, 0.32], right: [-0.24, 0.24, -0.02], look: eyes.guard, face: "half" };
        break;
      case "cross":
        a = { crouch: h.d < 21 ? 0.15 : 0.05, lean: 0.12, look: h.d < 21 && w.stunned <= 0 ? eyes.guard : h.d > 22 ? V(0, 2, -27) : null, face: "calm" };
        break;
      case "duel":
        a = duelHero(w, age, eyes.guard);
        break;
      case "regroup":
        a = { lean: 0.08, look: eyes.lady, left: h.moving ? [0.25, -0.06, 0.07] : [0.12, 0.04, 0.36], face: h.moving ? "worry" : "tender", talk: false, speed: 5 };
        break;
      case "watch":
        a = { crouch: 0.2, lean: 0.24, split: 0.2, look: V(2.2 * Math.sin(w.angle), 1.4, -27), left: [0.24, 0.02, 0.24], right: [-0.26, 0.0, -0.06], face: "half" };
        break;
      case "dash":
        a = { crouch: 0.26, lean: 0.62, left: [0.3, 0.14, -0.36], right: [-0.3, 0.1, -0.36], look: V(-0.3, 0.9, -31), face: "fierce", speed: 16, arms: 0 };
        break;
      case "brake":
        a = w.operation > 0 ? { lean: 0.3, split: 0.2, crouch: 0.12, hold: "right", touch: V(1.52, 1.42, -30.72), look: V(0, 1.6, -27), face: "fierce" } : { look: V(1.57, 1.2, -30.7) };
        break;
      case "call":
        a = { look: eyes.lady, face: "tender", left: age > 0.35 && age < 2 ? [0.24, 0.42 + Math.sin(age * 9) * 0.06, 0.26] : [0.25, -0.06, 0.07], lean: 0.05 };
        break;
      case "exit":
        a = { look: h.d < 34 ? V(0, 5, -60) : Math.sin(f.clock * 1.1) > 0.2 ? eyes.lady : V(0, 5, -60), face: "tender" };
        break;
      default: {
        const apart = Math.hypot(h.x - w.lady.x, h.d - w.lady.d) > 1.7;
        a = { crouch: 0.06, look: apart || Math.sin(f.clock * 1.7) > 0.75 ? eyes.lady : null, face: "calm" };
      }
    }
  p.act = a;
  return p;
}
function duelHero(w: World, age: number, foe: T.Vector3): Act {
  const t = w.duel;
  const guardStance: Act = { drawn: true, crouch: 0.2, split: 0.27, twist: 0.3, lean: 0.12, right: [-0.1, 0.1, 0.36], left: [0.06, 0.03, 0.31], aim: [0.22, 0.8, 0.55], look: foe, face: "fierce", speed: 12, arms: 0 };
  if (w.alerted) {
    if (t < 0) return w.startled > 0.35 ? { ...guardStance, crouch: 0.12, right: [-0.18, 0.36, -0.06], aim: [0.5, 0.75, -0.4], speed: 14 } : { ...guardStance, twist: 0.1 };
    if (t < 0.36) return guardStance;
    if (t < beats.parry - 0.03) return { ...guardStance, twist: 0.6, right: [-0.26, 0.16, 0.2], aim: [-0.7, 0.6, 0.35], speed: 20 };
    if (t < 0.98) return { ...guardStance, twist: -0.42, lean: -0.02, right: [0.16, 0.28, 0.34], left: [0.22, 0.2, 0.3], aim: [0.9, 0.42, 0.2], speed: 40 };
    if (t < 1.36) return { ...guardStance, crouch: 0.26 };
    if (t < 1.86) return { ...guardStance, crouch: 0.5, lean: 0.66, split: 0.34, twist: 0.5, right: [-0.32, 0.02, -0.1], left: [0.24, -0.3, 0.3], aim: [-0.5, 0.05, -0.85], speed: 24, bend: 0.12 };
    if (t < 2.3) return { ...guardStance, crouch: 0.3, lean: 0.2, twist: 0.85, right: [-0.33, 0.1, -0.06], left: [0.12, 0.12, 0.3], aim: [-0.9, 0.1, -0.35], speed: 18 };
  }
  // Flat of the blade across the ribs, then a held breath.
  if (age < 9 && w.stunned > 8.35) return { ...guardStance, crouch: 0.17, split: 0.34, twist: -0.75, lean: 0.24, right: [0.3, 0.16, 0.3], left: [0.3, -0.06, 0.06], aim: [0.92, 0.12, 0.28], speed: 44 };
  return { ...guardStance, crouch: 0.08, twist: -0.1, lean: 0.04, right: [-0.26, -0.04, 0.16], left: [0.24, -0.06, 0.08], aim: [-0.4, -0.62, 0.62], speed: 6, face: "half" };
}

export function lady(f: Film, eyes: { hero: T.Vector3; guard: T.Vector3 }): Part {
  const { w, age, intro } = f;
  const l = w.lady,
    p = place(l);
  const clasp: Act = { left: [0.035, 0.2, 0.15], right: [-0.035, 0.18, 0.16] };
  const gasp: Act = { left: [0.05, 0.36, 0.17], right: [-0.04, 0.33, 0.18], crouch: 0.07, lean: -0.08, face: "wide", speed: 16 };
  let a: Act;
  if (intro < INTRO) {
    const seen = intro > DROP + 0.12;
    p.yaw = seen ? l.yaw : 1.35;
    a = { crouch: 0.6, lean: 0.06, left: [0.05, -0.02, 0.2], right: [-0.05, -0.03, 0.2], look: seen ? eyes.hero : V(4.4, 3.1, -0.4), face: seen ? "wide" : intro < 7 ? "closed" : "worry", speed: 6, tilt: seen ? 0 : 0.06 };
  } else if (w.result) {
    if (w.result !== "escape") a = l.hurt || w.hero.hurt ? { ...gasp, crouch: 0.24, lean: 0.3, face: "worry" } : { ...clasp, face: "worry", look: eyes.hero, nod: 0.1 };
    else return finale(f, p, false, eyes.hero);
  } else
    switch (w.mode) {
      case "rescue":
        a = { ...(age < 1.6 ? clasp : {}), crouch: 0.6 * (1 - ramp(0.7, 1.7, age)), lean: 0.04, look: eyes.hero, face: age < 1.3 ? "wide" : "tender", speed: 7 };
        break;
      case "inspect":
      case "scout":
      case "unlock":
        a = { ...clasp, look: Math.sin(f.clock * 1.3) > 0.55 ? V(l.x + 3, 1.3, -l.d + 4) : eyes.hero, face: "worry", lean: 0.05 };
        break;
      case "retreat":
        a = age < 1.2 ? { ...gasp, look: V(-6, 1.2, -8) } : { ...clasp, look: eyes.hero, face: "worry" };
        break;
      case "hide":
        a = { crouch: 0.24, lean: 0.22, left: [0.05, 0.31, 0.17], right: [-0.05, 0.12, 0.2], look: eyes.guard, face: "worry" };
        break;
      case "cross":
        a = w.stunned > 0 || w.hero.d > 21 ? { look: eyes.hero, face: "tender" } : { ...clasp, crouch: 0.1, look: w.suspicion > 0 ? eyes.guard : eyes.hero, face: w.suspicion > 0 ? "wide" : "worry" };
        break;
      case "duel":
        a = l.moving ? { left: [0.16, -0.05, 0.16], right: [-0.02, 0.22, 0.17], look: null, face: "worry", lean: 0.1 } : w.alerted ? { ...gasp, look: eyes.hero } : { ...clasp, look: eyes.hero, face: "worry", speed: 4 };
        break;
      case "regroup":
        a = age < 3 ? { ...clasp, look: eyes.hero, face: "worry" } : { ...clasp, look: eyes.hero, face: "tender", tilt: 0.09, nod: 0.04, speed: 4 };
        break;
      case "watch":
      case "dash":
        a = { ...clasp, look: eyes.hero, face: w.mode === "dash" ? "closed" : "worry", lean: 0.06 };
        break;
      case "brake":
        a = { ...clasp, look: V(0, 1.7, -27), face: "wide" };
        break;
      case "call":
        a = { look: eyes.hero, face: "tender" };
        break;
      case "exit":
        a = { look: l.d > 34.5 ? V(1.5, 6, -70) : eyes.hero, face: l.d > 34.5 ? "smile" : "tender" };
        break;
      default:
        a = { look: eyes.hero, face: "worry" };
    }
  p.act = a;
  return p;
}

export function sentry(f: Film, eyes: { hero: T.Vector3; lady: T.Vector3 }): Part {
  const { w } = f;
  const p = place(w.guard);
  p.y = 0;
  const t = w.duel,
    level: Act = { right: [-0.24, 0.02, 0.02], aim: [0.12, 0.1, 1], lean: 0.18, crouch: 0.12, split: 0.24, face: "fierce", look: eyes.hero, speed: 14, arms: 0 };
  let a: Act = { face: "half", look: null, arms: 0.3 };
  if (w.stunned > 0) {
    const e = 9 - w.stunned,
      down = ramp(0.06, 0.78, e) ** 1.7 * ramp(0, 1.6, w.stunned);
    a = { topple: -1.5 * down, lift: 0.13 * down, crouch: 0.05 + 0.12 * Math.sin(Math.min(1, e / 0.5) * PI), lean: e < 0.3 ? 0.45 : -0.05, left: [0.42, 0.1, 0.06], right: [-0.4, 0.05, 0.1], aim: [-0.75, 0.6, 0.1], face: e < 0.35 ? "wide" : "closed", speed: 20, arms: 0, nod: -0.2 * down };
  } else if (t >= 0) {
    if (t < 0.16) a = level;
    else if (t < beats.thrust) a = { ...level, right: [-0.26, 0.08, -0.24], twist: 0.55, lean: -0.02, speed: 18 };
    else if (t < beats.parry + 0.02) a = { ...level, right: [-0.06, 0.2, 0.42], aim: [0.02, 0.04, 1], twist: -0.42, lean: 0.38, split: 0.42, speed: 38 };
    else if (t < 0.98) a = { ...level, right: [-0.1, 0.26, 0.2], aim: [0.7, 0.75, 0.45], twist: -0.5, lean: -0.2, crouch: 0.02, face: "wide", speed: 32 };
    else if (t < beats.cut) a = { ...level, right: [-0.42, 0.24, 0.0], aim: [-0.95, 0.16, 0.12], twist: 0.8, lean: 0.05, speed: 15 };
    else if (t < 1.84) a = { ...level, right: [0.26, 0.2, 0.34], aim: [0.95, 0.06, 0.34], twist: -0.85, lean: 0.26, speed: 26 };
    else a = { ...level, right: [0.2, 0.1, 0.3], aim: [0.9, -0.2, 0.3], twist: -0.7, lean: 0.36, bend: 0.12, face: "wide", speed: 9 };
  } else if (w.alerted) a = w.startled > 0.38 ? { right: [-0.36, 0.2, 0.1], aim: [0.1, 0.95, 0.2], lean: -0.12, look: eyes.lady, face: "wide", speed: 14 } : level;
  else if (w.suspicion > 0) {
    // Stops. Listens. Then the hat turns.
    a = { look: w.suspicion > 0.38 ? eyes.lady : null, face: "half", tilt: w.suspicion < 0.38 ? 0.12 : 0, twist: ramp(0.4, 0.8, w.suspicion) * (Math.sin(w.guard.yaw) > 0 ? 0.5 : -0.5), speed: 9 };
  }
  p.act = a;
  return p;
}

function finale(f: Film, p: Part, him: boolean, other: T.Vector3): Part {
  const o = f.outro;
  // They close the last step, hold hands, and turn to the moon together.
  const near = ramp(9.6, 11.4, o),
    turn = ramp(13.0, 14.6, o);
  p.x = him ? T.MathUtils.lerp(-0.52, -0.3, near) : T.MathUtils.lerp(0.61, 0.3, near);
  p.z = T.MathUtils.lerp(him ? -41 : -40.8, -41, near);
  p.y = ground(-p.z);
  p.yaw = him ? T.MathUtils.lerp(PI / 2, PI - 0.12, turn) : T.MathUtils.lerp(-PI / 2, -PI + 0.12, turn);
  const palm = V(0.0, p.y + 0.8, -40.86 - turn * 0.1);
  const moon = V(0, 9, -60);
  const back = o > 18.5 && o < 22.2;
  const held: Act = o > 10.2 ? { hold: him ? "right" : "left", touch: palm } : {};
  if (him)
    p.act = {
      lean: 0.03,
      look: turn > 0.4 && !back ? moon : other,
      face: o < 3 ? "calm" : o > 8.4 && o < 11 ? "smile" : "tender",
      nod: 0.12 * ramp(8.3, 8.8, o) * ramp(9.5, 9, o),
      speed: 4,
      ...held,
    };
  else
    p.act = {
      left: o < 9.8 ? [0.035, 0.2, 0.15] : [0.2, -0.04, 0.12],
      right: [-0.035, 0.18, 0.16],
      lean: 0.03 + 0.2 * ramp(3.3, 3.9, o) * ramp(5, 4.4, o),
      nod: 0.26 * ramp(3.3, 3.9, o) * ramp(5, 4.4, o),
      tilt: turn > 0.4 ? -0.12 * ramp(16, 18, o) : 0.05,
      look: turn > 0.4 && !back ? moon : other,
      face: o < 1.2 ? "worry" : o < 3.6 ? "tender" : o < 5 ? "closed" : o < 14.5 ? "smile" : o < 17.5 ? "wide" : "smile",
      speed: 4,
      ...held,
    };
  return p;
}
