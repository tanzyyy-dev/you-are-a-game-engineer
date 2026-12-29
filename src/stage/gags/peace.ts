// What an ogre does once he has stopped being one. Three of the makers get him there, each by a
// road of their own; past that point he needs the same few things.
import * as T from "three";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { R, V, type Sword } from "../acts/kit";

/** He will not be needing that. The script means to have it knocked out of his hand later on, with
 *  some noise: a long way from here, then. */
export function disarm(blade: Sword) {
  blade.held = false;
  blade.bite = 0;
  blade.mesh.visible = false;
  blade.mesh.position.set(0, -60, 0);
}
/** The two of them, on the wrong side of a gate that somebody has just touched. */
export function stiffen(s: Stage, kick = 0.2) {
  const { ninja, princess: hime } = s.cast,
    sit: Part = { y: -0.37, z: -0.02, pitch: -0.12, bend: -0.06, ax: 0.07, bx: 0.08, az: 0.38, bz: 0.34, ap: -0.9, bp: -0.95, aw: 0.2, bw: 0.25, lo: 0.6, lu: -0.8, lf: 0.05, li: 0, lr: 0.2, ro: 0.6, ru: -0.8, rf: 0.05, ri: 0, rr: 0.2 };
  s.eye.kick(kick);
  for (const a of [ninja, hime]) {
    a.layer("sigh", null, 99);
    a.p.blinks = false;
  }
  ninja.play(sit, 0.02);
  hime.play({ ...sit, pitch: -0.2, lu: -0.55, ru: -0.55, lo: 0.75, ro: 0.75 }, 0.02);
  ninja.feel({ ...looks.shock, open: 1.3, iris: 0.46, mouth: 0.1, gx: -0.6 }, 60);
  hime.feel({ ...looks.shock, open: 1.35, iris: 0.44, mouth: 0.16 }, 60);
}
/** The gate at the cliff goes up, or comes down, and nobody has had to be hurt. */
export function* raise(s: Stage, from: number, to: number, time: number): Script {
  const gate = s.node.gate,
    glow = (s.fx.torch ??= { at: V(0, 1.9, -1.4), c: new T.Color(0xff8038), k: 0 });
  s.sound.play("gears", 0.7, V(0, 2.6, 0), { rate: 0.85 });
  yield* s.tween(time, (k) => {
    gate.position.y = from + (to - from) * k;
    glow.k = 1.2 * Math.max(0, gate.position.y);
    if (Math.random() < 0.3) s.fx.dust(V(R(-1.6, 1.6), 2.85, 0.2), 1, { up: -0.6, spread: 0.1, size: 0.04, grow: 0.16, alpha: 0.3 });
  });
  s.sound.play("thud", 0.6, V(0, to > from ? 2.8 : 0, 0), { rate: 0.8 });
}
/** The two of them, seen from the gate, with the whole of its light in their eyes unless somebody
 *  banks it. Gives back what puts it on again. */
export function regard(s: Stage) {
  const fire = s.fx.torch,
    k = fire?.k ?? 0;
  if (fire) fire.k = 0;
  s.subject = s.cast.ninja;
  s.cast.ninja.put([0.42, 7.9], Math.PI);
  s.cast.princess.put([-0.4, 7.95], Math.PI);
  s.eye.cut(fixed([0, 1.05, 5.5], [0, 0.88, 8], 37, { creep: [0, 0, 0.05], blur: 0.08 }));
  return () => void (fire && (fire.k = k));
}
/** Both hands kept on something that moves: two places in the world, asked for every frame. */
export function grip(s: Stage, a: Actor, at: (side: 1 | -1) => T.Vector3) {
  const o = { k: 1, free: () => void s.each.delete(keep) };
  const keep = () => {
    for (const [hand, side] of [["L", 1], ["R", -1]] as const) {
      a.p.grasp[hand].at.copy(at(side));
      a.p.grasp[hand].k = o.k;
    }
  };
  s.each.add(keep);
  return o;
}
