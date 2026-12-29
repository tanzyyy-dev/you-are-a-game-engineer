// 大トリ GOMA 2. A great toad comes, as it was asked to. Then somebody has to go first.
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { lerp, V } from "../acts/kit";
import { saddle } from "../acts/mount";
import { fists } from "../acts/hall";
import { shoulder, stroll } from "./finale-kit";

const { sin, PI } = Math;
/** After you. */
const offer: Part = { bend: 0.34, nod: 0.12, twist: -0.12, lo: 0.95, lu: 0.0, lf: 0.35, li: 0, lr: 0, lh: 0, lb: -0.3, ro: 0.1, ru: -0.5, rf: 0.6, ri: 0.3, rr: 0.3 },
  bow: Part = { bend: 0.66, nod: 0.36, pitch: 0.16, lo: 0.16, lu: -0.9, lf: 0.12, ro: 0.16, ru: -0.9, rf: 0.12, li: 0.2, lr: 0.2, ri: 0.2, rr: 0.2 },
  arms: Part = { ...fists, lo: 0.75, lu: 0.62, lf: 0.3, ro: 0.75, ru: 0.62, rf: 0.3 };
const seated = (s: Stage) => {
  const { ninja, princess: hime, oni } = s.cast;
  shoulder(oni, ninja, -1);
  shoulder(oni, hime, 1);
};
/** It is a large animal, and it means it. */
const nod = (s: Stage, k = 1) => {
  const b = s.cast.toad.p.beast!;
  s.run(
    (function* () {
      b.speed = 11;
      Object.assign(b.want, { head: 0.42 * k, sink: 0.42 * k, pitch: 0.1 * k });
      yield 0.42;
      Object.assign(b.want, { head: 0, sink: 0.06, pitch: 0 });
    })(),
  );
};

export const goma: Gag = {
  job: "finish",
  maker: "GOMA",
  size: 3,
  finale: true,
  outer: ["away.fall", "away.play", "away.talk", "away.last"],
  stills: { 月夜: "お送りします" },
  audio: ["clank", "say_k_you", "say_k_noyou", "say_k_hold", "say_k_weight", "say_k_feather"],
  beats: {
    *"cliff.strike"(s, _play, { with_ }) {
      const { oni, toad, ninja, princess: hime } = s.cast,
        b = toad.p.beast!;
      // On his feet again, dusting himself down. One does not receive guests like this.
      const side = () => fixed([-7.2, 1.75, 3.2], [0.0, 1.45, 3.35], 50, { creep: [0.1, 0, 0] });
      toad.pos.z = 7.1;
      oni.put([0, 1.35], 0);
      s.eye.cut(side());
      oni.layer("quail", null, 9);
      oni.feel("calm", 9);
      oni.play({ ...fists, li: 0.3, lr: 0.3, ri: 0.3, rr: 0.3, lo: 0.2, lu: -0.8, lf: 0.2, ro: 0.2, ru: -0.8, rf: 0.2 }, 0.3);
      b.look = { x: 0, y: -0.2 };
      yield 0.9;
      oni.layer("say", bow, 9);
      yield 0.55;
      oni.layer("say", offer, 9);
      yield* s.speak("k_you", 0.1, oni);
      // From up there.
      ninja.look([0, 1.6, 1.0]);
      hime.look([0, 1.6, 1.0]);
      ninja.feel("calm", 60);
      hime.feel({ ...looks.alert }, 60);
      saddle(toad, ninja, 0.36, 0.2);
      saddle(toad, hime, -0.5, 0);
      Object.assign(b.want, { pitch: 0.06, head: 0.34 });
      Object.assign(b.now, b.want);
      s.eye.cut(with_([-0.7, 0.1, -3.1], [0.3, 0.78, 0], 38, { creep: [0.04, 0, 0.1] }));
      ninja.layer("say", { bend: 0.4, nod: 0.24, ro: 0.75, ru: -0.05, rf: 0.6, ri: 0, rr: 0, rh: 0 }, 9);
      yield* s.speak("k_noyou", 0.15, ninja);
      ninja.layer("say", null, 8);
      // Then the toad may go first. The toad would not dream of it.
      saddle(toad, ninja, 0, 0.12);
      saddle(toad, hime, 0, -0.6);
      ninja.look();
      hime.look();
      hime.feel({ ...looks.smug, open: 0.5 }, 60);
      Object.assign(b.want, { pitch: 0, head: 0 });
      Object.assign(b.now, b.want);
      oni.put([0, 2.2], 0);
      s.eye.cut(side());
      oni.layer("say", { ...offer, bend: 0.1 }, 60);
      yield 0.35;
      nod(s);
      s.sound.play("croak", 0.9, toad.pos, { rate: 0.95 });
      yield 0.75;
      oni.layer("say", bow, 10);
      s.say("k_you", oni);
      yield 0.6;
      oni.layer("say", offer, 10);
      nod(s, 1.1);
      s.sound.play("croak", 0.9, toad.pos, { rate: 1.05 });
      yield 0.65;
      oni.start([[0, 2.6]], { gait: "walk", speed: 1.2 });
      oni.layer("say", bow, 12);
      s.say("k_noyou", ninja);
      yield 0.5;
      oni.layer("say", { bend: 0, nod: 0 }, 12);
      nod(s, 1.2);
      yield 0.5;
      // Everybody at once, and with feeling.
      s.hud.boss("鬼面の武者");
      const toadAt = toad.pos.z;
      oni.start([[0, 3.05]], { gait: "walk", speed: 1.6 });
      b.speed = 9;
      Object.assign(b.want, { head: -0.2, sink: -0.2 });
      yield 0.42;
      s.slow(0.35, 0.5);
      oni.layer("say", { ...bow, bend: 0.8 }, 13);
      b.speed = 16;
      Object.assign(b.want, { head: 0.5, sink: 0.55, pitch: 0.16 });
      yield* s.tween(0.2, (k) => (toad.pos.z = lerp(toadAt, toadAt - 0.55, k)), "in");
      s.sound.play("clank", 0.9, oni.pos, { rate: 0.62, vary: 0 });
      s.sound.play("heavy", 1, oni.pos, { rate: 1.1 });
      s.say("ouch", oni);
      s.hit(0.2, 1);
      s.fx.strike(oni.head(V()).add(V(0, 0.1, 0.3)), V(0, 1, -0.4), 30, 1);
      s.hud.beaten();
      oni.layer("say", null, 40);
      oni.play({ y: -0.4, z: -0.02, pitch: -0.32, bend: 0.02, nod: -0.5, ax: 0.1, bx: 0.1, az: 0.4, bz: 0.36, ap: -0.9, bp: -0.95, lo: 0.75, lu: -0.62, lf: -0.5, ro: 0.75, ru: -0.62, rf: -0.5 }, 0.1);
      s.run(oni.leap([0, 1.9], 0.35, 0.34));
      Object.assign(b.want, { head: 0, sink: 0.1, pitch: 0 });
      s.run(s.tween(0.4, (k) => (toad.pos.z = lerp(toadAt - 0.55, toadAt, k))));
      yield 0.36;
      s.sound.play("heavy", 0.7, oni.pos, { rate: 1.2 });
      s.fx.dust(oni.pos, 8, { spread: 0.7, alpha: 0.4 });
      hime.feel({ ...looks.shock }, 20);
      yield 0.8;
      s.hud.boss(null);
      // It is most terribly sorry.
      nod(s, 0.9);
      s.sound.play("croak", 0.9, toad.pos, { rate: 1.15 });
      yield 0.9;
    },
    // Nobody having gone first, somebody has offered to see them home.
    *"cliff.leave"(s) {
      const { oni, toad, ninja, princess: hime } = s.cast,
        b = toad.p.beast!;
      for (const l of ["say", "quail"]) oni.layer(l, null, 99);
      oni.put([-0.5, 2.6], PI);
      oni.play(arms, 0.01);
      oni.look();
      oni.feel({ ...looks.calm, blush: 0.5 }, 60);
      seated(s);
      toad.put([1.6, 5.7], PI + 0.12);
      saddleless(s);
      b.speed = 9;
      Object.assign(b.want, { sink: 0.08, head: 0, pitch: 0, fly: 0, spread: 0, gape: 0 });
      s.subject = oni;
      s.sound.cue("hope", { now: true });
      s.sound.level(0.9, 0.4);
      ninja.feel({ ...looks.keen, smile: 0.5 }, 60);
      hime.feel({ ...looks.joy }, 60);
      s.eye.cut(fixed([-1.15, 0.75, -2.0], [0.25, 1.85, 4], 50, { creep: [0, 0, -0.1] }));
      yield 0.9;
      ninja.layer("salute", { ro: 0.35, ru: 0.6, rf: 0.45, ri: 0, rr: 1, rh: 1 }, 14);
      s.say("gomen", ninja);
      yield 1.0;
      // Whereupon he bows, forgetting what he has on his shoulders.
      oni.layer("say", { bend: 0.5, nod: 0.2, pitch: 0.1 }, 5);
      nod(s);
      for (const a of [ninja, hime]) a.feel({ ...looks.shock, open: 1.15 }, 20);
      yield 0.6;
      oni.layer("say", null, 6);
      yield 0.5;
      nod(s, 0.8);
      oni.layer("say", { bend: 0.36, nod: 0.2 }, 6);
      yield 0.55;
      oni.layer("say", null, 6);
      yield 0.2;
      yield* s.fade(0, 0.7);
    },

    *"valley.set"(s, play) {
      yield* play();
      yield* s.call("oni");
    },
    *"away.seat"(s, play, { hop }) {
      yield* play();
      const { oni, toad } = s.cast,
        b = toad.p.beast!;
      Object.assign(s.hud.words, { "姫、無事に里へ": "姫、鬼に送られて里へ" });
      oni.shown = true;
      oni.put([0, 0], 0);
      oni.play(arms, 0.01);
      oni.look();
      oni.feel("calm", 60);
      seated(s);
      walk = stroll(s, hop.way, [{ who: oni, ahead: 0, side: 0, over: { ...arms } }], 1.35);
      hop.leap = function* () {
        yield 1;
      };
      const pace = walk;
      s.each.add(() => {
        // It is coming too, at a respectful distance.
        toad.yaw = hop.way(pace.go.u - gap.back / 46, toad.pos);
        if (!busy) Object.assign(b.want, { sink: 0.14 + 0.1 * sin(s.time * 4.4), roll: 0.05 * sin(s.time * 2.2), fly: 0, spread: 0, pitch: 0 });
      });
      s.subject = oni;
    },
    *"away.fall"(s) {
      const { ninja, princess: hime, toad } = s.cast,
        w = walk!;
      gap.back = 6.2;
      w.place(-1.5);
      ninja.feel({ ...looks.strain, open: 0.9 }, 60);
      hime.feel({ ...looks.joy }, 60);
      s.eye.cut(w.view(5.6, -0.5, 0.75, 0, 1.75, 42, { facing: -1, creep: 0.05 }));
      s.run(s.fade(1, 0.3));
      yield 0.9;
      s.say("k_hold", s.cast.oni);
      yield 1.9;
      toad.p.beast!.look = { x: 0.2, y: 0 };
      yield 2.7;
    },
    *"away.play"(s) {
      const w = walk!;
      s.hud.film(false);
      s.hud.goal("姫を里へ送り届けよ");
      s.hud.place(0, "月下の街道");
      w.place(-1.5);
      gap.back = 13;
      s.eye.cut(w.view(6.6, 0.5, 3.3, 4, 1.7, 52));
      yield 0.15;
      s.say("ride", s.cast.princess);
      for (let i = 0; i < 3; i++) {
        s.hud.ask("歩", i ? "一歩" : "鬼・歩み", 0.5);
        yield 0.5;
        s.hud.press(["良し", "見事", "極"][i]);
        s.sound.play("heavy", 0.6, s.cast.oni.pos, { rate: 0.8 + 0.08 * i });
        s.eye.kick(0.25);
        w.go.pace = 2.1;
        yield 0.3;
        w.go.pace = 1.35;
        yield 0.5;
      }
    },
    *"away.talk"(s) {
      const { ninja, princess: hime, oni, toad } = s.cast,
        b = toad.p.beast!,
        w = walk!;
      s.hud.film(true);
      s.hud.goal("");
      seated(s);
      w.place(0.12);
      gap.back = 5.6;
      w.go.pace = 1.0;
      ninja.feel("calm", 60);
      hime.feel({ ...looks.alert, wet: 0.4 }, 60);
      ninja.look();
      s.eye.cut(w.view(3.9, 1.5, 2.2, 0, 2.02, 34, { facing: -1, aside: 0.1 }));
      yield 0.9;
      hime.layer("ask", { side: -0.1, bend: 0.12, nod: 0.12, turn: -0.45, tilt: -0.16 }, 5);
      yield* s.speak("k_weight", 0.75, hime);
      s.eye.cut(w.view(3.3, 0.2, 1.8, 0, 2.12, 34, { facing: -1 }));
      oni.feel({ ...looks.calm, blush: 1 }, 5);
      oni.layer("shy", { nod: 0.16, tilt: 0.12 }, 4);
      yield 0.35;
      yield* s.speak("k_feather", 0.5, oni);
      hime.layer("ask", null, 6);
      hime.look();
      oni.layer("shy", null, 5);
      hime.feel({ ...looks.joy, blush: 0.6 }, 20);
      ninja.feel({ ...looks.joy, blush: 0.3 }, 12);
      s.eye.cut(w.view(5.4, -1.7, 1.5, 0, 1.7, 40, { facing: -1 }));
      s.say("giggle", hime);
      yield 1.5;
      // He looks round. It bows. So does he.
      busy = true;
      oni.layer("round", { turn: 0.7, twist: 0.5 }, 5);
      yield 0.55;
      nod(s, 1);
      s.sound.play("croak", 0.8, toad.pos, { rate: 1.05 });
      yield 0.5;
      oni.layer("round", { turn: 0.4, twist: 0.6, bend: 0.3, nod: 0.3 }, 7);
      for (const a of [ninja, hime]) a.feel({ ...looks.shock }, 24);
      yield 0.6;
      nod(s, 0.8);
      oni.layer("round", null, 7);
      yield 0.75;
      busy = false;
      b.look = { x: 0, y: 0 };
    },
    *"away.last"(s) {
      const { ninja, princess: hime } = s.cast,
        w = walk!;
      for (const a of [ninja, hime]) a.feel("joy", 60);
      seated(s);
      w.place(-1.3);
      w.go.pace = 1.25;
      gap.back = -5.6;
      let climb = 0;
      // The toad has been persuaded to go first after all.
      s.eye.cut((q, t, dt) => {
        w.view(4.4, 0.25, lerp(0.8, 1.2, climb), 6, lerp(2.0, 3.3, climb), lerp(50, 42, climb))(q, t, dt);
      });
      s.run(s.tween(3.4, (k) => (climb = k)));
      yield 2.3;
      s.sound.play("croak", 0.6, s.cast.toad.pos, { rate: 0.8 });
      yield 0.8;
      s.slow(0.25, 4.6);
      yield* s.pause(0.45);
      s.sound.play("drum", 0.9, undefined, { rate: 0.75 });
      s.hud.clear("任務完了", "姫、無事に里へ");
      yield* s.pause(1.2);
      s.snap("月夜");
      yield* s.pause(3.5);
      yield* s.fade(0, 1.4);
      s.hud.clear(null);
    },
  },
};
let walk: ReturnType<typeof stroll> | undefined,
  busy = false;
const gap = { back: 6 };
const saddleless = (s: Stage) => {
  s.cast.toad.p.beast!.look = { x: 0, y: -0.1 };
};
