// 大トリ ZEN 108. It looked the animal up. Eleven centimetres, says the book, and the book is right.
import * as T from "three";
import { fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { clamp, lerp, R, smoothstep, V } from "../acts/kit";
import type { Hop } from "../acts/mount";
import { DEEP, paddle, river, wake, written, type Draw } from "./finale-kit";

const { sin, cos, PI } = Math;
/** Against the one in the script. */
const SMALL = 0.042,
  /** How deep they stand in the water, up to the neck. */
  NECK = 0.62;
/** From the book. */
const plate: Draw = (g, w, h) => {
  const u = h / 100,
    W = 47 * u,
    x = w - W - 5 * u,
    y = 15 * u;
  g.fillStyle = "#f4ecd8";
  g.shadowColor = "#000a";
  g.shadowBlur = 3 * u;
  g.fillRect(x, y, W, 41 * u);
  g.shadowBlur = 0;
  g.strokeStyle = "#3b2f22";
  g.lineWidth = 0.35 * u;
  g.strokeRect(x + 1.4 * u, y + 1.4 * u, W - 2.8 * u, 38.2 * u);
  g.fillStyle = "#3b2f22";
  g.textBaseline = "middle";
  g.textAlign = "left";
  const serif = `"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", serif`;
  g.font = `600 ${3 * u}px ${serif}`;
  g.fillText("図版 一", x + 4 * u, y + 6 * u);
  g.font = `800 ${5.6 * u}px ${serif}`;
  g.fillText("ニホンヒキガエル", x + 4 * u, y + 13 * u, W - 8 * u);
  g.font = `600 ${3.6 * u}px ${serif}`;
  g.fillText("体長　十一センチ", x + 4 * u, y + 21 * u);
  g.fillText("人は、乗れません。", x + 4 * u, y + 26.4 * u);
  // Eleven of them.
  g.lineWidth = 0.3 * u;
  g.beginPath();
  for (let i = 0; i <= 11; i++) (g.moveTo(x + (4 + i * 3.5) * u, y + 36 * u), g.lineTo(x + (4 + i * 3.5) * u, y + (i % 5 ? 34 : 32.4) * u));
  g.moveTo(x + 4 * u, y + 36 * u);
  g.lineTo(x + 42.5 * u, y + 36 * u);
  g.stroke();
};
/** Always this size, whoever has just measured it. */
const shrink = (s: Stage) => {
  const { toad } = s.cast;
  toad.p.root.scale.setScalar(SMALL);
  s.each.add(() => {
    if (toad.p.root.scale.x === SMALL) return;
    toad.p.root.scale.setScalar(SMALL);
    toad.p.root.updateMatrixWorld(true);
  });
};
const stare: Part = { nod: 0.62, bend: 0.3 };

export const zen: Gag = {
  job: "finish",
  maker: "ZEN",
  size: 3,
  finale: true,
  outer: ["away.fall", "away.play", "away.talk", "away.last"],
  stills: { 大蝦蟇: "図版 一", 月夜: "月夜、実物大" },
  audio: ["plop", "puni", "say_e_swim", "say_e_book"],
  sounds: { croak: (play, gain, at, o) => play("croak", gain * 0.42, at, { rate: 2.1 * (o?.rate ?? 1) ** 0.4, vary: 0.05, wet: 0.2 }) },
  beats: {
    // They were expecting something to land on. Something goes past, the other way.
    *"cliff.up"(s, _play, { drop, geyser }) {
      const { toad, ninja, princess: hime } = s.cast,
        b = toad.p.beast!;
      shrink(s);
      s.slow(0.4, 1.1);
      yield 0.5;
      const at = V(0.34, -0.5, -1.05),
        climb = { v: 1.7 };
      b.speed = 18;
      Object.assign(b.want, { fly: 0.9, pitch: -0.35, spread: 0.4, gape: 0, sink: 0 });
      const pass = (dt: number) => {
        at.y += climb.v * dt;
        toad.pos.copy(ninja.pos).add(at);
      };
      s.each.add(pass);
      toad.yaw = -0.7;
      s.subject = ninja;
      // Among the drops, which are on their way up as well.
      geyser.root.visible = false;
      s.fx.smoke.clear();
      const rain = s.run(
        (function* (): Script {
          for (;;) {
            const c = s.eye.cam.position;
            for (let i = 0; i < 4; i++) s.fx.chips.emit(V(c.x + R(-2.6, 2.6), c.y - R(1.2, 2.4), c.z + R(1.6, 5)), V(R(-0.2, 0.2), R(6, 10), 0), [R(0.015, 0.04), R(0.03, 0.07), R(0.015, 0.04)], { life: 1, c: 0xcfe2fa, floor: -99 });
            yield 0.02;
          }
        })(),
      );
      s.eye.cut((q, t) => {
        q.at.copy(ninja.pos).add(V(1.15 - 0.05 * t, 0.62, -2.5));
        q.to.copy(ninja.pos).add(V(-0.02, 0.72, 0));
        q.fov = 42;
      });
      drop.v = 2.2;
      s.slow(0.35, 3.4);
      ninja.play({ pitch: 0.4, bend: -0.05, nod: -0.3, lo: 0.7, lu: 0.4, lf: 0.3, ro: 0.7, ru: 0.4, rf: 0.3, li: 0, lr: 0, ri: 0, rr: 0, ay: 0.12, az: -0.16, ap: 0.9, by: 0.2, bz: -0.3, bp: 1.2 }, 0.2);
      ninja.feel({ ...looks.grin, open: 0.9 }, 20);
      hime.feel({ ...looks.alert }, 20);
      const track = () => {
        for (const a of [ninja, hime]) a.look(toad.pos);
      };
      s.each.add(track);
      yield () => at.y > 0.45;
      // Nose to nose.
      climb.v = 0.32;
      ninja.feel({ ...looks.alert, open: 1.05 }, 10);
      hime.feel({ ...looks.shock, open: 1.2, iris: 0.6 }, 12);
      s.say("toad", hime);
      yield* s.pause(0.75);
      b.wink(1);
      s.sound.play("croak", 0.8, toad.pos);
      yield* s.pause(1.0);
      climb.v = 3.4;
      drop.v = 6;
      yield* s.pause(0.45);
      s.each.delete(track);
      s.each.delete(pass);

      // And so they arrive.
      s.stop(rain);
      geyser.root.visible = true;
      s.slow(1, 0).until = 0;
      toad.shown = false;
      for (const a of [ninja, hime]) a.look();
      ninja.pos.y = -14.2;
      drop.v = 9;
      s.eye.cut(fixed([-7.6, -16.7, 19.5], [0, -16.4, 14], 44));
      yield () => ninja.pos.y < -18.6;
      ninja.shown = hime.shown = false;
      hime.mount = undefined;
      s.water?.ring(0, 14, 1.1);
      s.sound.play("splash", 0.9, V(0, -18, 14), { rate: 1.1 });
      for (let i = 0; i < 40; i++) s.fx.chips.emit(V(R(-0.4, 0.4), -17.95, 14 + R(-0.4, 0.4)), V(R(-1.6, 1.6), R(2, 6), R(-1.6, 1.6)), [0.05, 0.05, 0.05], { life: 1.1, c: 0xcfe2fa, floor: -18 });
      yield 0.85;
    },
    // The pillar of water is quite as high as it should be.
    *"cliff.sight"(s, play, { geyser, hover }) {
      const { toad, ninja, princess: hime, oni } = s.cast,
        b = toad.p.beast!;
      ninja.shown = hime.shown = toad.shown = false;
      s.run(
        (function* (): Script {
          yield 0.9;
          yield* s.tween(1.4, (k) => (geyser.uniforms.uH.value = lerp(15, 27, k)), "out");
        })(),
      );
      yield* play();
      s.each.delete(hover);
      s.sound.level(0, 0.5);
      s.sound.play("splash", 0.6, V(0, -10, 12), { rate: 0.7 });
      yield* s.tween(1.0, (k) => (geyser.uniforms.uH.value = 27 * (1 - k)), "in");
      geyser.root.visible = false;
      s.sound.bed("night", 1);
      oni.play({ bend: 0.04, nod: -0.1, tilt: 0.24, ax: 0.1, bx: 0.1, lo: 0.4, lu: -0.6, lf: 0.2, ro: 0.4, ru: -0.6, rf: 0.2, li: 0.6, ri: 1, rr: 1 }, 0.3);
      oni.look([1.5, 0.4, 12]);
      yield 1.1;
      // Down here.
      oni.put([-0.1, 6.1], 0);
      oni.look();
      oni.layer("stare", stare, 60);
      toad.shown = true;
      toad.put([0.16, 8.0], PI);
      Object.assign(b.want, { fly: 0, pitch: 0, spread: 0, sink: 0, head: 0, gape: 0 });
      Object.assign(b.now, b.want);
      s.subject = toad;
      s.eye.cut(fixed([0.86, 0.13, 8.35], [0.06, 0.32, 6.9], 47, { creep: [-0.03, 0, -0.02] }));
      yield 0.35;
      yield* hop(s, V(0.12, 0, 7.42), 0.3, 0.34);
      yield 0.55;
      const e = written(s, "plate", plate);
      s.snap("大蝦蟇", undefined, plate);
      b.wink(0);
      yield 2.3;
      e.gone();
    },
    // It has been said already.
    *"cliff.toad"() {},
    // The same fear, a little further down.
    *"cliff.what"(s, play, { hover }) {
      const { toad } = s.cast;
      s.each.delete(hover);
      toad.shown = false;
      yield* play();
      s.cast.oni.layer("stare", null, 8);
    },
    // Down it comes.
    *"cliff.land"(s, _play, { dim, moonlight }) {
      const { oni, toad, ninja, princess: hime } = s.cast,
        b = toad.p.beast!;
      dim.x = moonlight;
      ninja.shown = hime.shown = false;
      s.sound.level(0, 0.05);
      oni.halt();
      oni.put([0, 1.7], 0);
      oni.play({ y: -0.04, bend: -0.12, nod: -0.24, ax: 0.14, bx: 0.14, az: 0.16, bz: -0.1, lo: 0.62, lu: 0.2, lf: 0.6, li: 0, lr: 0, lh: 0, ro: 0.62, ru: 0.2, rf: 0.6, ri: 0, rr: 0, rh: 0 }, 0.01);
      toad.shown = true;
      toad.put([0.1, 5.2], PI);
      Object.assign(b.want, { fly: 1, pitch: -0.3, spread: 0.2, sink: 0 });
      b.speed = 30;
      s.subject = oni;
      // Seen from below it blots out the moon, or would if one got near enough.
      s.eye.cut((q) => {
        q.at.copy(toad.pos).add(V(0.13, -0.13, -0.42));
        q.to.copy(toad.pos).add(V(0, 0.035, 0));
        q.fov = 40;
      });
      s.sound.play("gust", 1, undefined, { rate: 0.7 });
      s.sound.play("drum", 1, undefined, { rate: 0.5 });
      s.slow(0.24, 1.7);
      const from = V(0.1, 0.4, 5.2),
        goal = V(),
        fly = function* (time: number): Script {
          yield* s.tween(time, (k) => {
            brow(s, goal);
            toad.pos.lerpVectors(from, goal, k);
            toad.pos.y += 1.9 * 4 * k * (1 - k) * 0.6;
            b.want.pitch = lerp(-0.4, 0.4, k);
            b.want.spread = smoothstep(k, 0.4, 0.9);
          }, "line");
        };
      const j = s.run(fly(0.62));
      yield 0.36;
      s.eye.cut(fixed([-7.6, 2.0, 1.2], [0.0, 1.5, 3.5], 52));
      yield () => j.done;
      perch(s);
      Object.assign(b.want, { fly: 0, spread: 0, pitch: 0, sink: 0.5 });
      s.sound.play("puni", 0.9, oni.pos, { rate: 1.5, vary: 0 });
      yield* s.pause(0.8);
    },
    // A silence, in which a toad thinks.
    *"cliff.think"(s, _play, { quail }) {
      const { oni, toad } = s.cast,
        b = toad.p.beast!;
      s.sound.bed("night", 1);
      oni.layer("quail", quail, 20);
      oni.feel({ ...looks.alert, open: 1.25, iris: 0.6 }, 30);
      const cross = () => oni.look(toad.pos, 0.3);
      s.each.add(cross);
      s.eye.cut((q, t) => {
        brow(s, q.to);
        q.at.copy(q.to).add(V(0.34 - 0.02 * t, -0.02, 1.75 - 0.05 * t));
        q.to.y -= 0.2;
        q.fov = 36;
      });
      yield 0.9;
      b.wink(0);
      s.sound.play("slurp", 0.2, toad.pos, { rate: 2.8 });
      yield 0.42;
      b.wink(1);
      s.sound.play("slurp", 0.2, toad.pos, { rate: 3 });
      yield 0.55;
      b.want.puff = 0.9;
      s.sound.play("croak", 0.8, toad.pos);
      yield 0.55;
      b.want.puff = 0;
      // A hand comes up, ever so slowly.
      oni.layer("slap", { lo: 0.5, lu: 0.95, lf: 0.35, li: 0, lr: 0, lh: 0, lb: -0.5 }, 3);
      yield 1.0;
      s.each.delete(cross);
    },
    *"cliff.strike"(s) {
      const { oni, toad } = s.cast,
        b = toad.p.beast!;
      s.hud.boss("鬼面の武者");
      yield 0.35;
      oni.layer("slap", { lo: -0.25, lu: 0.62, lf: 0.92, li: 0, lr: 0, lh: 0, lb: 0.4 }, 34);
      yield 0.05;
      // Not that it stayed for it.
      seated = undefined;
      const from = toad.pos.clone();
      Object.assign(b.want, { fly: 1, pitch: -0.4 });
      s.run(s.tween(0.5, (k) => toad.pos.lerpVectors(from, V(0.9, 0.0, 3.0), k).add(V(0, 0.7 * 4 * k * (1 - k), 0)), "line"));
      yield 0.05;
      s.sound.play("clap", 1, oni.pos, { rate: 0.7 });
      s.sound.play("heavy", 0.9, oni.pos, { rate: 1.3 });
      s.say("ouch", oni);
      s.hit(0.16, 0.9);
      s.hud.beaten();
      oni.layer("quail", null, 99);
      s.eye.cut(fixed([-3.9, 0.9, 3.4], [0.0, 0.85, 1.0], 42));
      const at = oni.pos.clone(),
        q = new T.Quaternion();
      oni.loose = { at, q };
      yield* s.tween(0.62, (k) => q.setFromAxisAngle(V(1, 0, 0), (-PI / 2) * k * k), "line");
      s.sound.play("crash", 0.9, oni.pos, { rate: 0.8 });
      s.fx.dust(V(0, 0, 0.6), 16, { spread: 1.2, alpha: 0.4 });
      s.eye.kick(0.8);
      Object.assign(b.want, { fly: 0, pitch: 0 });
      toad.yaw = -2.3;
      yield 1.0;
      s.hud.boss(null);
      b.wink(1);
      s.sound.play("croak", 0.7, toad.pos);
      yield 0.8;
    },
    *"cliff.leave"(s) {
      const { toad, ninja, princess: hime, oni } = s.cast,
        b = toad.p.beast!,
        level = -18;
      toad.put([0.5, 8.35], 0);
      s.eye.cut(fixed([1.0, 0.2, 7.6], [0.42, 0.12, 9.0], 46));
      yield 0.4;
      s.sound.cue("hope", { now: true });
      s.sound.level(0.9, 0.4);
      Object.assign(b.want, { fly: 1, pitch: -0.3 });
      yield* s.tween(0.6, (k) => toad.pos.set(0.5, 0.5 * 4 * k * (1 - k) - 1.6 * k * k, 8.35 + 1.2 * k), "line");
      yield 0.75;
      s.sound.play("plop", 0.9, undefined, { vary: 0 });
      yield 0.7;

      // Two heads and a very small one.
      oni.shown = false;
      s.floor = level - 1;
      const swim = { z: 14 };
      for (const [a, x, dz, from] of [[ninja, 0.42, 0, 0], [hime, -0.42, -0.1, 2]] as const) {
        a.mount = undefined;
        a.shown = true;
        a.put([x, level - NECK, 14 + dz], 0.35);
        a.play(paddle(5.2, from)(0), 0.01);
        a.layer("paddle", paddle(5.2, from), 60);
        a.look();
        wake(s, a, () => level);
        s.each.add(() => a.pos.set(x + 0.36 * (swim.z - 14), level - NECK + 0.03 * sin(s.time * 2 + from), swim.z + dz));
      }
      s.unlink(ninja);
      ninja.feel({ ...looks.keen, smile: 0.4 }, 60);
      hime.feel({ ...looks.smug, open: 0.5 }, 60);
      toad.put([0, level, 15], 0.35);
      Object.assign(b.want, { fly: 0.55, pitch: 0, spread: 0.6 });
      s.each.add((dt) => {
        swim.z += 0.34 * dt;
        toad.pos.set(0.1 + 0.36 * (swim.z - 13), level - 0.035, swim.z + 1.05 + 0.05 * sin(s.time * 6));
      });
      s.subject = ninja;
      s.near = 1;
      s.eye.cut(fixed([1.75, -17.62, 17.0], [0.15, -17.55, 14.2], 40, { creep: [0.03, 0, 0.1] }));
      yield 0.5;
      ninja.layer("salute", { ro: 0.4, ru: 0.75, rf: 0.45, ri: 0, rr: 1, rh: 1 }, 12);
      ninja.look([0, -4, 6]);
      yield s.say("gomen", ninja) + 0.2;
      ninja.layer("salute", null, 9);
      ninja.look();
      // Which leaves only the way home.
      s.eye.cut((q, t) => {
        q.at.set(-1.1, -17.5 + 0.1 * t, 11.2);
        q.to.set(1.9, lerp(-17.2, -15.7, smoothstep(t, 0.2, 2.2)), 18);
        q.fov = 46;
      });
      yield 2.4;
      yield* s.fade(0, 0.5);
    },

    *"away.seat"(s, play, { hop }) {
      yield* play();
      shrink(s);
      Object.assign(s.hud.words, { 月下の街道: "月下の小川", "姫、無事に里へ": "姫、泳いで里へ" });
      tour = upstream(s, hop);
    },
    *"away.fall"(s) {
      const { toad } = s.cast,
        t = tour!;
      t.place(-1.5);
      // Every bit as grand as the other one, from here.
      s.eye.cut(t.view(1.95, 0.16, 0.09, 0.4, 0.13, 44, -1));
      s.run(s.fade(1, 0.35));
      yield 1.3;
      s.sound.play("croak", 0.8, toad.pos);
      toad.p.beast!.want.puff = 0.8;
      yield 0.5;
      toad.p.beast!.want.puff = 0;
      s.eye.glide(t.view(4.6, 0.75, 0.95, -0.4, 0.25, 40, -1), 1.5);
      yield 2.4;
    },
    *"away.play"(s) {
      const { princess: hime } = s.cast,
        t = tour!;
      s.hud.film(false);
      s.hud.goal("姫を里へ送り届けよ");
      s.hud.place(0, "月下の街道");
      t.place(-1.5);
      s.eye.cut(t.view(3.6, 0.1, 1.35, 2.6, 0.35, 52));
      yield 0.2;
      s.say("ride", hime);
      for (let i = 0; i < 3; i++) {
        s.hud.ask("掻", i ? "掻け" : "平泳ぎ", 0.55);
        yield 0.55;
        s.hud.press(["良し", "見事", "極"][i]);
        s.sound.play("splash", 0.45, s.cast.ninja.pos, { rate: 1.6 });
        t.surge(1.4 + 0.5 * i);
        yield 0.62;
      }
    },
    *"away.talk"(s) {
      const { ninja, princess: hime, toad } = s.cast,
        t = tour!;
      s.hud.film(true);
      s.hud.goal("");
      t.place(0.1);
      hime.feel({ ...looks.smug, open: 0.55 }, 60);
      ninja.feel("calm", 60);
      s.eye.cut(t.view(-0.55, -2.7, 0.42, -0.5, 0.2, 38));
      yield 1.2;
      hime.look(ninja);
      yield* s.speak("e_swim", 0.5, hime);
      ninja.look([sin(0.1) * 80, 6, cos(0.1) * 80]);
      yield 0.25;
      yield* s.speak("e_book", 0.5, ninja);
      // Both of them have a look at it.
      ninja.look(toad);
      hime.look(toad);
      s.eye.cut(t.view(-2.5, 0.42, 0.24, 1.0, 0.08, 34, 1));
      yield 0.5;
      toad.p.beast!.wink(0);
      s.sound.play("croak", 0.7, toad.pos, { rate: 1.2 });
      yield 0.9;
      s.eye.cut(t.view(-1.6, -1.2, 0.3, -0.6, 0.2, 40));
      hime.look();
      ninja.look();
      hime.feel({ ...looks.joy, blush: 0.6 }, 30);
      ninja.feel({ ...looks.joy, blush: 0.3 }, 14);
      yield* s.speak("giggle", 0.2, hime);
    },
    *"away.last"(s) {
      const { toad } = s.cast,
        b = toad.p.beast!,
        t = tour!;
      t.place(-1.26);
      s.subject = s.cast.ninja;
      let climb = 0;
      const { rig } = t.behind();
      s.eye.cut((q, k, dt) => {
        rig(q, k, dt);
        q.to.y += 0.7 * climb;
        q.fov = lerp(46, 34, climb);
      });
      yield 1.0;
      s.run(s.tween(2.6, (k) => (climb = k)));
      yield 1.6;
      // For the moon's sake.
      t.leap(1.5);
      b.speed = 16;
      Object.assign(b.want, { fly: 1, pitch: -0.5, spread: 0.3 });
      yield 0.36;
      s.slow(0.06, 4.4);
      yield* s.pause(0.45);
      s.sound.play("drum", 0.9, undefined, { rate: 0.75 });
      s.hud.clear("任務完了", "姫、無事に里へ");
      yield* s.pause(1.2);
      s.snap("月夜");
      yield* s.pause(2.9);
      s.sound.play("plop", 0.8, undefined, { vary: 0 });
      yield* s.pause(0.6);
      yield* s.fade(0, 1.4);
      s.hud.clear(null);
    },
  },
};
let tour: ReturnType<typeof upstream> | undefined;
let seated: (() => void) | undefined;

/** The middle of his forehead. */
const brow = (s: Stage, out: T.Vector3) => s.cast.oni.p.where("head", out, 0, 0.45, 0.36);
/** It has found somewhere to sit. */
function perch(s: Stage) {
  const { oni, toad } = s.cast,
    q = new T.Quaternion(),
    tip = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.95),
    keep = () => {
      if (seated !== keep) {
        s.each.delete(keep);
        toad.loose = undefined;
        return;
      }
      brow(s, toad.pos);
      oni.p.bones.head.getWorldQuaternion(q).multiply(tip);
      toad.loose = { at: toad.pos, q: q.clone() };
    };
  seated = keep;
  s.each.add(keep);
}
/** Its own way of getting about: not far. */
function* hop(s: Stage, to: T.Vector3, high: number, time: number): Script {
  const { toad } = s.cast,
    b = toad.p.beast!,
    from = toad.pos.clone();
  b.speed = 26;
  Object.assign(b.want, { sink: 0.8 });
  yield 0.16;
  Object.assign(b.want, { sink: 0, fly: 1, pitch: -0.3 });
  yield* s.tween(time, (k) => (toad.pos.lerpVectors(from, to, k), (toad.pos.y += high * 4 * k * (1 - k)), (b.want.pitch = lerp(-0.3, 0.3, k))), "line");
  Object.assign(b.want, { fly: 0, pitch: 0, sink: 0.6 });
  s.sound.play("puni", 0.5, toad.pos, { rate: 1.8, vary: 0 });
  yield 0.1;
  b.want.sink = 0;
}

/** The three of them on their way, in order of rank. */
function upstream(s: Stage, hop: Hop) {
  const { ninja, princess: hime, toad } = s.cast,
    b = toad.p.beast!,
    { way } = hop;
  river(s, way);
  const go = { u: 0, v: 0.55 },
    fly = { t: 9, high: 0 },
    left = V(),
    lanes = [[ninja, -1.15, -0.4, 0], [hime, -1.25, 0.42, 2]] as const;
  for (const [a, , , from] of lanes) {
    a.mount = undefined;
    a.play(paddle(5.2, from)(0), 0.01);
    a.layer("jog", null, 99);
    a.layer("paddle", paddle(5.2, from), 60);
    a.feel({ ...looks.keen, smile: 0.3 }, 60);
    wake(s, a, () => a.pos.y + NECK);
  }
  b.speed = 9;
  s.floor = -3;
  const spot = (u: number, off: number, out: T.Vector3) => {
    const yaw = way(u, out);
    out.add(left.set(cos(yaw), 0, -sin(yaw)).multiplyScalar(off));
    out.y += DEEP;
    return yaw;
  };
  const each = (dt: number) => {
    go.v += (0.55 - go.v) * (1 - Math.exp(-1.6 * dt));
    go.u += (go.v * dt) / 46;
    for (const [a, ahead, off, from] of lanes) {
      a.mount = undefined;
      a.yaw = spot(go.u + ahead / 46, off, a.pos);
      a.pos.y += 0.03 * sin(s.time * 2 + from) - NECK;
      a.up.set(0, 1, 0);
    }
    fly.t += dt;
    const k = clamp(fly.t / 0.95, 0, 1);
    toad.yaw = spot(go.u + (fly.t < 0.95 ? 0.6 * k : 0) / 46, 0, toad.pos);
    toad.pos.y += -0.035 + fly.high * 4 * k * (1 - k);
    if (k < 1) return;
    fly.high = 0;
    // One kick, one glide.
    const a = s.time * 5;
    Object.assign(b.want, { fly: 0.55 + 0.35 * sin(a), spread: 0.5 - 0.4 * sin(a), pitch: 0.02, sink: 0, roll: 0 });
  };
  s.each.add(each);
  hop.place = () => {};
  hop.leap = function* () {
    yield 1;
  };
  return {
    place(u: number) {
      go.u = u;
      go.v = 0.55;
      each(0);
    },
    surge: (v: number) => void (go.v = v),
    leap(high: number) {
      fly.t = 0;
      fly.high = high;
    },
    /** Measured from the smallest of them: so far behind, to the left, up; looking so far ahead. */
    view(back: number, side: number, up: number, ahead: number, look: number, fov: number, facing: 1 | -1 = 1) {
      const p = V();
      return (q: { at: T.Vector3; to: T.Vector3; fov: number }, t: number) => {
        const yaw = spot(go.u, 0, p),
          f = V(sin(yaw), 0, cos(yaw)).multiplyScalar(facing);
        left.set(cos(yaw), 0, -sin(yaw));
        q.at.copy(p).addScaledVector(f, -back + 0.02 * t).addScaledVector(left, side);
        q.at.y += up;
        q.to.copy(p).addScaledVector(f, ahead);
        q.to.y += look;
        q.fov = fov;
      };
    },
    behind() {
      const p = V();
      return {
        rig: (q: { at: T.Vector3; to: T.Vector3; fov: number }, _t: number, _dt: number) => {
          const yaw = spot(go.u, 0, p),
            f = V(sin(yaw), 0, cos(yaw));
          q.at.copy(p).addScaledVector(f, -4.3);
          q.at.y += 0.42;
          q.to.copy(p).addScaledVector(f, 6);
          q.to.y += 1.5;
        },
      };
    },
  };
}
