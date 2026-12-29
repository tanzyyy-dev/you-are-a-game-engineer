// 大トリ NONO 2. The application to summon a living creature has been received, and declined.
import * as T from "three";
import type { Actor } from "../actor";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { lerp, V } from "../acts/kit";
import { costume, reseated, stroll } from "./finale-kit";
import { borrow, gothic, print, round, samples, slab, wear } from "./kit";

const { sin, cos, PI } = Math;
const K = 0.74;
/** 無事かえる: a charm against accidents, and as close as one gets to the animal. */
const logo = (s: Stage) =>
  s.paint("safe-frog", 1024, 700, (g) => {
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.roundRect(10, 10, 1004, 680, 120);
    g.fill();
    g.translate(330, 350);
    g.fillStyle = "#4fb54a";
    g.beginPath();
    g.ellipse(0, 40, 240, 200, 0, 0, 7);
    g.fill();
    for (const q of [-1, 1]) {
      g.fillStyle = "#4fb54a";
      g.beginPath();
      g.arc(125 * q, -135, 88, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(125 * q, -138, 60, 0, 7);
      g.fill();
      g.fillStyle = "#1d2a1c";
      g.beginPath();
      g.arc(118 * q, -132, 34, 0, 7);
      g.fill();
      g.fillStyle = "#ff9fb0";
      g.beginPath();
      g.ellipse(165 * q, 62, 38, 24, 0, 0, 7);
      g.fill();
    }
    g.strokeStyle = "#1d2a1c";
    g.lineWidth = 16;
    g.lineCap = "round";
    g.beginPath();
    g.arc(0, 18, 120, 0.25, PI - 0.25);
    g.stroke();
    g.fillStyle = "#1c7a3a";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 150px ${round}`;
    g.fillText("無事", 440, -80);
    g.fillText("かえる", 440, 90, 400);
  });
/** By return of post. */
const refusal = (s: Stage) =>
  s.paint("refusal", 1200, 820, (g) => {
    g.fillStyle = "#fbf8ee";
    g.fillRect(0, 0, 1200, 820);
    g.strokeStyle = "#2a3a55";
    g.lineWidth = 14;
    g.strokeRect(24, 24, 1152, 772);
    g.fillStyle = "#22304a";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 62px ${gothic}`;
    g.fillText("口寄せ申請の結果について", 600, 120);
    g.fillRect(90, 180, 1020, 6);
    g.font = `900 96px ${gothic}`;
    g.fillText("生き物の口寄せは、", 600, 310, 1060);
    g.fillText("許可が下りませんでした。", 600, 440, 1060);
    g.font = `700 50px ${gothic}`;
    g.fillText("かわりに、救助マットをお送りします。", 600, 590, 1060);
    g.textAlign = "left";
    g.fillText("審査第二課", 90, 720);
    g.translate(985, 690);
    g.rotate(-0.2);
    g.strokeStyle = g.fillStyle = "#d02a22";
    g.lineWidth = 12;
    g.strokeRect(-150, -62, 300, 124);
    g.textAlign = "center";
    g.font = `900 92px ${gothic}`;
    g.fillText("不許可", 0, 6);
  });
const waiting = (s: Stage) =>
  s.paint("pending", 760, 420, (g) => {
    g.fillStyle = "#fbf8ee";
    g.fillRect(0, 0, 760, 420);
    g.strokeStyle = "#2a3a55";
    g.lineWidth = 12;
    g.strokeRect(16, 16, 728, 388);
    g.fillStyle = "#22304a";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 150px ${gothic}`;
    g.fillText("審査中", 380, 165);
    g.font = `700 52px ${gothic}`;
    g.fillText("あと 三か月ほど、お待ちください", 380, 315, 680);
  });
function board(s: Stage, map: T.Texture, w: number, h: number, up: number) {
  const g = new T.Group(),
    wood = s.matter({ color: 0xd9dde2, roughness: 0.5 });
  g.add(slab(wood, [0.07, up + h, 0.07], [0, (up + h) / 2, -0.06]), slab(wood, [w + 0.06, h + 0.06, 0.05], [0, up + h / 2, 0]));
  const face = print(s, map, w, h, 0.22);
  face.position.set(0, up + h / 2, 0.031);
  g.add(face);
  return g;
}
/** It is where the toad would have been, and does what the toad would have done, up to a point. */
function rescue(s: Stage) {
  const { toad, ninja, princess: hime } = s.cast,
    g = new T.Group(),
    mat = s.props.make("mat"),
    top = print(s, logo(s), 2.05, 1.4, 0.12),
    sign = board(s, refusal(s), 1.9, 1.3, 0.55);
  mat.scale.setScalar(K);
  // The toad looks along z, so its longer side goes across.
  top.rotation.set(-PI / 2, 0, 0);
  top.position.set(0, K + 0.04, 0.66);
  sign.position.set(-0.95, K - 0.05, -1.2);
  sign.rotation.y = 0.16;
  g.add(mat, top, sign);
  costume(toad, g);
  reseated(s, toad, [ninja, hime], (_w, x, z) => [Math.abs(x) > 0.1 ? x * 1.25 : z > -0.3 ? -0.42 : 0.42, K - 0.13, -0.42]);
  const soft = { v: 0, x: 0 };
  s.each.add((dt) => {
    soft.v += (-soft.x * 120 - soft.v * 9) * dt;
    soft.x += soft.v * dt;
    mat.scale.set(K * (1 - 0.16 * soft.x), K * (1 + soft.x), K * (1 - 0.16 * soft.x));
    top.position.y = K * (1 + soft.x) + 0.04;
  });
  return { g, sign, give: (v: number) => void (soft.v -= v) };
}
const hat = (s: Stage, a: Actor) => {
  const h = s.props.make("helmet");
  if (a.name === "oni") wear(a, "head", h, [0, 0.38, 0.02], { size: 1.02, turn: [0.02, 0, 0] });
  else wear(a, "head", h, [0, 0.28, 0], { size: a.name === "ninja" ? 0.8 : 0.78, turn: [-0.03, 0, 0] });
  return h;
};
/** So that one is seen by the traffic. */
const hand: Part = { ro: 0.72, ru: 0.78, rf: 0.05, ri: 0, rr: 0, rh: 0 },
  arms: Part = { lo: 0.32, lu: -0.85, lf: 0.06, ro: 0.32, ru: -0.85, rf: 0.06 };
let stage: ReturnType<typeof rescue> | undefined,
  walk: ReturnType<typeof stroll> | undefined;
const pip = (s: Stage, n: number, gap = 0.24) =>
  s.run(
    (function* () {
      for (let i = 0; i < n; i++) {
        s.sound.play("whistle", 0.5, undefined, { rate: 1, vary: 0 });
        yield gap;
      }
    })(),
  );

export const nono: Gag = {
  job: "finish",
  maker: "NONO",
  size: 3,
  finale: true,
  outer: ["away.fall", "away.play", "away.talk", "away.last"],
  stills: { 大蝦蟇: "救助マット", 月夜: "右、よし。左、よし。" },
  audio: ["pofu", "whistle", "clank", "say_n_right", "say_n_okay"],
  sounds: {
    croak: (play, gain, at, o) => gain > 0.6 && play("pofu", gain * 0.6, at, { rate: 0.8 * (o?.rate ?? 1) ** 0.3, vary: 0.05 }),
    slurp: () => {},
  },
  stock: (s) => [s.props.make("mat"), s.props.make("helmet"), ...samples(s)],
  beats: {
    *"cliff.rise"(s, play) {
      yield* play();
      const { toad, ninja } = s.cast;
      stage = rescue(s);
      const it = stage;
      s.run(
        (function* () {
          yield () => ninja.mount?.host === toad;
          it.give(5);
          s.sound.play("pofu", 1, ninja.pos, { rate: 0.8 });
        })(),
      );
    },
    // From his side one sees the notice.
    *"cliff.sight"(s, play) {
      const back = borrow(s, (q, t) => {
        const { y } = s.cast.toad.pos,
          k = Math.min(1, Math.max(0, (y + 11) / 13));
        q.at.set(-2.5, 1.5 + 0.03 * t, 2.9);
        q.to.set(-0.2, lerp(1.7, 3.9, k), 9.6);
        q.fov = 50;
      });
      yield* play();
      back();
      // Level with it, there is something to read.
      const { toad } = s.cast,
        up = borrow(s, (q, t) => {
          q.at.copy(toad.pos).add(V(-0.2 + 0.05 * t, 2.7, -4.7 + 0.08 * t));
          q.to.copy(toad.pos).add(V(0.2, 1.62, 0));
          q.fov = 44;
        });
      stage!.sign.rotation.y = 0;
      Object.assign(toad.p.beast!.want, { pitch: 0, gape: 0 });
      Object.assign(toad.p.beast!.now, toad.p.beast!.want);
      yield 0.15;
      s.snap("大蝦蟇");
      yield 2.1;
      up();
    },
    // There is one, in a manner of speaking.
    *"cliff.toad"(s, play) {
      const { toad } = s.cast;
      toad.yaw = PI;
      const back = borrow(s, (q, t) => {
        q.at.copy(toad.pos).add(V(0.35 - 0.05 * t, 3.3, -4.0));
        q.to.copy(toad.pos).add(V(0, 0.95, -0.35));
        q.fov = 46;
      });
      yield* play();
      back();
    },
    *"cliff.land"(s, play) {
      const it = stage!;
      s.run(
        (function* () {
          yield 0.34;
          it.give(7);
          s.sound.play("pofu", 1, s.cast.toad.pos, { rate: 0.6 });
        })(),
      );
      yield* play();
    },
    // Safety equipment is to be worn before anything else happens.
    *"cliff.think"(s) {
      const { ninja, princess: hime, oni } = s.cast;
      s.fx.smoke.clear();
      s.sound.bed("night", 1);
      oni.look(ninja);
      oni.layer("quail", null, 9);
      s.eye.cut(fixed([1.0, 1.25, 1.35], [0.02, 0.86, 3.4], 44, { creep: [-0.03, 0, -0.03] }));
      for (const [i, a] of [ninja, hime].entries()) {
        a.mount = undefined;
        a.put([i ? 0.55 : -0.42, 3.35], PI);
        a.play(i ? "demure" : "stand", 0.01);
        a.feel({ ...looks.calm }, 60);
        a.look(oni);
      }
      yield 0.9;
      for (const a of [ninja, hime]) {
        hat(s, a);
        a.layer("cap", { lo: 0.5, lu: 0.9, lf: 0.2, ro: 0.5, ru: 0.9, rf: 0.2, squash: -0.05 }, 30);
        s.sound.play("clank", 0.45, a.pos, { rate: 1.7, vary: 0.05 });
        yield 0.22;
        a.layer("cap", null, 8);
        yield 0.3;
      }
      hime.feel({ ...looks.smug, open: 0.5 }, 20);
      yield 0.5;
    },
    // And then there is his.
    *"cliff.strike"(s) {
      const { ninja, princess: hime, oni } = s.cast,
        spare = s.props.make("helmet");
      s.hud.boss("鬼面の武者");
      spare.scale.setScalar(1.02);
      s.add(spare);
      oni.look();
      ninja.look(oni);
      const both: Part = { lo: 0.28, lu: 0.92, lf: 0.32, li: 0.2, lr: 0.2, ro: 0.28, ru: 0.92, rf: 0.32, ri: 0.2, rr: 0.2, bend: -0.12 };
      ninja.play(both, 0.12);
      const carry = () => {
        const l = ninja.p.where("handL", V()),
          r = ninja.p.where("handR", V());
        spare.position.addVectors(l, r).multiplyScalar(0.5).add(V(0, 0.06, 0));
        spare.rotation.set(0, ninja.yaw, 0);
      };
      s.each.add(carry);
      s.eye.cut(fixed([-4.6, 1.35, 2.5], [-0.05, 1.15, 1.9], 38, { creep: [0.06, 0, 0] }));
      ninja.put([-0.05, 3.3], PI);
      ninja.play(both, 0.01);
      ninja.start([[-0.02, 2.05]], { gait: "walk", speed: 1.5 });
      yield () => !ninja.moving;
      yield 0.55;
      // On tiptoe, and then some.
      s.run(ninja.leap([0, 1.72], 0.62, 0.36));
      yield 0.26;
      s.each.delete(carry);
      spare.removeFromParent();
      hat(s, oni);
      ninja.play({ ...both, lu: 0.1, ru: 0.1, lf: 0.8, rf: 0.8, bend: 0.4 }, 0.05);
      s.sound.play("clank", 1, oni.pos, { rate: 0.95, vary: 0 });
      s.sound.play("heavy", 0.8, oni.pos, { rate: 1.4 });
      s.say("ouch", oni);
      s.hit(0.16, 0.7);
      s.hud.beaten();
      oni.layer("press", { squash: -0.18, nod: 0.3, bend: 0.2 }, 60);
      yield 0.14;
      oni.layer("press", null, 7);
      s.run(ninja.leap([-0.1, 2.35], 0.25, 0.34));
      yield 0.4;
      ninja.play("stand", 0.15);
      oni.look(ninja);
      yield 0.5;
      // Chin strap.
      pip(s, 1);
      ninja.play({ ...arms, ru: 0.6, ro: 0.2, rf: 0.55, ri: 0, rr: 0, rh: 0 }, 0.1);
      s.eye.cut(fixed([0.35, 1.3, 3.4], [0.0, 1.22, 1.0], 36, { creep: [0, 0, -0.08] }));
      ninja.shown = hime.shown = false;
      oni.feel({ ...looks.alert }, 20);
      yield 1.5;
      ninja.shown = hime.shown = true;
      s.hud.boss(null);
    },
    *"cliff.leave"(s) {
      const { ninja, princess: hime, oni, toad } = s.cast;
      for (const l of ["press", "quail", "splat"]) oni.layer(l, null, 99);
      toad.put([0.2, 6.3], PI);
      s.sound.cue("hope", { now: true });
      s.sound.level(0.9, 0.4);
      s.subject = ninja;
      const line: [Actor, number, number][] = [[oni, 1.05, 3.0], [hime, 0.02, 2.75], [ninja, -0.85, 2.75]];
      for (const [a, x, z] of line) {
        a.put([x, z], PI);
        a.play(arms, 0.01);
        a.look();
        a.layer("cap", null, 99);
        a.feel({ ...looks.calm, smile: 0.4 }, 60);
      }
      s.eye.cut(fixed([-0.05, 0.95, -2.3], [0.12, 1.35, 4], 46, { creep: [0, 0.02, -0.06] }));
      yield 0.7;
      pip(s, 2, 0.32);
      yield 0.35;
      for (const [a] of line) {
        a.layer("hand", hand, 14);
        yield 0.16;
      }
      yield 0.3;
      yield s.say("gomen", ninja) + 0.15;
      for (const [a] of line) (a.layer("hand", null, 9), a.layer("bow", { bend: 0.45, nod: 0.26, pitch: 0.08 }, 7));
      yield 0.9;
      for (const [a] of line) a.layer("bow", null, 7);
      yield 0.45;
      yield* s.fade(0, 0.6);
    },

    *"valley.set"(s, play) {
      yield* play();
      yield* s.call("oni");
    },
    *"away.seat"(s, play, { hop }) {
      yield* play();
      const { ninja, princess: hime, oni, toad } = s.cast,
        b = toad.p.beast!;
      Object.assign(s.hud.words, { "姫、無事に里へ": "姫、歩いて里へ" });
      hop.leap = function* () {
        yield 1;
      };
      for (const [a, pose] of [[ninja, "stand"], [hime, "demure"], [oni, "stand"]] as const) {
        a.mount = undefined;
        a.shown = true;
        a.put([0, 0], 0);
        a.play(pose, 0.01);
        a.look();
        a.feel({ ...looks.calm, smile: 0.3 }, 60);
        hat(s, a);
      }
      walk = stroll(s, hop.way, [
        { who: ninja, ahead: 1.25, side: 0, over: hand },
        { who: hime, ahead: 0.2, side: 0, over: hand },
        { who: oni, ahead: -1.25, side: 0, over: { ...arms, ...hand, ro: 0.3, ru: 0.95 } },
      ], 0.98);
      // Somebody else has been waiting for a decision.
      const at = V(),
        note = board(s, waiting(s), 1.5, 0.83, 1.3);
      toad.yaw = hop.way(-1.41, at) + PI / 2 + 0.5;
      toad.pos.copy(at);
      const out = at.clone().setY(0).normalize();
      toad.pos.addScaledVector(out, 5.2);
      Object.assign(b.want, { sink: 0.12, fly: 0, pitch: 0, spread: 0 });
      note.position.copy(at).addScaledVector(out, 2.7).add(V(sin(-1.41 + PI / 2) * -2.1, 0, cos(-1.41 + PI / 2) * -2.1));
      note.rotation.y = -1.41 - PI / 2 - 0.25;
      s.add(note);
      s.subject = hime;
    },
    *"away.fall"(s) {
      const w = walk!;
      w.place(-1.62);
      s.cast.toad.shown = false;
      s.eye.cut(w.view(6.2, 0.7, 1.0, 0, 1.2, 38, { facing: -1, creep: 0.06 }));
      s.run(s.fade(1, 0.35));
      yield 0.7;
      pip(s, 2, 0.5);
      yield 1.0;
      pip(s, 2, 0.5);
      yield 1.1;
    },
    // It has a number, and the number has not come up.
    *"away.play"(s) {
      const { princess: hime, toad, ninja } = s.cast,
        b = toad.p.beast!,
        w = walk!;
      s.hud.film(false);
      s.hud.goal("姫を里へ送り届けよ");
      s.hud.place(0, "月下の街道");
      toad.shown = true;
      w.place(-1.6);
      s.eye.cut(w.view(5.0, 2.9, 2.2, 4.5, 1.0, 54, { aside: -1.6 }));
      const spot = toad.pos.clone().add(V(0, 2.2, 0));
      hime.look(spot);
      hime.layer("hail", { lo: 0.3, lu: 0.35, lf: 0.85, li: 0, lr: 1, lh: 1 }, 9);
      s.say("ride", hime);
      yield 0.5;
      s.hud.ask("跳", "大蝦蟇・跳躍", 0.9);
      yield 0.9;
      s.hud.press("審査中");
      // It would, if it might.
      const f = toad.forward(V());
      s.eye.cut((q, t) => {
        q.at.copy(toad.pos).addScaledVector(f, 8.2).add(V(0.9 - 0.06 * t, 1.5, 0.9));
        q.to.copy(toad.pos).add(V(0.4, 1.5, 0.5));
        q.fov = 42;
      });
      yield 0.5;
      s.sound.play("croak", 1, toad.pos);
      b.want.puff = 0.6;
      yield 0.6;
      b.want.puff = 0;
      b.wink(0);
      yield 0.3;
      b.wink(1);
      hime.layer("hail", null, 6);
      yield 1.0;
      hime.look();
      ninja.look();
      s.eye.cut(w.view(5.0, 3.3, 1.9, 5, 1.0, 52, { aside: -0.4 }));
      s.hud.ask("歩", "徒歩", 0.6);
      yield 0.6;
      s.hud.press("安全第一");
      pip(s, 2, 0.3);
      yield 1.0;
    },
    // A lane, eleven inches wide, on which nothing has passed since the spring.
    *"away.talk"(s) {
      const { ninja, princess: hime, oni, toad } = s.cast,
        w = walk!;
      s.hud.film(true);
      s.hud.goal("");
      for (const a of [ninja, hime]) a.mount = undefined;
      for (const a of [ninja, hime]) a.play(a === ninja ? "stand" : "demure", 0.01);
      toad.shown = false;
      w.place(0.12);
      w.go.pace = 0;
      s.eye.cut(w.view(6.0, 1.1, 1.3, 0, 1.2, 38, { facing: -1 }));
      yield 0.6;
      const len = s.say("n_right", oni);
      for (const [turn, wait] of [[-0.85, 1.35], [0.85, 1.35]] as const) {
        for (const a of [oni, hime, ninja]) {
          a.layer("round", { turn, twist: turn * 0.2 }, 8);
          yield 0.12;
        }
        yield wait;
      }
      for (const a of [oni, hime, ninja]) a.layer("round", null, 8);
      yield Math.max(0.1, len - 3.4);
      s.eye.cut(w.view(3.4, 0.35, 0.95, 0, 0.92, 32, { facing: -1 }));
      yield 0.55;
      ninja.feel({ ...looks.keen }, 30);
      yield* s.speak("n_okay", 0.55, ninja);
      s.eye.cut(w.view(5.6, -2.6, 0.8, 0, 1.15, 40, { facing: -1 }));
      pip(s, 2, 0.34);
      w.go.pace = 1.0;
      hime.feel({ ...looks.joy, blush: 0.5 }, 14);
      yield 0.6;
      ninja.feel({ ...looks.joy }, 9);
      yield* s.speak("giggle", 0.2, hime);
    },
    *"away.last"(s) {
      const { toad, ninja, princess: hime } = s.cast,
        w = walk!;
      for (const a of [ninja, hime]) (a.mount = undefined), a.play(a === ninja ? "stand" : "demure", 0.01);
      toad.shown = false;
      w.place(-1.3);
      w.go.pace = 1.0;
      let climb = 0;
      s.eye.cut((q, t, dt) => w.view(5.2, 3.6, lerp(0.75, 1.1, climb), 6, lerp(1.7, 2.9, climb), lerp(48, 40, climb))(q, t, dt));
      s.run(s.tween(3.4, (k) => (climb = k)));
      pip(s, 2, 0.5);
      yield 1.0;
      pip(s, 2, 0.5);
      yield 2.1;
      s.slow(0.3, 4.6);
      yield* s.pause(0.45);
      s.sound.play("drum", 0.9, undefined, { rate: 0.75 });
      s.hud.clear("任務完了", "姫、無事に里へ");
      yield* s.pause(1.2);
      s.snap("月夜");
      yield* s.pause(1.6);
      s.sound.play("whistle", 0.4, undefined, { rate: 1, vary: 0 });
      yield* s.pause(1.9);
      yield* s.fade(0, 1.4);
      s.hud.clear(null);
    },
  },
};
