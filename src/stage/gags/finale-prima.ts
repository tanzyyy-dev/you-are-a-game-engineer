// 大トリ PRIMA 5. The waters part, and there is a stage. One does not go home from a stage.
import * as T from "three";
import type { Actor } from "../actor";
import { fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { lerp, V } from "../acts/kit";
import { Geyser, spray } from "../acts/magic";
import { secs, shower } from "./kit";
import { bow, clappers, draw, Drape, FRONT, house, mie, neat, petals, pitch, TALL, type House } from "./theatre";

const { sin, PI } = Math;
const paperRain = (s: Stage, at: T.Vector3, n: number, floor: number, wide = 2.6) => shower(s, at, n, { size: [0.06, 0.042], colours: [0xe8564a, 0xf6c445, 0xf7efe0, 0x6db48c, 0xf08fae], spread: [wide, 1.2, 1.2], fall: [0.5, 1.0], floor });
const glare = { ...looks.keen, open: 1.3, slant: 0.6, iris: 0.62, brow: -0.6 };
const crowd = (s: Stage, k = 0.7) => s.sound.play("cheer", k, undefined, { vary: 0 });
let set: House | undefined;
/** The two of them on its head, striking an attitude. */
function pose(s: Stage) {
  const { ninja, princess: hime, toad } = s.cast;
  for (const [a, x] of [[ninja, 0.46], [hime, -0.46]] as const) {
    a.halt();
    a.unfollow();
    a.loose = undefined;
    a.up.set(0, 1, 0);
    a.mount = { host: toad, bone: "head", at: new T.Matrix4().makeRotationY(0.12 * Math.sign(x)).setPosition(x, 0.72, 0.42), k: 1 };
    a.play(mie, 0.01);
    a.look();
    a.p.blinks = false;
    a.feel(glare, 60);
  }
}
/** A moon, of the right size for the budget. */
const moon = (s: Stage) => {
  const map = s.paint("paper-moon", 512, 512, (g) => {
      const c = g.createRadialGradient(220, 210, 40, 256, 256, 256);
      c.addColorStop(0, "#fffbe0");
      c.addColorStop(0.8, "#ffe9a0");
      c.addColorStop(1, "#f3c65c");
      g.fillStyle = c;
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = "rgba(205,150,60,.35)";
      for (const [x, y, r] of [[170, 190, 44], [310, 150, 26], [330, 320, 58], [190, 350, 30], [250, 250, 18]]) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      g.strokeStyle = "rgba(150,90,20,.5)";
      g.lineWidth = 10;
      g.beginPath();
      g.arc(256, 256, 249, 0, 7);
      g.stroke();
    }),
    disc = new T.Mesh(new T.CircleGeometry(0.52, 48), s.matter({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.42, side: T.DoubleSide })),
    stick = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.5, 8).translate(0, -1.2, -0.02), s.matter({ color: 0xb08a58 })),
    g = new T.Group();
  g.add(disc, stick);
  return g;
};
/** What is left of an evening under a curtain. */
const lump = (s: Stage) => {
  const g = new T.Group(),
    b = new T.Mesh(new T.SphereGeometry(0.15, 20, 14).scale(1, 1.15, 1), s.matter({ color: 0xf0705f, roughness: 0.35 })),
    white = s.matter({ color: 0xfdf6ea });
  g.add(b);
  for (const r of [0.75, -0.75]) {
    const m = new T.Mesh(new T.BoxGeometry(0.2, 0.05, 0.02), white);
    m.position.set(0, 0.06, 0.15);
    m.rotation.z = r;
    g.add(m);
  }
  return g;
};

type Mark = [who: Actor, x: number, z: number];
const cast = (s: Stage): Mark[] => [[s.cast.guard, -2.25, 2.3], [s.cast.ninja, -0.85, 2.65], [s.cast.princess, 0.55, 2.65], [s.cast.oni, 2.05, 2.2]];
/** Everybody where they ought to be. */
function lineup(s: Stage, h: House) {
  const { toad } = s.cast,
    yaw = h.g.rotation.y;
  for (const [a, x, z] of cast(s)) {
    a.mount = a.loose = undefined;
    a.unfollow();
    a.halt();
    a.shown = true;
    a.put(h.spot(x, z), yaw);
    a.play(neat, 0.01);
    a.look();
    a.p.blinks = true;
    a.feel({ ...looks.calm, smile: 0.6 }, 60);
    for (const l of ["jog", "bow", "act", "carried"]) a.layer(l, null, 99);
  }
  toad.shown = true;
  toad.put(h.spot(0, -0.7), yaw);
  toad.p.root.scale.setScalar(0.86);
  Object.assign(toad.p.beast!.want, { sink: 0.1, fly: 0, pitch: 0, roll: 0, head: 0, gape: 0, puff: 0, lids: 0, spread: 0, grin: 0 });
  Object.assign(toad.p.beast!.now, toad.p.beast!.want);
}
function* bows(s: Stage, hold = 0.9): Script {
  const b = s.cast.toad.p.beast!;
  for (const [a] of cast(s)) a.layer("bow", bow, 8);
  b.speed = 9;
  Object.assign(b.want, { sink: 0.7, head: 0.42, lids: 0.9 });
  s.sound.play("silk", 0.5);
  yield hold;
  for (const [a] of cast(s)) a.layer("bow", null, 8);
  Object.assign(b.want, { sink: 0.1, head: 0, lids: 0 });
}

export const prima: Gag = {
  job: "finish",
  maker: "PRIMA",
  size: 3,
  finale: true,
  outer: ["away.fall", "away.play", "away.talk", "away.last"],
  stills: { 大蝦蟇: "待ってました！", 月夜: "幕" },
  audio: ["blip", "cheer", "clank", "say_d_matte", "say_d_encore", "say_d_yo1"],
  stock: (s) => [house(s).g, moon(s), lump(s), shower(s, V(), 1, { size: [0.06, 0.042], colours: [0xe8564a] })],
  beats: {
    *"cliff.rise"(s, play) {
      yield* play();
      const h = (set = house(s));
      s.cast.toad.root.add(h.g);
      h.g.visible = false;
    },
    // The water divides, as it does for the best people, and there is a curtain behind it.
    *"cliff.sight"(s, _play, { geyser, seal, blade, drop }) {
      const { toad, oni } = s.cast,
        b = toad.p.beast!,
        h = set!;
      drop.v = 0;
      seal.visible = false;
      s.fx.smoke.clear();
      oni.shown = true;
      oni.put([-1.75, 6.3], 0.12);
      oni.play({ li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8, ax: 0.1, bx: 0.1, bend: 0.4, nod: 0.3, pitch: 0.1, lo: 0.4, lu: 0, lf: 0.6, ro: 0.5, ru: -0.3, rf: 0.5 }, 0.01);
      oni.look([0, -14, 13]);
      blade.lie.set(-0.45, -0.6, 0.3).normalize();
      s.sound.level(0.4, 0.3);
      s.subject = oni;
      geyser.root.position.set(-3.6, -18, 15.6);
      geyser.uniforms.uH.value = 14;
      const twin = new Geyser(s, V(4.4, -18, 15.6), 2.5);
      twin.uniforms.uH.value = 14;
      toad.put([0.35, -16, 13.3], PI);
      Object.assign(b.want, { fly: 0, pitch: 0, gape: 0, spread: 0, sink: 0.1, head: -0.05, roll: 0 });
      Object.assign(b.now, b.want);
      pose(s);
      h.g.visible = true;
      h.curtain.k = 1;
      let up_ = 0;
      s.eye.cut((q, t) => {
        q.at.set(-1.2, 1.55 + 0.02 * t, 1.25 + 0.12 * t);
        q.to.set(0.1, lerp(1.7, 2.75, up_), 9.6);
        q.fov = 52;
      });
      s.sound.play("drum", 0.7, undefined, { rate: 0.5 });
      yield 0.5;
      oni.look();
      oni.play({ li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8, ax: 0.1, bx: 0.1, bend: -0.05, nod: -0.25, pitch: -0.05, lo: 0.6, lu: -0.4, lf: 0.3, ro: 0.5, ru: -0.3, rf: 0.5 }, 0.16);
      s.sound.play("splash", 1, V(0, 0, 12), { rate: 0.5 });
      s.sound.play("draught", 1, V(0, 0, 10), { rate: 0.7 });
      spray(s, V(0.4, -1.5, 12), 70, 9, 3.6);
      s.eye.kick(0.6);
      yield* s.tween(1.5, (k) => ((toad.pos.y = lerp(-13, 0.12, k)), (up_ = k)), "soft");
      s.sound.play("heavy", 0.8, V(0, 0, 9), { rate: 0.7 });
      h.knock(0.12);
      // Nobody has explained this to him.
      yield 0.25;
      yield* clappers(s, 9, 0.24, 0.06);
      s.fx.torch = { at: V(0.2, 2.6, 8.6), c: new T.Color(0xffc98a), k: 2.6 };
      s.run(draw(s, h.curtain, 0, 0.75));
      yield 0.6;
      s.sound.play("croak", 0.9, V(0, 2, 9), { rate: 0.7 });
      s.sound.play("clap", 0.9, undefined, { rate: 1.05, vary: 0 });
      s.sound.play("drum", 0.9, undefined, { rate: 0.8, vary: 0 });
      s.say("d_matte");
      crowd(s);
      paperRain(s, V(0.3, 5.2, 10.4), 90, 0.1, 3);
      yield 0.55;
      s.snap("大蝦蟇");
      yield 0.9;
      geyser.root.visible = twin.root.visible = false;
    },
    // She may not move. She may look.
    *"cliff.toad"(s) {
      const { toad, ninja, princess: hime } = s.cast;
      s.subject = hime;
      s.eye.cut((q, t) => {
        q.at.copy(toad.pos).add(V(-0.3 + 0.04 * t, 3.72, -3.75 + 0.06 * t));
        q.to.copy(toad.pos).add(V(0, 3.74, -1.7));
        q.fov = 50;
      });
      yield 0.6;
      hime.look(toad.p.where("head", V(), 0, 0.3, 2.2), 0.35);
      yield 0.55;
      hime.feel({ ...glare, gy: -1, gx: 0, pale: 0.4, mouth: 0.2, iris: 0.5 }, 12);
      yield 0.35;
      yield* s.speak("toad", 0.15, hime);
      s.say("d_yo1");
      s.sound.play("clap", 0.8, undefined, { rate: 1.1, vary: 0 });
      hime.look();
      hime.feel(glare, 30);
      for (const a of [ninja, hime]) a.layer("act", { nod: 0.12, turn: a === ninja ? 0.1 : -0.1, tilt: 0.12 }, 40);
      yield 0.7;
    },
    *"cliff.land"(s, play) {
      const { ninja, princess: hime } = s.cast;
      for (const a of [ninja, hime]) (a.layer("act", null, 99), a.feel("grin", 60), (a.p.blinks = true));
      s.run(s.after(0.34, () => set!.knock(0.3)));
      yield* play();
    },
    // It has only just opened its mouth. But the piece is over, and somebody has let go of a rope.
    *"cliff.strike"(s) {
      const { toad, oni, ninja, princess: hime } = s.cast,
        b = toad.p.beast!,
        h = set!,
        drape = new Drape(s, 7.4, 5.0, 1, { pole: true }),
        z = 1.62;
      drape.long = 0.02;
      drape.root.position.set(toad.pos.x, 0, z);
      drape.root.rotation.y = PI;
      s.add(drape.root);
      s.hud.boss("鬼面の武者");
      oni.put([0, 1.52], 0);
      oni.look();
      s.fx.torch = { at: V(-1.6, 2.2, 0.4), c: new T.Color(0xffc48a), k: 3 };
      s.eye.cut(fixed([-3.4, 1.4, 0.7], [0.1, 1.25, 2.0], 50, { creep: [0.05, 0, 0] }));
      yield 0.45;
      b.speed = 22;
      Object.assign(b.want, { gape: 0.75, head: -0.1, puff: 0.3 });
      yield 0.35;
      s.sound.play("clap", 0.9, undefined, { rate: 1.3, vary: 0 });
      yield 0.42;
      oni.look([0, 6, z]);
      s.sound.play("rope", 0.9, V(0, 4, z), { rate: 1.5 });
      s.sound.play("silk", 1, V(0, 4, z), { rate: 0.6 });
      const top = oni.head(V()).y + 0.3;
      yield* s.tween(0.3, (k) => (drape.long = lerp(0.02, 1 - top / 5, k)), "in");
      s.say("ouch", oni);
      s.sound.play("thud", 1, oni.pos, { rate: 0.8 });
      s.sound.play("clank", 0.6, oni.pos, { rate: 0.8 });
      s.sound.play("heavy", 1, oni.pos, { rate: 0.9 });
      s.hit(0.2, 0.9);
      s.hud.beaten();
      oni.layer("quail", null, 99);
      oni.layer("splat", { squash: -0.22, nod: 0.3, bend: 0.3 }, 80);
      Object.assign(b.want, { gape: 0, puff: 0, head: 0.1 });
      yield 0.2;
      const flat = { at: oni.pos.clone(), q: new T.Quaternion() };
      oni.loose = flat;
      oni.play({ lo: 1.1, lu: -0.1, lf: 0.1, ro: 1.1, ru: -0.1, rf: 0.1, ay: 0.02, by: 0.02, az: -0.1, bz: -0.1, ap: 0.9, bp: 0.9 }, 0.08);
      // Down on his face, and the feet are left outside.
      yield* s.tween(0.24, (k) => {
        flat.at.set(oni.pos.x, 0.24 * k, lerp(1.52, 0.85, k));
        flat.q.setFromAxisAngle(V(1, 0, 0), 1.5 * k);
        drape.long = lerp(1 - top / 5, 0.93, k);
      }, "in");
      s.sound.play("heavy", 1, oni.pos, { rate: 0.7 });
      s.sound.play("tile", 0.6, oni.pos, { rate: 0.8 });
      s.eye.kick(0.7);
      s.fx.dust(V(0, 0.1, z), 18, { spread: 2.6, alpha: 0.35 });
      ninja.shown = hime.shown = false;
      s.hud.boss(null);
      // The house loves it.
      s.eye.cut(fixed([0.5, 1.15, -3.3], [0.0, 1.35, 1.6], 50, { creep: [0, 0, 0.1] }));
      oni.layer("twitch", (t) => ({ ap: 0.9 + 0.35 * sin(t * 26) * Math.max(0, sin(t * 4.2)), bp: 0.9 + 0.3 * sin(t * 23) * Math.max(0, sin(t * 3.4 + 1)) }), 60);
      crowd(s, 0.8);
      petals(s, V(0, 3.4, 0.2), 2.2);
      yield 0.8;
      s.say("d_encore");
      yield 0.5;
      s.snap("幕が、下りる");
      yield 1.1;
      h.curtain.k = 0;
    },
    // Out in front of it, one from either side, to say so.
    *"cliff.leave"(s) {
      const { ninja, princess: hime } = s.cast;
      s.sound.cue("hope", { now: true });
      s.sound.level(0.9, 0.4);
      s.subject = ninja;
      for (const [a, x] of [[ninja, 1], [hime, -1]] as const) {
        a.mount = undefined;
        a.shown = true;
        a.put([x * 3.4, 1.15], PI);
        a.play(neat, 0.01);
        a.look();
        a.feel({ ...looks.keen, smile: 0.5 }, 60);
        a.start([[x * 0.98, 0.35]], { gait: "walk", speed: 2.3 });
      }
      s.eye.cut(fixed([0.0, 1.0, -2.9], [0.0, 0.98, 1.2], 42, { creep: [0, 0, 0.06] }));
      yield () => !ninja.moving && !hime.moving;
      for (const a of [ninja, hime]) a.turn(PI, 14);
      yield 0.35;
      for (const a of [ninja, hime]) a.play(mie, 0.07), a.feel(glare, 40);
      s.sound.play("clap", 0.8, undefined, { rate: 1.2, vary: 0 });
      s.sound.play("drum", 0.7, undefined, { rate: 0.8, vary: 0 });
      yield 0.25;
      yield s.say("gomen", ninja) + 0.1;
      for (const a of [ninja, hime]) (a.play(neat, 0.1), a.layer("bow", bow, 9), a.feel({ ...looks.soft }, 20));
      crowd(s, 0.7);
      yield 1.1;
      yield* s.fade(0, 0.6);
      for (const a of [ninja, hime]) a.layer("bow", null, 99);
    },

    *"valley.set"(s, play) {
      yield* play();
      yield* s.call("oni");
      yield* s.call("guard");
    },
    // They got as far as the next pitch.
    *"away.seat"(s, play, { hop }) {
      yield* play();
      const { oni, guard } = s.cast,
        h = (set = house(s));
      Object.assign(s.hud.words, { 月下の街道: "月下の芝居小屋", "姫、無事に里へ": "姫、まだ里へ帰らず" });
      hop.leap = function* () {
        yield 1;
      };
      pitch(s, h, hop.way);
      s.floor = h.spot(0, 0).y;
      const b = lump(s);
      b.position.set(0.1, 0.62, 0.1);
      oni.p.bones.head.add(b);
      lineup(s, h);
      oni.feel({ ...looks.calm, smile: 0.5 }, 60);
      guard.feel({ ...looks.joy }, 60);
      s.subject = s.cast.princess;
    },
    *"away.fall"(s) {
      const h = set!;
      // The act has already sent the toad down the road.
      lineup(s, h);
      s.eye.cut(h.seen([-2.5, 1.5, 14.5], [0, 2.9, 0], 40, { creep: [0.12, 0, -0.5] }));
      s.run(s.fade(1, 0.35));
      yield 0.5;
      s.say("d_matte");
      yield 0.3;
      yield* clappers(s, 10, 0.26, 0.06);
      for (const [a] of cast(s)) (a.play(mie, 0.01), a.feel(glare, 60), (a.p.blinks = false));
      s.eye.cut(h.seen([0, 1.7, 9.4], [0, 1.95, 0], 43, { creep: [0, 0, -0.14] }));
      yield* draw(s, h.curtain, 0, 0.8);
      s.sound.play("clap", 1, undefined, { rate: 1.05, vary: 0 });
      s.sound.play("croak", 0.7, undefined, { rate: 0.75 });
      crowd(s, 0.8);
      paperRain(s, h.spot(0, FRONT - 0.4, TALL + 0.4), 80, s.floor, 2.6);
      yield 1.05;
      for (const [a] of cast(s)) (a.play(neat, 0.12), (a.p.blinks = true), a.feel({ ...looks.joy }, 20));
      yield 0.3;
      yield* bows(s, 0.95);
      yield 0.3;
      yield* draw(s, h.curtain, 1, 0.75);
    },
    // PLAY, after a fashion: the button is for bowing.
    *"away.play"(s) {
      const h = set!,
        { toad, ninja, princess: hime, oni, guard } = s.cast,
        b = toad.p.beast!,
        yaw = h.g.rotation.y,
        front = h.seen([0, 1.75, 9.0], [0, 1.9, 0], 45);
      s.hud.film(false);
      s.hud.goal("姫を里へ送り届けよ");
      s.hud.place(0, "月下の街道");
      s.eye.cut(front);
      s.say("ride", hime);
      s.hud.ask("跳", "大蝦蟇・跳躍", 0.9);
      yield 0.5;
      yield* draw(s, h.curtain, 0, 0.55);
      // Up it goes. There is a beam.
      s.hud.press("良し");
      b.speed = 16;
      Object.assign(b.want, { sink: 0, fly: 0.55, pitch: -0.1 });
      const y0 = toad.pos.y;
      yield* s.tween(0.2, (k) => (toad.pos.y = y0 + 1.15 * k), "out");
      s.sound.play("thud", 1, toad.pos, { rate: 0.7 });
      s.sound.play("clank", 0.5, toad.pos, { rate: 0.7 });
      s.eye.kick(0.5);
      h.knock(0.5);
      yield* s.tween(0.24, (k) => (toad.pos.y = y0 + 1.15 * (1 - k)), "in");
      Object.assign(b.want, { sink: 0.8, fly: 0, pitch: 0, lids: 0.5 });
      s.sound.play("heavy", 0.7, toad.pos, { rate: 0.7 });
      for (const [a] of cast(s)) a.layer("act", { y: 0.05 }, 40);
      yield 0.1;
      for (const [a] of cast(s)) a.layer("act", null, 14);
      yield 0.35;
      yield* bows(s, 0.6);
      s.run(draw(s, h.curtain, 1, 0.55));
      yield 0.7;

      // Once more? They had sat down.
      s.say("d_encore");
      lineup(s, h);
      const sat: Part = { y: -0.37, pitch: -0.05, bend: 0.2, az: 0.4, bz: 0.4, ap: -0.9, bp: -0.95, lo: 0.3, lu: 0.86, lf: 0.6, li: 0.4, ri: 0.4, ro: 0.4, ru: -0.7, rf: 0.2 };
      oni.pos.copy(h.spot(1.95, 2.45));
      oni.play(sat, 0.01);
      oni.feel("sad", 60);
      hime.put(h.spot(1.12, 2.35), yaw + 1.35);
      hime.play({ lo: 0.1, lu: -0.6, lf: 0.5, ro: 0.2, ru: 0.32, rf: 0.7, ri: 0, rr: 1, rh: 1, bend: 0.16 }, 0.01);
      hime.layer("act", (t) => ({ rf: 0.62 + 0.16 * Math.max(0, sin(t * 9)) }), 60);
      hime.feel({ ...looks.alert, open: 1.1 }, 60);
      hime.look(oni);
      ninja.put(h.spot(-0.75, 2.4), yaw - 0.3);
      ninja.play({ bend: -0.3, nod: -0.4, lo: 0.4, lu: 0.95, lf: 0.2, ro: 0.4, ru: 0.95, rf: 0.2, li: 0.6, ri: 0.6 }, 0.01);
      ninja.feel({ ...looks.shut, mouth: 0.9 }, 60);
      guard.put(h.spot(-2.2, 2.2), yaw + PI - 0.4);
      guard.play({ bend: 0.5, nod: 0.2, ax: 0.1, bx: 0.1, lo: 0.2, lu: -0.4, lf: 0.6, ro: 0.2, ru: -0.4, rf: 0.6, li: 1, ri: 1, lr: 1, rr: 1 }, 0.01);
      guard.layer("act", (t) => ({ twist: 0.3 * sin(t * 7) }), 60);
      Object.assign(b.want, { lids: 1, sink: 0.9 });
      Object.assign(b.now, b.want);
      yield 0.75;
      yield* draw(s, h.curtain, 0, 0.5);
      yield 0.45;
      crowd(s, 0.6);
      // Oh.
      s.sound.play("blip", 0.5);
      for (const [a] of cast(s)) (a.layer("act", null, 60), a.look(s.eye.cam.position.clone()), a.feel({ ...looks.shock, open: 1.3, iris: 0.6 }, 40));
      Object.assign(b.want, { lids: 0 });
      s.hud.ask("礼", "一礼", 0.55, true);
      yield 0.6;
      s.hud.press("見事");
      for (const [a] of cast(s)) {
        a.turn(yaw, 18);
        a.play(neat, 0.08);
        a.look();
        a.feel({ ...looks.joy }, 20);
      }
      s.snap("もう一回", { job: "finish", maker: "PRIMA" });
      yield 0.18;
      yield* bows(s, 0.55);
      s.run(draw(s, h.curtain, 1, 0.45));
      yield 0.6;

      // And again. The toad was facing the other way, and he had very nearly made it to the wings.
      lineup(s, h);
      toad.yaw = yaw + PI;
      ninja.put(h.spot(-2.75, 3.0), yaw - PI / 2);
      guard.put(h.spot(-1.3, 2.2), yaw);
      hime.put(h.spot(-2.05, 3.0), yaw - PI / 2);
      for (const a of [ninja, hime]) {
        a.play({ y: -0.08, bend: 0.3, nod: -0.1, ax: 0.02, az: 0.2, bz: -0.1, bp: 0.4, by: 0.05, lo: 0.3, lu: 0.1, lf: 0.8, ro: 0.3, ru: 0.1, rf: 0.8, li: 0.6, ri: 0.6 }, 0.01);
        a.feel({ ...looks.strain, open: 0.9 }, 60);
      }
      oni.put(h.spot(1.3, 2.4), yaw);
      oni.play(mie, 0.01);
      oni.feel(glare, 60);
      yield 0.15;
      yield* draw(s, h.curtain, 0, 0.42);
      crowd(s, 0.8);
      yield 0.15;
      for (const a of [ninja, hime]) (a.look(s.eye.cam.position.clone()), a.feel({ ...looks.strain, open: 0.9, blush: 0.6, smile: 0.5 }, 30));
      s.hud.ask("礼", "一礼", 0.6, true);
      yield 0.7;
      s.hud.press("極");
      for (const a of [ninja, hime]) (a.turn(yaw, 14), a.play(neat, 0.1), a.look());
      oni.play(neat, 0.1);
      yield 0.2;
      yield* bows(s, 0.6);
      yield* draw(s, h.curtain, 1, 0.45);
    },
    // The moon is indeed very near. He is holding it.
    *"away.talk"(s, _play, { rest }) {
      rest();
      const h = set!,
        { toad, ninja, princess: hime, oni, guard } = s.cast,
        yaw = h.g.rotation.y,
        disc = moon(s);
      lineup(s, h);
      h.curtain.k = 0;
      s.subject = hime;
      toad.shown = false;
      oni.shown = false;
      hime.put(h.spot(0.15, 2.35), yaw + 0.45);
      ninja.put(h.spot(-0.62, 2.4), yaw + 0.2);
      guard.put(h.spot(1.72, 2.6), yaw - 0.3);
      hime.play("demure", 0.01);
      ninja.play("stand", 0.01);
      guard.play({ bend: -0.05, lo: 0.3, lu: 0.35, lf: 0.6, li: 1, lr: 1, lh: 1, ro: 0.3, ru: 0.1, rf: 0.8, ri: 1, rr: 1, rh: 1 }, 0.01);
      guard.feel({ ...looks.strain, open: 0.9 }, 60);
      ninja.feel("calm", 60);
      s.add(disc);
      s.each.add(() => {
        disc.position.copy(h.spot(1.06, 3.0, 1.4 + 0.03 * sin(s.time * 3.1)));
        disc.rotation.set(0, yaw - 0.12, 0.05 * sin(s.time * 2.3), "YXZ");
      });
      hime.feel({ ...looks.alert, wet: 0.5, iris: 1.15 }, 60);
      hime.look(h.spot(1.06, 3.0, 1.4));
      s.eye.cut(h.seen([-0.5, 1.15, 5.7], [0.22, 1.02, 2.4], 34, { creep: [0.05, 0, -0.05] }));
      yield 0.8;
      s.say("close", hime);
      yield 1.3;
      hime.feel({ ...looks.soft, open: 0.9, iris: 1.2, wet: 0.8, blush: 0.4 }, 4);
      ninja.look(h.spot(1.06, 3.0, 1.4));
      yield 1.5;
      ninja.feel({ ...looks.calm, open: 0.7 }, 9);
      ninja.look(guard);
      yield 0.6;
      ninja.shown = false;
      hime.look();
      hime.yaw = yaw - 0.25;
      hime.feel({ ...looks.smug }, 60);
      hime.layer("act", (t) => ({ ro: 0.12, ru: 0.12, rf: 0.72, ri: 0, rr: 1, rh: 1, rb: 0.35 * sin(t * 9) * Math.exp(-t * 0.3), nod: 0.05 * sin(t * 4.5), tilt: 0.06 }), 60);
      s.eye.cut(h.seen([-0.55, 1.0, 4.35], [0.3, 0.92, 2.35], 32, { creep: [0, 0, -0.06], blur: 0.3 }));
      yield 0.35;
      yield* s.speak("next", 0.2, hime);
      hime.layer("act", null, 99);
      ninja.shown = true;
      hime.shown = false;
      ninja.look();
      ninja.yaw = yaw + 0.2;
      ninja.feel({ ...looks.alert }, 60);
      s.eye.cut(h.seen([-0.2, 1.0, 4.4], [-0.78, 0.95, 2.4], 32, { creep: [0, 0, -0.06], blur: 0.3 }));
      yield 0.4;
      ninja.feel({ ...looks.shock, open: 1.15, iris: 0.75 }, 14);
      yield* s.speak("nexttime", 0.1, ninja);
      hime.shown = true;
      s.eye.cut(h.seen([0.1, 1.05, 5.4], [0.15, 1.0, 2.4], 34, { creep: [0, 0, -0.1] }));
      // There is, and it is now.
      s.say("d_encore");
      crowd(s, 0.75);
      yield 0.35;
      for (const a of [ninja, hime]) (a.look(s.eye.cam.position.clone()), a.turn(yaw, 14), a.feel({ ...looks.shock, open: 1.35, iris: 0.6 }, 40));
      yield 0.5;
      yield secs("d_encore") - 1.0;
      yield* clappers(s, 6, 0.12, 0.05);
      disc.visible = false;
    },
    *"away.last"(s, _play, { rest }) {
      rest();
      const h = set!,
        { toad, oni, ninja } = s.cast,
        b = toad.p.beast!;
      lineup(s, h);
      h.curtain.k = 0;
      s.subject = toad;
      s.eye.cut(h.seen([-1.6, 1.3, 11.6], [0, 2.95, 0], 45, { creep: [0.02, 0.02, 0.4] }));
      paperRain(s, h.spot(0, FRONT - 0.2, TALL + 0.2), 130, s.floor, 2.8);
      crowd(s, 0.8);
      s.sound.play("clap", 0.8, undefined, { rate: 1.1, vary: 0 });
      yield 0.4;
      yield* bows(s, 1.3);
      yield 0.5;
      yield* draw(s, h.curtain, 1, 1.1);
      s.sound.play("clap", 1, undefined, { rate: 0.95, vary: 0 });
      s.sound.play("drum", 0.9, undefined, { rate: 0.75 });
      s.hud.clear("任務完了", "姫、無事に里へ");
      yield 1.2;
      s.snap("月夜");
      yield 0.9;
      // That was not the end of it, either.
      Object.assign(b.want, { grin: 1, head: -0.1 });
      for (const [a] of cast(s)) (a.play(mie, 0.01), a.feel(glare, 60));
      s.hud.clear(null);
      oni.pos.copy(h.spot(-1.0, 2.6));
      ninja.pos.copy(h.spot(2.1, 2.3));
      yield* draw(s, h.curtain, 0, 0.7);
      b.wink(0);
      s.sound.play("croak", 0.7, undefined, { rate: 0.8 });
      crowd(s, 0.8);
      yield 1.2;
      yield* s.fade(0, 1.4);
      for (const [a] of cast(s)) a.p.blinks = true;
    },
  },
};
