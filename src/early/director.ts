// Shot list. Each beat of the simulation maps to a framing with a purpose;
// camera positions use mansion coordinates (x, height, d).
import * as T from "three";
import type { Film } from "./acting";
import { DROP, INTRO, ROOF } from "./acting";
import { ground } from "./mansion";
const mix = T.MathUtils.lerp;
const ramp = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
type P = [number, number, number];
export type Shot = {
  id: string;
  eye: P;
  look: P;
  fov: number;
  focus?: P; // point held sharp, defaults to `look`
  blur?: number;
  follow?: number; // camera lag; higher is tighter
  roll?: number;
  sway?: number;
};
export function frame(f: Film, closeup: boolean): Shot {
  const { w, age, intro, outro: o } = f;
  const h = w.hero,
    l = w.lady,
    g = w.guard;
  const mid = (h.d + l.d) / 2,
    mx = (h.x + l.x) / 2;
  // --- Prologue: the whole journey laid out, then the one who waits.
  if (intro < ROOF) {
    const k = ramp(0, ROOF - 0.6, intro);
    return { id: "roof", eye: [mix(3.4, 1.5, k), mix(9.6, 6.15, k), mix(1.5, 9.0, k)], look: [mix(0.2, -0.35, k), mix(6.2, 6.95, k), mix(18, 15.5, k)], fov: mix(46, 38, k), focus: [0.1, 6.6, 12.6], blur: 0.35 * k, sway: 0.4 };
  }
  if (intro < INTRO) {
    const t = intro - ROOF;
    if (intro < DROP - 0.1) return { id: "waiting", eye: [mix(2.84, 2.62, t / 3), mix(1.62, 1.42, t / 3), mix(0.2, 0.4, t / 3)], look: [0.9, 0.78, 0.56], fov: 36, focus: [0.95, 0.85, 0.55], blur: 0.8 };
    return { id: "arrival", eye: [1.32, 1.2, 1.84], look: [-0.22, 0.92, -0.2], fov: 42, focus: [-0.62, 1, -0.38], blur: 0.6 };
  }
  // --- Ending ---------------------------------------------------------------
  if (w.result === "escape") {
    const y = ground(41);
    if (o < 3.3) return { id: "meet", eye: [mix(0.36, 0.1, o / 3.3), y + 1.02, mix(37.9, 38.25, o / 3.3)], look: [0.04, y + 1.24, 41], fov: 34, focus: [0, y + 1.2, 41], blur: 0.5, sway: 0.5 };
    if (o < 7.9) return { id: "thanks", eye: [mix(-0.98, -0.86, (o - 3.3) / 4.6), y + 1.42, 40.0], look: [0.6, y + 1.2, 40.86], fov: 31, focus: [0.58, y + 1.25, 40.8], blur: 1, sway: 0.5 };
    if (o < 10.5) return { id: "answer", eye: [mix(0.82, 0.72, (o - 7.9) / 2.6), y + 1.32, 39.85], look: [-0.46, y + 1.27, 41], fov: 31, focus: [-0.48, y + 1.3, 40.95], blur: 1, sway: 0.5 };
    if (o < 13.33) return { id: "hands", eye: [mix(0.42, 0.22, (o - 10.5) / 2.8), y + 1.06, 39.35], look: [0.0, y + 0.83, 41], fov: 21, focus: [0, y + 0.8, 40.85], blur: 1, sway: 0.4 };
    if (o < 18.6 || o > 22.4) {
      // Full theme: rise with it, and leave them small under the moon.
      const k = ramp(13.33, 33, o),
        e = ramp(13.33, 19, o);
      return { id: o < 20 ? "moon" : "farewell", eye: [mix(-0.5, 0, e), ground(38) + mix(0.62, 2.5, k), mix(38.7, 35.3, k)], look: [0, mix(y + 1.75, y + 2.9, k), 45], fov: mix(38, 46, k), focus: [0, y + 1, 41], blur: 0.12, follow: 3, sway: 0.6 };
    }
    return { id: "faces", eye: [mix(-0.42, 0.42, (o - 18.6) / 3.8), y + 1.22, 43.5], look: [0, y + 1.16, 41], fov: 34, focus: [0, y + 1.2, 41.1], blur: 0.7, sway: 0.4 };
  }
  if (w.result) return { id: "loss", eye: [mx + (mx > 1.5 ? -2.5 : 2.5), 1.75 + o * 0.08, mid - 1.7 - o * 0.08], look: [mx, 0.75, mid], fov: 44, focus: [mx, 0.8, mid], blur: 0.4 };
  // --- The escape ------------------------------------------------------------
  switch (w.mode) {
    case "rescue":
      if (age < 1.25) return { id: "arrival", eye: [1.32, 1.24, 1.84], look: [-0.25, 1.02, -0.2], fov: 40, focus: [-0.6, 1.25, -0.35], blur: 0.7 };
      return { id: "freed", eye: [mix(0.05, -0.15, (age - 1.2) / 2), 1.36, -1.75], look: [0.3, 1.0, 0.5], fov: 42, focus: [0.86, 1.15, 0.58], blur: 0.8 };
    case "inspect":
      return { id: "grille", eye: [0.62, 1.42, 11.0], look: [-0.02, 1.2, 8.4], fov: 40, focus: [0, 1.3, 8.45], blur: 0.55 };
    case "scout":
      if (h.x > -2.7) return { id: "leave", eye: [1.55, 1.5, 2.4], look: [mix(-0.6, -1.6, ramp(0, -2, h.x)), 1.0, 5.9], fov: 42, focus: [h.x, 1.1, h.d], blur: 0.45 };
      return { id: "archive", eye: [-8.0, 1.35, 4.35], look: [h.x + 0.1, 1.0, h.d + 0.5], fov: 48, focus: [h.x, 1.1, h.d], blur: 0.35, follow: 9 };
    case "retreat":
      if (age < 1.15) return { id: "spears", eye: [-4.75, 0.55, 4.75], look: [-6.1, 1.18, 8.1], fov: 50, focus: [-6, 1.1, 7.6], blur: 0.25, sway: 1.4 };
      return { id: "return", eye: [1.3, 1.62, 2.1], look: [-0.7, 1.02, 5.8], fov: 42, focus: [h.x, 1.1, h.d], blur: 0.5, follow: 4 };
    case "search":
      if (h.x < 1.6) return { id: "turn", eye: [2.35, 1.5, 3.6], look: [0.0, 0.95, 5.7], fov: 44, focus: [h.x, 1.1, h.d], blur: 0.35 };
      return { id: "study", eye: [8.3, 1.85, 4.1], look: [Math.min(h.x, 5.6) - 0.3, 1.0, 6.8], fov: 47, focus: [h.x, 1.1, h.d], blur: 0.35, follow: 6 };
    case "unlock":
      if (w.wall < 0.3) return { id: "touch", eye: [7.7, 1.5, 7.2], look: [5.75, 1.2, 8.8], fov: 38, focus: [5.8, 1.3, 8.6], blur: 0.55 };
      return { id: "opening", eye: [4.35, 1.5, 5.1], look: [6.0, 1.15, 9.2], fov: 45, focus: [h.x, 1.1, h.d], blur: 0.35 };
    case "hide": {
      if (age > 1.7 && age < 3.7) return { id: "peek", eye: [0.75, 0.62, 19.6], look: [0.1, 0.92, 14], fov: 31, focus: [0, 0.95, 14.2], blur: 0.9 };
      return { id: age < 2 ? "stalk" : "stalk2", eye: [1.5 - age * 0.07, 1.42, 10.35], look: [0.05, 1.12, 17], fov: 43, focus: age < 0.9 ? [0, 1, 14] : [g.x, 1.2, 18], blur: 0.5 };
    }
    case "cross":
      if (w.stunned <= 0 && h.d < 21) {
        if (w.suspicion > 0.12) {
          // Rack from the pair to the man who has just heard them.
          const s = Math.sign(g.x) || 1;
          return { id: "heard", eye: [g.x + s * 1.75, 1.42, 18.95], look: [g.x - s * 0.55, 1.36, 17.75], fov: mix(38, 33, ramp(0.2, 0.9, w.suspicion)), focus: w.suspicion < 0.3 ? [0, 1, 16.5] : [g.x, 1.4, 18], blur: 0.95 };
        }
        return { id: "gravel", eye: [-3.1, 0.95, mid + 0.1], look: [0.5, 0.98, mid + 0.9], fov: 42, focus: [0, 1, mid], blur: 0.4, follow: 6 };
      }
      return { id: "furnace", eye: [0.95, 1.25, Math.max(17.6, mid - 3.7)], look: [-0.05, 1.55, mid + 2.6], fov: 47, focus: [mx, 1, mid], blur: 0.25, follow: 5 };
    case "duel": {
      const dx = g.x - h.x,
        dd = g.d - h.d,
        n = Math.hypot(dx, dd) || 1;
      const ux = dx / n,
        ud = dd / n;
      const cx = (g.x + h.x) / 2,
        cd = (g.d + h.d) / 2;
      const t = w.duel;
      if (w.alerted && t < 0) {
        if (w.startled > 0.3) {
          const s = Math.sign(g.x) || 1;
          return { id: "seen", eye: [g.x - s * 1.6, 1.35, 17.2], look: [g.x, 1.5, 18], fov: mix(36, 28, ramp(0.7, 0.35, w.startled)), focus: [g.x, 1.5, 18], blur: 0.6, roll: 0.05 };
        }
        return { id: "between", eye: [0.7, 0.85, 14.35], look: [0.9, 1.0, 17.6], fov: 50, focus: [cx, 1.1, cd], blur: 0.2, follow: 8, sway: 1.3 };
      }
      if (w.alerted && t < 1.02) return { id: "between", eye: [cx - 0.75 + t * 0.35, 0.8, cd - 2.75], look: [cx, 1.05, cd], fov: 41, focus: [cx, 1.1, cd], blur: 0.35, follow: 8, sway: 1.3 };
      if (w.alerted && t < 1.86) return { id: "sweep", eye: [h.x - ux * 1.0 + ud * 1.75, 0.95, h.d - ud * 1.0 - ux * 1.75], look: [mix(h.x, g.x, 0.7), 1.05, mix(h.d, g.d, 0.7)], fov: 50, focus: [g.x, 1.2, g.d], blur: 0.3, sway: 1.5 };
      if (w.stunned < 8.0 && !w.alerted) return { id: "after", eye: [g.x + 0.9, 0.42, g.d + 2.2], look: [h.x + 0.25, 1.0, h.d], fov: 42, focus: [h.x, 1.1, h.d], blur: 0.6 };
      return { id: "strike", eye: [cx + ud * 0.3 + 0.15, 0.62, cd - 2.5], look: [cx, 1.05, cd], fov: 41, focus: [cx, 1.1, cd], blur: 0.35, roll: -0.06, sway: 1.2 };
    }
    case "regroup":
      if (age < 2.95) return { id: "unhurt", eye: [mix(0.75, 0.45, age / 3), 1.36, 18.75], look: [0.16, 1.12, 21.1], fov: 38, focus: [0.4, 1.2, 21], blur: 0.55, follow: 5 };
      return { id: "trust", eye: [mix(-0.92, -0.84, (age - 3) / 3), 1.42, 20.25], look: [0.58, 1.2, 21.02], fov: 32, focus: [0.6, 1.25, 21], blur: 1 };
    case "watch":
      return { id: "pendulum", eye: [0.55, 1.05, 30.4], look: [-0.05, 1.32, 26], fov: 41, focus: [h.x, 1.05, 25.5], blur: 0.5 };
    case "dash":
      return closeup
        ? { id: "dash", eye: [1.75, 0.55, 28.7], look: [-0.15, 0.9, h.d + 0.25], fov: 49, focus: [h.x, 0.9, h.d], blur: 0.3, follow: 14, roll: 0.07, sway: 0.4 }
        : { id: "dash-wide", eye: [1.9, 1.5, 23.7], look: [-0.1, 1.5, 27.4], fov: 56, focus: [0, 1.4, 27], blur: 0.15, sway: 0.4 };
    case "brake":
      return { id: "lever", eye: [0.02, 1.48, 28.55], look: [1.4, 1.12, 30.5], fov: 44, focus: [h.x, 1.2, h.d], blur: 0.4, follow: 7 };
    case "call":
      if (age < 1.0) return { id: "beckon", eye: [-1.7, 1.45, 23.0], look: [0.95, 1.2, 29.6], fov: 34, focus: [1.4, 1.2, 30], blur: 0.55 };
      return { id: "threshold", eye: [-0.72, 1.28, 32.2], look: [0.1, 1.12, 28.2], fov: 40, focus: [l.x, 1.2, l.d], blur: 0.6 };
    case "exit":
      if (h.d < 33.2) return { id: "gate", eye: [0.0, 1.12, 27.0], look: [0.0, 1.68, 36], fov: 40, focus: [0, 1.2, 31.5], blur: 0.2 };
      if (h.d < 37.2) return { id: "free", eye: [1.15, ground(mid + 3.4) + 1.05, mid + 3.5], look: [-0.1, ground(mid) + 1.35, mid - 0.6], fov: 46, focus: [mx, 1.3, mid], blur: 0.35, follow: 7 };
      return { id: "crossing", eye: [-1.15, ground(mid - 3.4) + mix(1.15, 1.7, ramp(37, 41, h.d)), mid - 3.9], look: [0.05, ground(mid) + 1.72, mid + 2], fov: 42, focus: [mx, 1.4, mid], blur: 0.2, follow: 5 };
    default:
      // Leaving the cell; then, after the painted door, the dark side of the house.
      if (w.node === "cell" || w.target === "gate" || w.node === "gate") {
        if (h.d < 4.4) return { id: "walk", eye: [0.55, 1.28, h.d + 3.1], look: [-0.05, 1.05, h.d - 0.7], fov: 42, focus: [h.x, 1.15, h.d], blur: 0.5, follow: 9 };
        return { id: "fork", eye: [-1.9, 1.95, 2.55], look: [0.35, 1.15, 7.6], fov: 50, focus: [mx, 1.1, mid], blur: 0.25, follow: 5 };
      }
      if (h.x > 4.4 && h.d < 11.6) return { id: "emerge", eye: [4.15, 1.25, 13.6], look: [6.05, 1.12, 9.4], fov: 45, focus: [h.x, 1.1, h.d], blur: 0.45, follow: 5 };
      return { id: "veranda", eye: [-1.95, 1.5, 9.85], look: [Math.min(h.x, 3) + 0.4, 1.05, 12.2], fov: 46, focus: [h.x, 1.1, h.d], blur: 0.35, follow: 5 };
  }
}

/** Light, colour and air for each part of the house. */
export type Mood = {
  key: number;
  power: number;
  from: P;
  rim: number;
  rimPower: number;
  sky: number;
  earth: number;
  fill: number;
  fog: number;
  near: number;
  far: number;
  exposure: number;
  shadow: number;
  gain: number;
  saturation: number;
  dust: number;
  room: number; // reverb amount
};
const base: Mood = {
  key: 0xffd9b4, power: 2.2, from: [-1.7, 3.4, 2.1], rim: 0x7f9cff, rimPower: 0.9, sky: 0x57507c, earth: 0x4a3328, fill: 0.9,
  fog: 0x170f1c, near: 7, far: 34, exposure: 1.12, shadow: 0x04030a, gain: 0xfff6ee, saturation: 0.94, dust: 0xffc48c, room: 0.34,
};
const m = (o: Partial<Mood>): Mood => ({ ...base, ...o });
export const moods = {
  roof: m({ key: 0xa9c2ff, power: 2.6, from: [-0.9, 1.7, -3], sky: 0x3d4f92, earth: 0x1c2038, fill: 0.95, rim: 0xffb27a, rimPower: 0.35, fog: 0x1b2450, near: 14, far: 88, exposure: 1.1, shadow: 0x03051a, gain: 0xf2f4ff, saturation: 1, dust: 0x90a8ff, room: 0.05 }),
  cell: m({ key: 0xa3c1ff, power: 2.6, from: [2.4, 2.5, 0.5], rim: 0xff9a52, rimPower: 0.55, sky: 0x33426f, earth: 0x2a1a1c, fill: 0.62, fog: 0x0a0e20, near: 5, far: 26, exposure: 1.24, shadow: 0x040718, gain: 0xf0f4ff, dust: 0xa8c4ff, room: 0.5 }),
  hall: m({}),
  store: m({ key: 0xffc79a, power: 2, from: [1.9, 3, 1.6], sky: 0x3e4f66, earth: 0x3a2618, fill: 0.62, fog: 0x0d0f16, near: 5, far: 24, exposure: 1.2, saturation: 0.9 }),
  study: m({ key: 0xffdfb4, power: 2.4, from: [1.8, 3, 1.5], sky: 0x6d5a72, earth: 0x5c4630, fill: 0.8, fog: 0x1d120f, gain: 0xfff5e8 }),
  court: m({ key: 0xb0c8ff, power: 3.6, from: [-1.1, 2.7, -2.5], sky: 0x3a4d8e, earth: 0x2b2f4e, fill: 0.95, rim: 0xffa766, rimPower: 0.5, fog: 0x141c42, near: 10, far: 58, exposure: 1.16, shadow: 0x030616, gain: 0xeef3ff, saturation: 1, dust: 0xa8bcff, room: 0.1 }),
  blade: m({ key: 0xffbc90, power: 2.1, from: [-1.5, 2.3, 1.9], sky: 0x4a4468, earth: 0x543024, fill: 0.9, rim: 0x86a6ff, rimPower: 1.3, fog: 0x1b0a10, near: 6, far: 34, exposure: 1.14, shadow: 0x0a0306, gain: 0xfff2e8, saturation: 0.96, dust: 0xff9050, room: 0.42 }),
  gate: m({ key: 0xffe0b0, power: 3.4, from: [0.4, 1.8, -3], sky: 0x53568e, earth: 0x5c3228, fill: 0.8, fog: 0x1c1b3a, near: 9, far: 60, exposure: 1.16, room: 0.25 }),
  bridge: m({ key: 0xc4d4ff, power: 3.2, from: [-1.5, 2.3, -2.4], sky: 0x4d5aa0, earth: 0x5a3440, fill: 1.05, rim: 0xffb27a, rimPower: 0.8, fog: 0x1a2146, near: 16, far: 92, exposure: 1.18, shadow: 0x060518, gain: 0xfaf4ff, saturation: 1.02, dust: 0xffb0a0, room: 0.06 }),
  finale: m({ key: 0xffe4c0, power: 3.5, from: [-1.3, 2.0, -2.5], sky: 0x5f66ae, earth: 0x8a4a3c, fill: 1.2, rim: 0xff9c58, rimPower: 1.5, fog: 0x232a58, near: 18, far: 96, exposure: 1.24, shadow: 0x0a0618, gain: 0xfff3e6, saturation: 1.05, dust: 0xffc890, room: 0.06 }),
};
export function moodAt(f: Film, x: number, d: number): keyof typeof moods {
  if (f.intro < ROOF) return "roof";
  if (f.w.result === "escape" && f.outro > 3.3) return "finale";
  if (d < 3) return "cell";
  if (d < 9 || (d < 14.6 && Math.abs(x) > 3)) return x < -3 ? "store" : x > 3 ? "study" : "hall";
  if (d < 15) return "hall";
  if (d < 21) return "court";
  if (d < 33.2) return f.w.door > 0.5 ? "gate" : "blade";
  return "bridge";
}
