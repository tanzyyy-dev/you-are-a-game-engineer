// 動き × PRIMA 5. Walking, she finds, is a waste of a pair of legs.
import * as T from "three";
import type { Actor } from "../actor";
import { fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import { clip, poses } from "../moves";
import { flip, type Part } from "../puppet";
import type { Stage } from "../stage";
import { lerp, R, setDown, smoothstep, V } from "../acts/kit";
import { secs } from "./kit";

const me = { job: "moves", maker: "PRIMA" } as const;
const fists = { li: 0.15, lr: 0.5, lh: 0.3, ri: 0.15, rr: 0.5, rh: 0.3 };
/** On the very tip of one toe, the other foot at the knee, arms making a crown. */
const pointe: Part = { ...fists, x: 0.045, y: 0.05, bend: -0.1, nod: -0.06, ax: -0.03, ap: 1.25, bx: -0.02, by: 0.19, bz: 0.05, bp: 1.35, bk: 1.3, lo: 0.62, lu: 0.76, lf: 0.22, le: 0.7, ro: 0.62, ru: 0.76, rf: 0.22, re: 0.7 };
/** Between two of them: both legs as far apart as they will go. */
const jete: Part = { ...fists, y: 0.07, bend: -0.14, nod: -0.08, ax: 0, ay: 0.16, az: 0.34, ap: 0.9, bx: 0, by: 0.18, bz: -0.36, bp: 1.45, lo: 0.75, lu: 0.6, lf: 0.2, le: 0.6, ro: 0.75, ru: 0.6, rf: 0.2, re: 0.6 };
/** What the other one is doing up there. */
const swan = (k: { joy: number }) => (t: number): Part => ({
  ...fists, bend: -0.55, nod: -0.75, side: 0.04 * Math.sin(t * 2.2), pitch: 0,
  lo: 0.96, lu: 0.2 + 0.12 * Math.sin(t * 2.6) * k.joy, lf: 0.1, ro: 0.96, ru: 0.2 + 0.12 * Math.sin(t * 2.6 + 0.4) * k.joy, rf: 0.1,
  ax: -0.02, ap: 1.3, ay: 0.02, bx: -0.02, by: 0.14, bz: -0.16, bp: 1.5, bk: 0.5,
});
/** Overhead, face to the way they are going. */
export function lift(host: Actor, load: Actor) {
  const joy = { joy: 0 };
  load.halt();
  load.unfollow();
  load.mount = {
    host, bone: "hips", k: 1,
    at: new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(V(0, 1.66, -0.52).sub(host.p.rest.hips)),
  };
  load.layer("swan", swan(joy), 14);
  return joy;
}
/** A handful of paper, thrown from the cheap seats. */
export function confetti(s: Stage, at: T.Vector3, n = 60) {
  const colours = [0xe8564a, 0xf6c445, 0xf7efe0, 0x6db48c, 0xf08fae];
  const m = new T.InstancedMesh(new T.PlaneGeometry(0.045, 0.032), new T.MeshBasicMaterial({ side: T.DoubleSide }), n),
    q = new T.Quaternion(),
    e = new T.Euler(),
    M = new T.Matrix4(),
    one = V(1, 1, 1),
    c = new T.Color();
  m.frustumCulled = false;
  const bits = Array.from({ length: n }, (_, i) => {
    m.setColorAt(i, c.set(colours[i % colours.length]).multiplyScalar(R(0.5, 0.75)));
    return { p: V(at.x + R(-0.9, 0.9), at.y + R(0, 0.5), at.z + R(-0.9, 0.9)), w: R(1.5, 4), a: R(0, 6), f: R(0.35, 0.7) };
  });
  s.add(m);
  s.each.add((dt) => {
    bits.forEach((b, i) => {
      b.a += b.w * dt;
      if (b.p.y > 0.02) b.p.set(b.p.x + Math.sin(b.a) * 0.25 * dt, b.p.y - b.f * dt, b.p.z + Math.cos(b.a * 0.8) * 0.2 * dt);
      else e.set(-Math.PI / 2, 0, b.a);
      if (b.p.y > 0.02) e.set(b.a, b.a * 0.7, b.a * 0.4);
      m.setMatrixAt(i, M.compose(b.p, q.setFromEuler(e), one));
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return m;
}

export const movesPrima: Gag[] = [
  {
    ...me,
    size: 2,
    lead: true,
    audio: ["say_d_count", "say_d_yo", "cheer", "puni", "splat"],
    stock: (s) => [confetti(s, V(), 1)],
    beats: {
      // A stage wants an even floor, and room under the beams for two of them, one on top of the other.
      *"corridor.burst"(_s, play, { trap }) {
        for (const o of trap.spots) if (o.t < 90) o.h = 0.42 + (o.h - 1.12) * 0.2;
        yield* play();
      },
      *"corridor.cross"(s, _play, { trap }): Script {
        const { ninja, princess: hime } = s.cast;
        // It is suggested to him that he run along the wall.
        s.hud.ask("壁", "壁を走る", 1.1, true);
        yield 0.95;
        ninja.look();
        ninja.feel({ ...looks.soft, open: 0, smile: 0.3, blush: 0.3 }, 14);
        for (const t of [0.34, -0.34, 0]) {
          ninja.play({ ...poses.ready, turn: t, nod: 0.05 }, 0.09);
          yield 0.17;
        }
        s.hud.ask("舞", "つま先で渡る", 0.8);
        yield 0.75;
        s.hud.press();
        s.say("pardon", ninja);
        hime.look();
        ninja.turn(0, 14);
        ninja.feel("keen", 20);
        s.sound.play("silk", 0.8, ninja.pos);
        ninja.play("crouch", 0.05);
        yield 0.16;
        const joy = lift(ninja, hime);
        hime.feel("shock", 40);
        ninja.play({ ...poses.stand, ...fists, lo: 0.62, lu: 0.76, lf: 0.22, le: 0.7, ro: 0.62, ru: 0.76, rf: 0.22, re: 0.7, nod: -0.06, bend: -0.08 }, 0.08);
        yield 0.42;

        // Seven of them will do: left, right, left.
        const used = new Set<object>(),
          tips = [11.45, 12.05, 12.65, 13.25, 13.9, 14.6, 15.3, 15.85].map((z, i) => {
            const x = i % 2 ? 0.16 : -0.16,
              best = [...trap.spots].filter((o) => o.t < 90 && !used.has(o)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
            used.add(best);
            return V(0, 2.04, 0).applyQuaternion(best.q).add(V(best.x, best.h - 2.04, best.z));
          });
        const mid = 3,
          under = s.props.swaps.spear,
          tap = (at: T.Vector3) => (under ? s.sound.play(under === "spearcoil" ? "splat" : "puni", 0.35, at, { rate: 1.5, vary: 0.12 }) : s.sound.play("stick", 0.4, at, { rate: 2.1, vary: 0.04 }));
        ninja.up.set(0, 1, 0);
        const z0 = ninja.pos.z;
        s.eye.cut((q) => {
          const z = ninja.pos.z,
            k = smoothstep(z, z0, 15.8);
          // Far enough off for both of them: she is the taller half of this.
          q.at.set(lerp(0.75, -0.62, k), lerp(1.55, 1.25, k), z + 3.25);
          q.to.set(0, 1.55 + 0.12 * (ninja.pos.y - 0.5), z + 0.1);
          q.fov = 56;
          q.roll = lerp(0.05, -0.05, k);
        });
        s.say("d_count", ninja);
        let from = ninja.pos.clone();
        for (const [i, to] of tips.entries()) {
          const left = i % 2 === 0,
            time = i ? 0.42 : 0.55,
            a = from.clone();
          const land = left ? pointe : flip(pointe);
          ninja.play(clip([[0, poses.crouch], [0.1, left ? jete : flip(jete), "snap"], [time - 0.12, left ? jete : flip(jete)], [time, land], [time + 0.6, land]]), 0.05);
          s.sound.play("silk", 0.4, ninja.pos, { rate: 1.3, vary: 0.1 });
          yield* s.tween(
            time,
            (k) => {
              ninja.pos.lerpVectors(a, to, k);
              ninja.pos.y += (i ? 0.14 : 0.3) * 4 * k * (1 - k);
            },
            "line",
          );
          tap(to);
          from = to;
          if (i === 1) hime.feel({ ...looks.alert, open: 1.1, blush: 0.6 }, 9);
          if (i === mid) {
            // One turn, for its own sake.
            hime.feel({ ...looks.soft, open: 0, smile: 1, blush: 0.9 }, 6);
            joy.joy = 1;
            s.slow(0.42, 1.25);
            const y0 = ninja.yaw;
            s.sound.play("whoosh", 0.5, to, { rate: 0.8 });
            s.snap("つま先で渡る", me);
            yield* s.tween(0.62, (k) => (ninja.yaw = y0 + Math.PI * 2 * k), "soft");
            ninja.yaw = y0;
          } else yield 0.05;
        }
        // Off the last one, over the ditch, and down on one knee.
        s.eye.cut(fixed([0.85, 0.55, 22.4], ninja, 38, { look: 1.05, lag: 12, creep: [-0.05, 0.02, 0.1] }));
        const a = ninja.pos.clone(),
          b = V(-0.3, 0, 18.6);
        ninja.play(clip([[0, pointe], [0.1, jete, "snap"], [0.55, jete], [0.68, "land"]]), 0.05);
        s.sound.play("whoosh", 0.6, ninja.pos);
        s.slow(0.5, 0.5);
        yield* s.tween(0.68, (k) => {
          ninja.pos.lerpVectors(a, b, k);
          ninja.pos.y += 0.5 * 4 * k * (1 - k);
        }, "line");
        s.sound.play("thud", 0.4, ninja.pos, { rate: 1.6 });
        s.fx.dust(ninja.pos, 10, { spread: 1, size: 0.12 });
        const bow: Part = { ...poses.stand, ...fists, y: -0.17, z: -0.02, az: 0.14, bz: -0.17, bp: 1.1, ax: 0.03, bend: -0.12, nod: -0.1, lo: 0.8, lu: 0.62, lf: 0.15, ro: 0.8, ru: 0.62, rf: 0.15 };
        ninja.play(bow, 0.06);
        yield 0.35;
        // From somewhere above the ceiling.
        s.say("d_yo");
        s.hud.press("見事");
        yield 0.75;
        s.sound.play("cheer", 0.55);
        confetti(s, V(ninja.pos.x, 2.4, ninja.pos.z + 0.3));
        ninja.feel({ ...looks.joy, mouth: 0.3 }, 12);
        hime.feel({ ...looks.joy, mouth: 0.5 }, 12);
        yield 1.0;
        s.snap("よっ、忍屋", me);
        yield Math.max(0.5, secs("d_yo") - 1.6);
        // It comes to her that this is a corridor, and that there are people in it with spears.
        hime.feel({ ...looks.alert, open: 1.2, blush: 1 }, 40);
        joy.joy = 0;
        yield 0.5;
        ninja.feel("keen", 30);
        s.hud.sense(0.3);
        hime.layer("swan", null, 7);
        ninja.play("ready", 0.1);
        yield* setDown(s, ninja, hime, V(-0.98, 0, 19.0), 0.35);
        ninja.start([[-0.3, 19.9]], { gait: "sneak", speed: 1.2 });
        hime.start([[-0.98, 20.0]], { gait: "tiptoe", speed: 1.2 });
        yield () => !ninja.moving;
      },
    },
  },
];
