// Riding a toad the size of a house: where one sits, and how it gets along.
import * as T from "three";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { clamp, lerp, R, smoothstep, V } from "./kit";

/** In the saddle, and holding on to whoever is. */
export const astride: Part = { y: -0.2, ax: 0.2, bx: 0.2, az: 0.3, bz: 0.3, ap: -0.4, bp: -0.4, bend: 0.16, lo: 0.2, lu: -0.32, lf: 0.8, li: 1, lr: 1, ro: 0.2, ru: -0.32, rf: 0.8, ri: 1, rr: 1 };
export const clasp: Part = { y: -0.2, ax: 0.18, bx: 0.18, az: 0.28, bz: 0.28, ap: -0.4, bp: -0.4, bend: 0.1, lo: 0.1, lu: -0.05, lf: 0.95, li: 0.8, lr: 0.8, ro: 0.1, ru: -0.05, rf: 0.95, ri: 0.8, rr: 0.8 };

/** Seat someone on the toad's cushion. */
export function saddle(toad: Actor, who: Actor, x: number, z: number, y = 0) {
  who.halt();
  who.unfollow();
  who.loose = undefined;
  who.up.set(0, 1, 0);
  // However large the toad has been drawn, they stay the size they are.
  const k = 1 / toad.p.root.scale.x;
  who.mount = { host: toad, bone: "chest", at: new T.Matrix4().makeScale(k, k, k).setPosition(x * k, 1.515 + y * k, -0.65 + z * k), k: 1 };
}

/** The toad's road, and the bounds it covers it in. `way` turns distance along it into a place. */
export class Hop {
  /** How far along it is. */
  at = 0;
  /** Up in the air? 0 on the ground, 1 at the very top. */
  air = 0;
  private give = { x: 0, v: 0 };
  private was = V();
  readonly speed = V();
  landed?: (at: T.Vector3, effort: number) => void;
  constructor(
    private s: Stage,
    readonly toad: Actor,
    readonly riders: Actor[],
    /** Whoever has moved the road may say so. */
    public way: (u: number, at: T.Vector3) => number,
  ) {
    const jog = (): Part => ({ y: 0.05 * this.give.x, squash: 0.05 * this.give.x, bend: -0.12 * this.give.x, nod: 0.1 * this.give.x });
    for (const a of riders) a.layer("jog", jog, 60);
    s.each.add((dt) => {
      const g = this.give;
      g.v += (-g.x * 170 - g.v * 13) * dt;
      g.x = clamp(g.x + g.v * dt, -1.4, 1.4);
      if (dt > 0) this.speed.subVectors(toad.pos, this.was).divideScalar(dt);
      this.was.copy(toad.pos);
      if (this.speed.lengthSq() > 900) this.speed.set(0, 0, 0); // a cut, not a gust
      s.wind.copy(this.speed).multiplyScalar(-0.6);
      s.wind.y = clamp(s.wind.y * 0.3, -1, 2.4);
    });
    this.place(0);
  }
  place(u: number) {
    this.at = u;
    this.toad.yaw = this.way(u, this.toad.pos);
    this.was.copy(this.toad.pos);
  }
  *leap(to: number, high: number, time: number, rest = 0.2): Script {
    const { s, toad } = this,
      b = toad.p.beast!,
      from = this.at,
      effort = clamp(high / 4, 0.3, 1); // a stroll hardly tips the cushion
    for (const g of s.gags) high *= g.spring ?? 1;
    b.speed = 18;
    Object.assign(b.want, { sink: 0.35 + 0.55 * effort, fly: 0, spread: 0, pitch: 0.03, roll: 0 });
    this.give.v -= 5 * effort;
    yield rest;
    b.speed = 15;
    Object.assign(b.want, { sink: 0, fly: 0.55 + 0.45 * effort, pitch: -0.42 * effort });
    b.jolt(2.4 * effort);
    this.give.v -= 7 * effort;
    s.sound.play("whoosh", 0.35 * effort, toad.pos, { rate: 0.55, vary: 0.1 });
    yield* s.tween(
      time,
      (k) => {
        this.at = lerp(from, to, k);
        this.air = 4 * k * (1 - k);
        toad.yaw = this.way(this.at, toad.pos);
        toad.pos.y += high * this.air;
        b.want.pitch = lerp(-0.42, 0.32, k) * effort;
        b.want.spread = smoothstep(k, 0.4, 0.8);
        if (k > 0.88) b.want.fly = (0.55 + 0.45 * effort) * (1 - (k - 0.88) / 0.12);
      },
      "line",
    );
    this.air = 0;
    b.speed = 32;
    Object.assign(b.want, { fly: 0, sink: effort, spread: 0, pitch: 0.05 });
    b.jolt(-5 * effort);
    this.give.v -= 13 * effort;
    s.sound.play("heavy", 0.3 + 0.45 * effort, toad.pos, { rate: 0.62, vary: 0.08 });
    s.sound.play("land", 0.6, toad.pos, { rate: 0.8, vary: 0.1 });
    for (let i = 0; i < 12; i++) {
      const a = R(0, 6.28);
      s.fx.smoke.emit(V(toad.pos.x + Math.cos(a) * 2, toad.pos.y + 0.15, toad.pos.z + Math.sin(a) * 2), V(Math.cos(a) * R(1.5, 3.5), R(0.3, 1), Math.sin(a) * R(1.5, 3.5)), { life: R(0.8, 1.6), size: R(0.35, 0.6), grow: 1.4, alpha: 0.26, drag: 2.4, c: 0x9fb0c4 });
    }
    this.landed?.(toad.pos, effort);
  }
  /** One bound after another until told otherwise. */
  *along(step: number, high: number, time: number, rest = 0.2): Script {
    for (;;) yield* this.leap(this.at + step, high * R(0.92, 1.08), time, rest);
  }
}
