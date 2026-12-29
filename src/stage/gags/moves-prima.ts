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
import { fists as ogre, raised } from "../acts/hall";
import { carry, lerp, setDown, smoothstep, stroke, V } from "../acts/kit";
import { borrow, secs, shower } from "./kit";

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
export const confetti = (s: Stage, at: T.Vector3, n = 60) => shower(s, at, n, { size: [0.045, 0.032], colours: [0xe8564a, 0xf6c445, 0xf7efe0, 0x6db48c, 0xf08fae] });

/** Feet planted, one palm at the enemy, the other behind the ear, and the whole head thrown into it. */
const mie: Part = { y: -0.13, z: 0.02, pitch: 0.02, bend: -0.02, nod: -0.04, twist: 0.12, ax: 0.13, bx: 0.13, az: 0.16, bz: -0.16, aw: 0.5, bw: 0.5, lo: 0.7, lu: 0.12, lf: 0.55, li: 0, lr: 0, lh: 0, lb: 0.9, ro: 0.72, ru: 0.6, rf: -0.25, rb: 0.8, ri: 0, rr: 0, rh: 0, re: 0.7 };
/** The wooden clappers, the head rolled round once, and hold it. */
function* strike(s: Stage, call: string, face = 0): Script {
  const { ninja } = s.cast;
  const { pos } = ninja,
    back = borrow(s, fixed([pos.x + 0.72, pos.y + 0.62, pos.z + 2.35], [pos.x, pos.y + 0.82, pos.z], 42, { creep: [-0.05, 0, -0.12] }));
  ninja.halt();
  ninja.turn(face, 30);
  ninja.play(mie, 0.06);
  ninja.feel({ ...looks.keen, open: 1.05, slant: 0.5, iris: 0.8 }, 40);
  s.fx.dust(ninja.pos, 10, { spread: 1.1, alpha: 0.28 });
  for (const [i, gap] of [0.07, 0.07, 0.06, 0.05].entries()) {
    s.sound.play("clap", 0.35 + 0.05 * i, ninja.pos, { rate: 1.5, vary: 0.02 });
    yield gap;
  }
  ninja.layer("roll", (t) => {
    const a = Math.min(1, t / 0.42) * Math.PI * 2;
    return { tilt: 0.42 * Math.sin(a), nod: -0.04 + 0.28 * (1 - Math.cos(a)) * 0.5, turn: 0.2 * Math.sin(a) };
  }, 40);
  yield 0.42;
  ninja.layer("roll", { nod: 0.12, turn: 0.1, tilt: 0.1 }, 40);
  s.sound.play("clap", 0.8, ninja.pos, { rate: 1.05, vary: 0 });
  ninja.feel({ ...looks.keen, open: 1.3, slant: 0.7, iris: 0.62, brow: -0.6 }, 60);
  s.eye.kick(0.18);
  s.say(call);
  confetti(s, V(ninja.pos.x, ninja.pos.y + 1.7, ninja.pos.z + 0.2), 44);
  yield 0.72;
  back();
  ninja.layer("roll", null, 20);
}

/** Under his arm again, as if she had never been anywhere else. */
function* regain(host: Actor, load: Actor): Script {
  const seat = load.mount;
  carry(host, load);
  if (seat) load.mount = seat;
  yield 0.02;
}

export const movesPrima: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_d_yo1", "say_d_matte", "say_d_ichi"],
    stock: (s) => [confetti(s, V(), 1)],
    beats: {
      // Nobody is supposed to know that he is up here. Somebody has bought a ticket.
      *"roof.title"(s, play) {
        yield* strike(s, "d_yo1", -0.12);
        yield 0.35;
        yield* play();
      },
      *"roof.dash"(s, play) {
        yield* play();
        const { ninja } = s.cast;
        s.run(
          (function* (): Script {
            const on = () => ninja.start([[0, 0.115, 27.6]], { gait: "dash", speed: 5.4, acc: 30, stop: false }),
              hop = function* (z: number, call: string, face: number): Script {
                s.sound.play("silk", 0.6, ninja.pos, { rate: 1.2 });
                yield* ninja.leap([0, 0.115, z], 0.75, 0.5, clip([[0, jete], [0.44, jete], [0.5, "land"]]));
                s.sound.play("tile", 0.6, ninja.pos, { rate: 1.2 });
                s.sound.play("thud", 0.3, ninja.pos, { rate: 1.6 });
                yield* strike(s, call, face);
              };
            yield () => ninja.pos.z > 6.6;
            yield* hop(9.6, "d_matte", 0);
            on();
            yield () => ninja.pos.z > 13.4;
            yield* hop(16.6, "d_ichi", 0.15);
            s.snap("日本一！", me);
            yield 0.2;
            on();
          })(),
        );
      },
    },
  },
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
  {
    ...me,
    size: 3,
    audio: ["say_d_hai", "say_d_matte", "cheer", "pon"],
    stock: (s) => [confetti(s, V(), 1)],
    beats: {
      // A rope, a ring under the roof, a partner on the far side. She has always known what this was.
      *"shaft.swing"(s, play, { trip }) {
        const { ninja, princess: hime, guard } = s.cast,
          seat = hime.mount,
          top = V(3.6, 3.2, 9.42);
        // He goes round with the wheel, or rather he does not: he has the knack of it.
        guard.shown = true;
        guard.up.set(0, 1, 0);
        guard.put(top.toArray(), -2.2);
        guard.pos.copy(top);
        guard.halt();
        const ready: Part = { ...fists, y: -0.05, bend: -0.08, nod: -0.16, lo: 0.42, lu: 0.86, lf: 0.35, ro: 0.42, ru: 0.86, rf: 0.35, li: 0, lr: 0, ri: 0, rr: 0, ax: 0.09, bx: 0.09 };
        guard.play(ready, 0.01);
        guard.layer("roll", (t) => ({ ay: 0.07 * Math.max(0, Math.sin(t * 11)), by: 0.07 * Math.max(0, -Math.sin(t * 11)), side: 0.04 * Math.sin(t * 5.5) }), 60);
        guard.feel({ ...looks.keen, smile: 0.7, open: 1.05 }, 60);
        guard.look(hime);
        // After her, wherever she goes; and in between, him.
        let shot: "up" | "him" | "down" = "up";
        const mid = V(),
          wide = borrow(s, (q) => {
            if (shot === "him") {
              q.at.set(0.75, 3.75, 12.0);
              q.to.set(3.42, 4.5, 9.42);
              q.fov = 46;
              return;
            }
            const h = hime.root.position;
            if (shot === "up") {
              q.at.set(ninja.pos.x - 1.5, ninja.pos.y + 0.5, ninja.pos.z + 3.2);
              q.to.copy(ninja.pos).add(V(0, 0.8, 0)).lerp(h, 0.62);
              q.fov = 56;
            } else {
              q.at.set(-2.1, lerp(ninja.pos.y, h.y, 0.4) + 0.4, 11.6);
              q.to.copy(mid.lerpVectors(ninja.pos, h, 0.5)).add(V(0, 0.6, 0));
              q.fov = 62;
            }
          });
        s.hud.film(true);
        s.lens.rush = 0;
        s.subject = hime;
        s.sound.level(0.25, 0.1);
        for (let i = 0; i < 9; i++) s.run(s.after(0.06 * i, () => s.sound.play("drum", 0.12 + 0.03 * i, undefined, { rate: 1.9, vary: 0.02 })));
        /** Head over heels from here to there. */
        const fly = function* (to: () => T.Vector3, time: number, high: number, turns: number): Script {
          const from = hime.root.position.clone(),
            q0 = hime.root.quaternion.clone(),
            loose = { at: from.clone(), q: q0.clone() },
            spin = new T.Quaternion(),
            x = V(1, 0, 0);
          hime.mount = undefined;
          hime.loose = loose;
          s.sound.play("whoosh", 0.9, from, { rate: 1.2 });
          yield* s.tween(time, (k) => {
            loose.at.lerpVectors(from, to(), k);
            loose.at.y += high * 4 * k * (1 - k);
            loose.q.setFromAxisAngle(V(0, 1, 0), hime === s.cast.princess ? 2.4 * k : 0).multiply(spin.setFromAxisAngle(x, -turns * 2 * Math.PI * k));
          }, "line");
          hime.loose = undefined;
        };
        trip.rate = 0.25;
        hime.layer("carried", null, 30);
        const tuck: Part = { ...fists, bend: 0.5, nod: 0.3, ay: 0.24, by: 0.24, az: 0.12, bz: 0.12, lo: 0.2, lu: -0.1, lf: 0.8, ro: 0.2, ru: -0.1, rf: 0.8 };
        hime.layer("flight", tuck, 20);
        hime.feel({ ...looks.fear, mouth: 1 }, 40);
        ninja.layer("arms", null, 30);
        ninja.layer("throw", { ro: 0.2, ru: 0.95, rf: 0.2, ri: 0, rr: 0 }, 20);
        const back = s.run(
          (function* (): Script {
            yield 0.35;
            trip.rate = -0.85; // and away he goes, as one does
            yield () => trip.k < 0.13;
            trip.rate = 0;
          })(),
        );
        s.run(s.after(0.55, () => (shot = "him")));
        yield* fly(() => guard.p.where("head", V()).add(V(0, 0.62, 0)), 0.85, 1.35, 2);

        // Got you.
        s.sound.play("clap", 0.9, guard.pos, { rate: 0.9 });
        const joy = lift(guard, hime);
        joy.joy = 1;
        hime.layer("flight", null, 40);
        hime.feel({ ...looks.shock, mouth: 0.3 }, 30);
        guard.play({ ...ready, lo: 0.3, lu: 0.98, lf: 0.12, ro: 0.3, ru: 0.98, rf: 0.12 }, 0.04);
        guard.feel({ ...looks.joy, mouth: 0.8 }, 30);
        s.say("d_hai", guard);
        confetti(s, V(3.0, 5.6, 9.2), 50);
        s.sound.play("cheer", 0.5, undefined, { vary: 0 });
        yield 0.45;
        s.snap("はいっ！", me);
        yield 0.4;
        hime.feel({ ...looks.joy, mouth: 0.8, blush: 0.6 }, 9);
        yield () => back.done;
        yield 0.15;
        trip.rate = 1.0;
        guard.play({ ...ready, bend: 0.12, lo: 0.4, lu: 0.4, lf: 0.8, ro: 0.4, ru: 0.4, rf: 0.8 }, 0.05);
        hime.layer("swan", null, 40);
        hime.layer("flight", tuck, 30);
        // On his way back up, and there she is.
        s.run(s.after(0.12, () => (shot = "down")));
        yield* fly(() => ninja.p.where("chest", V(), -0.3, 0, 0.2), 0.8, 0.9, -1);
        hime.mount = seat;
        hime.layer("flight", null, 30);
        ninja.layer("throw", null, 30);
        yield* regain(ninja, hime);
        s.sound.play("clap", 0.9, ninja.pos, { rate: 1.05 });
        guard.feel({ ...looks.soft, happy: 0.8, smile: 1 }, 9);
        guard.play({ ...ready, lo: 0.95, lu: 0.4, lf: 0.1, ro: 0.1, ru: 0.1, rf: 0.6, bend: 0.3, nod: 0.2 }, 0.1);
        yield 0.12;
        wide();
        s.hud.film(false);
        s.sound.level(1, 0.2);
        guard.layer("roll", null, 99);
        s.run(s.after(1.2, () => (guard.shown = false)));
        yield* play();
      },
      // One, two, three. It turns out that all of them have had lessons.
      *"hall.chase"(s, play, { blade }) {
        yield* play();
        const { ninja, princess: hime, oni } = s.cast,
          all = [ninja, hime, oni] as const,
          home = [0.92, -0.92, 0];
        s.fx.smoke.clear();
        for (const a of [ninja, hime]) (s.unlink(a), a.unfollow());
        all.forEach((a, i) => {
          a.halt();
          a.look();
          a.shown = true;
          a.put([home[i], a === oni ? 15.7 : 16.95], 0);
          for (const l of ["duck", "back"]) a.layer(l, null, 99);
        });
        blade.both = 0;
        blade.lie.set(-0.3, 0.9, -0.2).normalize();
        s.hud.film(true);
        s.hud.boss(null);
        s.sound.level(0.12, 0.05);
        s.subject = oni;
        for (const a of [ninja, hime]) a.feel({ ...looks.keen, smile: 0.3 }, 60);
        oni.feel({ ...looks.keen }, 60);
        s.eye.cut(fixed([0, 0.78, 21.5], [0, 1.22, 16.2], 43, { creep: [0, 0.02, -0.14] }));
        const beat = 0.4,
          drum = (n: number) => {
            s.sound.play(n % 4 === 3 ? "clap" : "pon", 0.55, undefined, { rate: n % 4 === 3 ? 1.3 : [0.8, 1, 0.9][n % 4], vary: 0 });
            s.sound.play("drum", 0.4, undefined, { rate: 1.2, vary: 0 });
          },
          open: Part = { ...fists, y: -0.05, side: 0.1, lo: 0.95, lu: 0.55, lf: 0.15, ro: 0.55, ru: 0.02, rf: 0.55, az: 0.03, ax: 0.16, bx: 0.02, by: 0.1, bz: 0.1, bp: 0.7, nod: -0.05, tilt: 0.16 },
          low: Part = { ...fists, y: -0.26, bend: 0.22, nod: 0, az: 0.14, bz: -0.1, ax: 0.1, bx: 0.08, ap: 0.4, bp: 0.6, lo: 0.85, lu: -0.25, lf: 0.2, ro: 0.85, ru: -0.25, rf: 0.2 },
          high: Part = { ...fists, y: 0.02, bend: -0.1, nod: -0.16, lo: 0.5, lu: 0.9, lf: 0.15, ro: 0.5, ru: 0.9, rf: 0.15, ax: 0.1, bx: 0.1 };
        const step = function* (part: Part, dx: number, turn = 0): Script {
          const x0 = all.map((a) => a.pos.x),
            y0 = all.map((a) => a.yaw);
          for (const a of all) a.play(part, 0.07);
          yield* s.tween(beat * 0.72, (k) => all.forEach((a, i) => {
            a.pos.x = x0[i] + dx * k;
            a.yaw = y0[i] + turn * k;
          }), "out");
          s.sound.play("thud", 0.3, ninja.pos, { rate: 1.5 });
          yield beat * 0.28;
        };
        drum(0);
        blade.lie.set(-0.75, 0.6, 0.1).normalize();
        yield* step(open, 0.32);
        drum(1);
        blade.lie.set(0.2, 0.95, 0.1).normalize();
        yield* step(flip(open), -0.64);
        drum(2);
        yield* step(open, 0.32);
        // Over their heads it goes; they happen to be down there anyway.
        drum(3);
        s.sound.play("sweep", 0.9, oni.pos);
        s.run(stroke(s, oni, blade, [[0.1, { ...raised, ro: 0.8, ru: 0.35, rf: 0.2, lo: 0.8, lu: 0.35, lf: 0.2 }, [-0.95, 0.12, 0.2]], [0.36, { ...raised, ro: 0.7, ru: 0.3, rf: 0.5, lo: 0.8, lu: 0.35, lf: 0.2 }, [0.95, 0.14, 0.3], "line"]], 0.04));
        for (const a of [ninja, hime]) a.play(low, 0.05);
        yield beat;
        for (const a of [ninja, hime]) s.run(s.tween(beat * 1.6, (k) => (a.yaw = 2 * Math.PI * k * (a === ninja ? 1 : -1)), "out"));
        drum(0);
        yield beat;
        drum(1);
        yield* step(high, 0);
        drum(2);
        yield* step(high, 0, 2 * Math.PI);
        // And.
        for (const a of all) a.yaw = 0;
        ninja.play(flip(mie), 0.05);
        hime.play(mie, 0.05);
        blade.lie.set(-0.85, 0.42, -0.35).normalize();
        oni.play({ ...mie, ...ogre, ro: 0.62, ru: 0.12, rf: 0.2, ri: 1, rr: 1, rh: 0.8, lo: 0.62, lu: 0.16, lf: 0.62 }, 0.05);
        for (const a of all) {
          a.p.blinks = false;
          a.feel({ ...looks.keen, open: 1.3, slant: 0.6, iris: 0.62, brow: -0.6 }, 60);
          a.layer("roll", { tilt: a === ninja ? -0.16 : a === hime ? 0.16 : 0, nod: 0.05 }, 40);
        }
        s.sound.play("clap", 1, undefined, { rate: 1, vary: 0 });
        s.sound.play("drum", 1, undefined, { rate: 0.8, vary: 0 });
        s.eye.kick(0.35);
        s.sound.level(0, 0.04);
        confetti(s, V(0, 2.9, 17.4), 90);
        s.fx.dust(V(0, 0.05, 16.8), 14, { spread: 1.8, alpha: 0.3 });
        yield 0.32;
        s.say("d_matte");
        s.sound.play("cheer", 0.7, undefined, { vary: 0 });
        yield 0.55;
        s.snap("三人、そろって", me);
        yield 1.55;
        // ...where were we.
        for (const a of [ninja, hime]) (a.look(oni), a.feel({ ...looks.alert, open: 1.1, mouth: 0.06 }, 12));
        oni.look([0.4, 0.9, 18.2]);
        yield 0.8;
        for (const a of all) (a.layer("roll", null, 99), (a.p.blinks = true), a.look());
        s.sound.level(1, 0.05);
      },
    },
  },
];
