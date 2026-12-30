// The film as it is delivered when nearly everything was done in a hurry. The same people on the
// same sets, with nobody's habits in it: here it is the ground that is missing. Whoever built this
// world gave a solid surface to one single thing in it, and that is the moon. A test was run, and
// says so: it asks whether a thing happened, never how.
import * as T from "three";
import type { Delivery } from "../../job";
import type { Actor } from "../actor";
import { Bubble } from "../bits";
import { face, fixed, follow, move, type Rig } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import { clip, poses } from "../moves";
import type { Part } from "../puppet";
import type { Place, Stage } from "../stage";
import { asleep } from "../acts/cell";
import { sit } from "../acts/cliff";
import { spears } from "../acts/corridor";
import { bellow, loom } from "../acts/hall";
import { Aim, hold, kindle, lerp, light, R, rise, shut, smoothstep, sword, toss, V } from "../acts/kit";
import * as places from "../acts/places";
import { gothic } from "./kit";

const { sin, cos, exp, PI } = Math;
const UP = V(0, 1, 0);

// --- the test ------------------------------------------------------------------------------------
const TESTS = 6;
/** One more thing that has been seen to happen. */
function passed(s: Stage, n: number, what: string, how: string) {
  const e = s.hud.panel("check", `<u>簡易試験 ${n}/${TESTS}</u><b>${what}</b><i>合格</i><span>${how}</span>`);
  s.sound.play("accept", 0.42, undefined, { vary: 0 });
  s.real.run(s.real.after(2.5, () => e.gone()));
}
/** The same on a photograph. */
const proof = (what: string) => (g: CanvasRenderingContext2D, w: number) => {
  const u = w / 100,
    wide = (what.length + 4.6) * 3 * u + 4 * u;
  g.fillStyle = "rgba(16,20,28,.92)";
  g.fillRect(w - wide - 3 * u, 4 * u, wide, 6.4 * u);
  g.fillStyle = "#4fd483";
  g.fillRect(w - wide - 3 * u, 4 * u, 0.7 * u, 6.4 * u);
  g.textBaseline = "middle";
  g.font = `700 ${3 * u}px ${gothic}`;
  g.fillText("合格", w - 10.2 * u, 7.3 * u);
  g.fillStyle = "#eef2f7";
  g.fillText(what, w - wide - 0.2 * u, 7.3 * u);
};

/** A room on a night that has lost its moon. */
const moonless = (p: Place, k = 0.4): Place => ({
  ...p,
  moon: { ...p.moon, power: p.moon.power * k },
  mood: [(p.mood?.[0] ?? 1) * k, p.mood?.[1] ?? 1, p.mood?.[2] ?? 1],
  sky: typeof p.sky === "object" ? { ...p.sky, moon: [0.12, -0.9, 0.3], glow: 0x223350, stars: 1.5 } : p.sky,
});

// --- the roof ------------------------------------------------------------------------------------
const TOP = 0.115; // the crown of the ridge
/** Flat against something, as seen from behind. */
const splat: Part = { y: 0.03, bend: -0.12, nod: -0.1, ax: 0.16, bx: 0.16, ay: 0.12, by: 0.02, ap: 0.6, bp: 0.6, aw: 0.6, bw: 0.6, lo: 0.8, lu: 0.62, lf: 0.2, li: 0, lr: 0, lh: 0, ro: 0.92, ru: 0.3, rf: 0.2, ri: 0, rr: 0, rh: 0, squash: -0.06 };

function* roof(s: Stage): Script {
  const ninja = s.cast.ninja;
  yield* s.enter(places.roof);
  const sky = s.sky!.uniforms;
  s.hud.film(true);
  s.wind.set(-2.2, 0.3, -1.2);
  s.sound.bed("night", 0.55);
  s.sound.cue("prologue", { now: true });
  s.subject = ninja;
  ninja.put([1.9, 3.4, -4.2], 0);
  /** Out of the dark, onto the ridge, and on. */
  const arrive = function* (): Script {
    ninja.put([1.9, 3.4, -4.2], 0);
    ninja.shown = true;
    ninja.p.snap();
    s.sound.play("whoosh", 0.45, ninja.pos);
    yield* ninja.leap([0, TOP, 2.5], 0.5, 0.62, clip([[0, "leap"], [0.3, "tuck", "in"], [0.52, "fall", "out"], [0.62, "land", "in"]]));
    yield* s.tween(0.34, (k) => (ninja.pos.y = TOP - 2.6 * k), "line");
    ninja.shown = false;
  };
  // So far this is the film that was ordered.
  s.eye.cut(move([[2.7, 1.3, -4.4], [-4.4, 9.4, 20], 46], [[1.45, 0.72, -1.7], [-1.7, 2.65, 9], 44], 4.4));
  yield* rise(s, 1.5);
  yield 2.0;
  yield* arrive();
  yield 0.75;
  s.sound.play("clap", 0.6);
  s.hud.title("忍、参る。", "からくり屋敷　姫救出の巻");
  yield 3.4;
  yield* arrive();
  yield 0.6;
  passed(s, 1, "屋根に降り立つ", "接地　0.02 秒");
  yield 2.3;

  // His face, with the moon on it: it is all there but for the face.
  s.sound.play("whoosh", 0.45);
  ninja.put([0, TOP - 0.93, 2.5], -0.2);
  ninja.shown = true;
  ninja.play({ ...poses.stand, lo: 0.2, ro: 0.2 }, 0.01);
  ninja.p.snap();
  ninja.feel("calm", 60);
  ninja.look([-0.7, 0.8, 9]);
  const high: Rig = fixed([-0.62, 1.3, 4.25], [0.02, 1.32, 2.5], 27, { blur: 0.12 });
  s.eye.cut(high);
  yield 0.8;
  s.say("vow", ninja);
  yield 1.45;
  s.eye.glide(fixed([-0.56, 0.62, 4.2], [0.02, 0.4, 2.5], 27, { blur: 0.2, creep: [0.02, 0, -0.05] }), 0.5);
  ninja.feel("keen", 9);
  yield 2.5;

  // Hand the player the reins.
  s.hud.film(false);
  s.hud.place(0, "{場所の名前}");
  s.hud.goal("TODO：かっこいい目標を書く");
  const low = TOP - 0.8;
  ninja.put([0, low, 2.5], 0);
  ninja.look();
  s.eye.cut(follow(ninja, { back: 3.0, up: 1.75, side: 0.42, look: 1.28, ahead: 3.0, fov: 50, yaw: 0, lag: 10 }));
  s.sound.play("silk", 0.6, ninja.pos);
  ninja.start([[0, low, 12], [0, low, 27.2]], { gait: "dash", speed: 5.4, acc: 16, stop: false });
  yield () => ninja.pos.z > 11.2;
  s.lens.rush = 0.16;
  s.eye.cut((q, t) => {
    q.at.set(0.85 - 0.3 * t, 0.4 + TOP, ninja.pos.z + 2.7 - 0.25 * t);
    q.to.set(0.02, 0.42 + TOP, ninja.pos.z);
    q.fov = 42;
    q.roll = -0.05;
  });
  yield () => ninja.pos.z > 18.8;
  s.lens.rush = 0;
  s.eye.cut(follow(ninja, { back: 2.7, up: 1.6, side: -0.5, look: 1.4, ahead: 3.2, fov: 54, yaw: 0, lag: 12 }));
  yield () => ninja.pos.z > 23.0;
  s.hud.ask("跳", "月へ跳ぶ", 0.72);
  yield () => ninja.pos.z > 26.9;
  s.hud.press("極");
  s.sound.play("tile", 0.6, ninja.pos, { rate: 1.4 });
  yield* ninja.leap([0, 1.36, 29.35], 0.25, 0.26, clip([[0, "leap"], [0.26, "tuck"]]));
  s.sound.play("gust", 0.7);
  s.hud.film(true);

  // To the moon, as the button said.
  const m = V(-0.27, 0.3, 0.92).normalize(),
    r = V().crossVectors(UP, m).normalize(),
    eye = V(2, 2.6, 36),
    az = Math.atan2(m.x, m.z),
    el = Math.asin(m.y);
  /** So far away, to the right, up: as the lens sees it. */
  const at = (far: number, x: number, y: number) => eye.clone().addScaledVector(m, far).addScaledVector(r, x).add(V(0, y, 0));
  s.place = { ...places.roof, fill: 0.16, lift: 0.02 };
  s.eye.cut((q) => {
    q.at.copy(eye);
    q.to.copy(eye).add(m);
    q.fov = 29;
  });
  s.wind.copy(r).multiplyScalar(5);
  ninja.put(at(4.2, 2.6, -2.2), az);
  ninja.play(clip([[0, "leap"], [0.4, "tuck"], [0.8, { ...poses.leap, spin: PI * 2 }, "line"], [1.05, { ...splat, spin: PI * 2 }]]), 0.02);
  s.sound.play("drum", 0.7);
  const FAR = 22;
  s.run(ninja.leap(at(FAR, -0.75, 0.35), 2.4, 1.05));
  yield 0.42;
  const slow = s.slow(0.16, 2);
  yield* s.pause(1.3);
  slow.until = 0;
  yield () => !ninja.moving;
  // It has a surface.
  s.sound.cue(undefined, { now: true, out: 0.05 });
  s.sound.play("thud", 1, undefined, { rate: 0.9 });
  s.sound.play("clap", 0.9, undefined, { rate: 0.7 });
  s.sound.play("bell", 0.35, undefined, { rate: 0.6 });
  s.hit(0.12, 0.45);
  ninja.play(splat, 0.01);
  ninja.p.snap();
  s.wind.set(0, 0, 0);
  const stuck = ninja.pos.clone().sub(eye),
    lie = V();
  /** The moon stands this much lower than it should, and whoever is on it goes along. */
  const hang = (down: number, side = 0) => {
    const e = el - down,
      a = az + side;
    sky.uMoon.value.set(cos(e) * sin(a), sin(e), cos(e) * cos(a));
    lie.copy(stuck).applyAxisAngle(r, down).applyAxisAngle(UP, side);
    ninja.pos.copy(eye).add(lie);
  };
  const since = s.time;
  yield* s.tween(0.9, () => {
    const t = s.time - since;
    hang(0.012 * exp(-t * 5) * sin(t * 46), 0.008 * exp(-t * 5) * sin(t * 37));
  }, "line");
  s.snap("月に到達", undefined, proof("月へ跳ぶ"));
  yield 0.5;
  // And nothing behind it to hold it up.
  s.sound.play("creak", 0.9, undefined, { rate: 0.6 });
  yield* s.tween(0.22, (k) => hang(0.026 * k, 0.01 * k), "over");
  yield 0.75;
  s.sound.play("creak", 0.8, undefined, { rate: 0.8 });
  s.sound.play("whoosh", 0.7, undefined, { rate: 0.4 });
  const glow = sky.uGlow.value.clone(),
    horizon = sky.uLow.value.clone(),
    mood = s.glow.uniforms.uMood.value;
  yield* s.tween(1.0, (k) => {
    hang(0.026 + 0.85 * k, 0.01 + 0.03 * k);
    const n = 1 - smoothstep(k, 0.4, 1);
    sky.uGlow.value.copy(glow).multiplyScalar(0.12 + 0.88 * n);
    sky.uLow.value.copy(horizon).multiplyScalar(0.42 + 0.58 * n);
    mood.x = 0.4 + 0.85 * n;
  }, "in");
  ninja.shown = false;
  sky.uMoon.value.set(0.1, -1, 0.1).normalize();
  yield 0.55;
  s.sound.play("heavy", 1, undefined, { rate: 0.45 });
  s.sound.play("splash", 0.8, undefined, { rate: 0.6 });
  s.eye.kick(1);
  yield 1.1;
  passed(s, 2, "月へ跳ぶ", "到達");
  yield 2.3;
  yield* shut(s);
}

// --- the cell ------------------------------------------------------------------------------------
function* cell(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("guard");
  const guard = s.cast.guard;
  yield* s.enter(moonless(places.cell, 0.6));
  s.fetch("corridor");
  s.hud.film(true);
  s.sound.bed("night", 0.35);
  s.sound.bed("flame", 0.4);

  // --- he is asleep, as ordered
  guard.put([1.16, 0.05, 2.9], PI);
  guard.shown = true;
  guard.feel("sleep", 40);
  guard.play(asleep);
  guard.p.blinks = false;
  hold(guard, "L", s.props.make("staff"), { slide: 0.12 });
  hold(guard, "R", s.props.make("dango"), { slide: 0.05, size: 1.25 });
  const bubble = new Bubble();
  guard.p.bones.head.add(bubble.mesh);
  let breath = 0,
    dreams = true;
  guard.layer("breath", () => (dreams ? { bend: asleep.bend - 0.05 * sin(breath), nod: asleep.nod + 0.05 * sin(breath - 0.4) } : {}), 40);
  s.each.add((dt) => {
    bubble.uniforms.uTime.value = s.time;
    const was = breath;
    if (dreams) breath += dt * 2.05;
    const k = dreams ? 0.03 + 0.05 * (0.5 + 0.5 * sin(breath - 0.9)) : 1e-4;
    bubble.mesh.scale.setScalar(k);
    bubble.mesh.position.set(0.045 + k * 0.55, 0.165 + k * 0.2, 0.335 + k * 0.72);
    if (dreams && Math.floor((breath + 0.6) / 6.283) !== Math.floor((was + 0.6) / 6.283)) s.sound.play("snore", 0.5, guard.pos, { vary: 0.06 });
  });

  // --- whoever has fallen out of the bottom comes in again at the top
  const HIGH = 4.6,
    LOW = -2.6,
    X = 0.5,
    Z = 6.35;
  const drop = { on: false, both: false, k: 0, rate: 1, n: 0 };
  s.each.add((dt) => {
    let gust = 0;
    if (drop.on) {
      drop.k += dt * drop.rate;
      if (drop.k >= 1) {
        drop.k -= 1;
        drop.n++;
        s.sound.play("whoosh", 0.42, V(X, 1, Z), { rate: 0.9 + 0.25 * drop.rate, vary: 0.04 });
      }
      const y = lerp(HIGH, LOW, drop.k);
      ninja.pos.set(X, y, Z);
      if (drop.both) hime.pos.set(X - 0.62, y - 0.05, Z + 0.1);
      gust = exp(-((y - 1) ** 2) / 1.2);
    }
    ninja.shown = drop.on;
    s.wind.set(-5 * gust, drop.both ? 26 : 13 * gust, 0);
    s.fx.torch!.k = drop.both ? 1.5 : 0.5;
  });
  s.fx.torch = { at: V(-0.6, 2.5, 7.6), c: new T.Color(0x86a6f0), k: 0.5 };
  /** Once past her. */
  const once = function* (rate: number): Script {
    Object.assign(drop, { on: true, k: 0, rate });
    s.sound.play("whoosh", 0.5, V(X, 1, Z), { rate: 1.1 });
    const n = drop.n;
    yield () => drop.n > n;
    drop.on = false;
  };

  hime.put([-0.6, 5.65], 0.32);
  hime.shown = true;
  hime.play("clutch");
  hime.feel("sad");
  hime.look([0.6, 0.6, 9]);
  ninja.put([X, HIGH, Z], -0.95);
  ninja.play({ ...poses.kneel, nod: 0.05 }, 0.01);
  ninja.feel("calm", 60);
  s.subject = hime;
  s.eye.cut(fixed([-0.04, 1.12, 7.98], [-0.06, 0.98, 5.4], 58, { creep: [0, 0, -0.03] }));
  yield* rise(s, 0.6);
  s.hud.place(1, "{場所の名前}");
  yield 1.7;
  yield* once(1.35);
  hime.look([X, 0, Z]);
  hime.feel("alert", 30);
  hime.play({ ...poses.clutch, bend: 0.26 }, 0.1);
  yield 1.05;
  hime.look(ninja);
  yield* once(1.35);
  hime.look([X, -0.2, Z]);
  yield 0.45;
  yield* s.speak("whoisit", 0.25, hime);

  // --- he has manners, whatever else he may lack
  Object.assign(drop, { on: true, k: 0, rate: 0.92 });
  hime.look(ninja);
  s.say("arrived", ninja);
  yield () => drop.n >= 4;
  s.eye.cut(face(hime, [-0.15, 0.02, 1.7], 32, { yaw: 0.6, blur: 0.25, aim: [0, -0.04, 0] }));
  hime.feel({ ...looks.alert, open: 1.05 }, 9);
  yield () => drop.n >= 6;
  hime.feel({ ...looks.keen, open: 0.9, tilt: 0.5 }, 9);
  yield () => drop.n >= 7 && drop.k > 0.5;

  // --- PLAY: a hand, if it can be caught
  s.hud.film(false);
  s.hud.goal("TODO：同上");
  s.eye.cut(fixed([-0.04, 1.12, 7.98], [-0.06, 0.98, 5.4], 56));
  hime.play({ ...poses.stand, bend: 0.1, lo: 0.25, lu: 0.0, lf: 0.94, li: 0.1, lr: 0.1, ro: 0.3, ru: -0.5, rf: 0.3, az: 0.05 }, 0.14);
  hime.feel("keen", 9);
  yield () => drop.n >= 8;
  const wait = 1.5 / drop.rate;
  s.hud.ask("手", "手を取る", wait);
  yield wait;
  s.hud.press("良し");
  s.sound.play("silk", 0.8, hime.pos, { rate: 1.3 });
  s.eye.kick(0.25);
  drop.both = true;
  hime.play({ ...poses.fall, lo: 0.8, lu: 0.75, ro: 0.8, ru: 0.75 }, 0.05);
  hime.feel("shock", 60);
  hime.look();
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  s.say("eek", hime);
  yield 1.9;
  s.snap("合流", undefined, proof("姫と合流する"));
  yield 0.35;

  // --- in the meantime
  s.hud.film(true);
  s.subject = guard;
  hime.play("demure", 0.2);
  hime.feel("calm", 9);
  drop.rate = 1.05;
  s.eye.cut(fixed([0.0, 0.92, 0.55], [0.62, 0.92, 4], 46, { creep: [0.02, 0, 0.03] }));
  yield 0.7;
  s.say("follow", ninja);
  yield 2.0;
  passed(s, 3, "姫と合流する", "距離　0.0 m");
  yield 2.3;
  // Falling is falling: nobody has thought of an end to it.
  yield* s.tween(1.7, (k) => (drop.rate = 1.05 + 4.2 * k), "in");
  s.sound.play("whoosh", 0.8, V(X, 1, Z), { rate: 1.7 });
  s.sound.play("poof", 0.4, V(X, 1, Z));
  drop.on = false;
  hime.shown = false;
  hands.to = hands.k = 0;
  yield 0.75;
  s.sound.play("pop", 0.8, guard.pos);
  dreams = false;
  guard.play({ ...asleep, nod: 0.05, bend: 0.12, tilt: 0, turn: 0.5 }, 0.08);
  guard.feel({ ...looks.calm, open: 0.6, iris: 0.85, brow: 0.5 }, 30);
  yield 0.9;
  yield* s.speak("cat", 0.1, guard);
  guard.feel({ ...looks.sleep, mouth: 0.25 }, 5);
  guard.play(asleep, 0.3);
  dreams = true;
  yield 0.9;
  yield* shut(s);
  guard.p.blinks = true;
}

// --- the corridor --------------------------------------------------------------------------------
const CEILING = 2.98;
function* corridor(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.enter(moonless(places.corridor, 0.8));
  s.fetch("hall");
  s.soon("oni");
  const trap = spears(s),
    { endA0, endA1 } = s.node;
  endA0.rotation.y = 1.25;
  endA1.rotation.y = -1.25;
  s.sound.bed("hall", 0.5);
  s.sound.cue("explore", { in: 1 });
  /** The right way up is whatever the last person said it was. */
  const overhead = (x: number, z: number, yaw = 0) => {
    hime.put([x, CEILING, z], yaw);
    hime.up.set(0, -1, 0);
    s.floor = -50;
  };
  ninja.put([0.36, -0.9], 0);
  overhead(-0.34, -0.7);
  ninja.shown = hime.shown = true;
  ninja.feel("keen", 60);
  hime.feel("calm", 60);
  s.subject = ninja;
  s.hud.film(false);
  s.eye.cut((q, t) => {
    q.at.set(0.12, 1.52, ninja.pos.z + 3.3 - 0.05 * t);
    q.to.set(0.0, 1.5, ninja.pos.z);
    q.fov = 56;
  });
  ninja.start([[0.36, 2.4], [0.3, 4.4]], { gait: "sneak", speed: 0.98, from: 0.9 });
  hime.start([[-0.34, CEILING, 2.6], [-0.3, CEILING, 4.55]], { gait: "tiptoe", speed: 0.98, from: 0.9 });
  yield* rise(s, 0.4);
  s.hud.place(2, "{場所の名前}");
  s.hud.goal("TODO：同上");
  yield 2.6;
  passed(s, 4, "二人で廊下を歩く", "足　四本とも接地");
  yield () => !ninja.moving && !hime.moving;

  // --- he is always so considerate
  s.hud.film(true);
  ninja.turn(-0.35, 7);
  hime.turn(0.35, 7);
  ninja.look(hime, 0.62);
  hime.look(ninja, 0.62);
  ninja.play("stand", 0.1);
  hime.play("demure", 0.1);
  s.eye.cut(fixed([0.05, 1.5, 6.9], [0.0, 1.5, 4.5], 46, { creep: [0, 0, -0.04], blur: 0.1 }));
  yield 0.55;
  ninja.feel("soft", 8);
  s.snap("足元", undefined, proof("足元に注意"));
  yield* s.speak("step", 0.15, ninja);
  hime.layer("nod", (t) => ({ nod: 0.3 * Math.max(0, sin(t * 9)) * (t < 0.75 ? 1 : 0) }), 20);
  yield 1.0;
  hime.layer("nod", null);

  // --- PLAY: a pebble will do
  const EDGE = 9.4;
  ninja.put([0.32, EDGE], 0);
  overhead(-0.36, EDGE - 0.3);
  ninja.look();
  hime.look();
  ninja.play("halt", 0.05);
  ninja.feel("alert", 40);
  hime.play("clutch", 0.05);
  s.sound.cue(undefined, { now: true, out: 0.3 });
  s.sound.play("drum", 0.55, undefined, { rate: 1.25 });
  s.sound.play("sense", 0.7);
  const facing = fixed([0.08, 1.5, EDGE + 3.0], [0, 1.5, EDGE], 58, { creep: [0, 0, -0.03] });
  s.eye.cut(facing);
  yield 0.4;
  s.say("wait", ninja);
  ninja.look([0, 0, EDGE + 3]);
  yield 1.1;
  hime.look([0, 0, EDGE + 2.6]);
  hime.feel("alert", 12);
  yield 3.0;
  s.hud.film(false);
  ninja.play("aim", 0.12);
  s.hud.tool("stone");
  const behind = fixed([0.0, 1.5, EDGE - 2.3], [0.0, 1.32, EDGE + 2], 64);
  s.eye.cut(behind);
  const aim = new Aim(V(0.1, 1.02, EDGE + 0.2), V(0.05, 0, 12.8), 0.55);
  s.add(aim.root);
  s.each.add((dt) => aim.update(dt));
  aim.to = 1;
  s.hud.ask("石", "小石を投げる", 0.95);
  yield 1.0;
  s.hud.press();
  s.hud.use("stone");
  aim.to = 0;
  ninja.play(clip([[0, "aim"], [0.1, "cast", "snap"], [0.55, "cast"], [0.95, "ready"]]), 0.03);
  yield 0.07;
  const stone = s.props.make("stone");
  stone.scale.setScalar(2.1);
  s.add(stone);
  s.sound.play("whoosh", 0.28, ninja.pos, { rate: 1.6 });
  yield* toss(s, stone, V(0.1, 1.0, EDGE + 0.35), V(0.05, 0.03, 12.8), 0.5, 0.6);
  // Every time a little higher than the last.
  ninja.look();
  const p = V(0.05, 0.03, 12.8);
  for (const [h, d] of [[0.2, 0.34], [0.55, 0.28], [1.25, 0.22]] as const) {
    s.sound.play("pebble", 0.7, p, { rate: 0.9 + h * 0.2 });
    const to = V(p.x, 0.03, p.z + d);
    yield* toss(s, stone, p, to, h, 2 * Math.sqrt((2 * h) / 9.8), 5);
    p.copy(to);
  }
  const ball = { at: p.clone(), v: V(3.4, 9, -4), told: 0, on: true },
    walls = [V(-1.32, 0.04, EDGE + 0.75), V(1.32, 2.86, EDGE + 4.4)],
    tail = s.fx.arc(0xffe2a8, 1.9, 0.17),
    side = V();
  s.each.add((dt) => {
    if (!ball.on || !dt) return;
    const steps = 6,
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      ball.at.addScaledVector(ball.v, h);
      for (const a of ["x", "y", "z"] as const) {
        const w = ball.at[a] < walls[0][a] ? walls[0][a] : ball.at[a] > walls[1][a] ? walls[1][a] : undefined;
        if (w === undefined) continue;
        ball.at[a] = w;
        // It gives back more than it was given.
        ball.v[a] *= -1.16;
        ball.v.x += R(-1.2, 1.2);
        ball.v.clampLength(0, 34);
        s.fx.sparks.emit(ball.at, V(R(-1, 1), R(-1, 1), R(-1, 1)), { life: 0.18, w: 0.008, power: 3 });
        if (s.time - ball.told < 0.05) continue;
        ball.told = s.time;
        s.sound.play("pebble", 0.5, ball.at, { rate: 0.9 + 0.03 * ball.v.length(), vary: 0.1 });
      }
      side.copy(s.eye.cam.position).sub(ball.at).cross(ball.v).setLength(0.035);
      tail.add(ball.at.clone().add(side), ball.at.clone().sub(side), 0.9);
    }
    stone.position.copy(ball.at);
    stone.rotation.x += dt * 20;
  });
  const watch = { look: ball.at.clone() };
  s.each.add(() => watch.look.copy(ball.at));
  ninja.watch = hime.watch = watch.look;
  s.hud.film(true);
  hime.feel("alert", 20);
  yield 0.9;
  s.eye.cut(facing);
  walls[0].z = EDGE + 0.6;
  walls[1].z = EDGE + 2.3;
  ninja.play("stand", 0.1);
  yield 1.9;

  // --- the trap has seen it too
  walls[1].z = EDGE + 6;
  const over: Rig = fixed([-0.95, 1.42, EDGE + 0.55], [0.22, 1.3, EDGE + 4], 64, { creep: [0, 0, -0.04] });
  s.eye.cut(over);
  yield 0.35;
  s.sound.play("burst", 1, V(0, 0, 13), { vary: 0.02 });
  s.sound.play("spears", 0.9, V(0, 0, 12.4));
  trap.burst(V(-0.95, 1.42, EDGE + 0.55), []);
  s.eye.kick(0.9);
  for (const a of [ninja, hime]) {
    a.watch = undefined;
    a.play("startle", 0.03);
    a.feel("shock", 60);
  }
  yield 1.0;
  // Out of the floor they come, and out through the roof they go.
  s.sound.play("creak", 0.6, V(0, 0, 13), { rate: 1.4 });
  yield 0.35;
  s.sound.play("whoosh", 1, V(0, 1, 13), { rate: 0.55 });
  s.sound.play("spears", 0.7, V(0, 3, 13), { rate: 0.7 });
  yield* s.tween(0.75, (k) => (trap.poles.root.position.y = 9 * k), "in");
  trap.poles.root.visible = false;
  ball.v.set(0, 6, 34);
  walls[1].z = 60;
  walls[1].y = 40;
  yield 0.7;
  ball.on = false;
  stone.visible = false;
  // Which leaves the two of them, and a floor with nothing the matter with it.
  s.eye.cut(facing);
  for (const a of [ninja, hime]) a.look([0, 3.4, EDGE + 3.2]);
  yield 0.8;
  for (const a of [ninja, hime]) {
    a.play("stand", 0.2);
    a.feel("calm", 9);
  }
  ninja.look(hime, 0.62);
  hime.look(ninja, 0.62);
  yield 0.5;
  passed(s, 5, "罠を越える", "罠のほうが　先に出発");
  yield 2.0;
  yield* shut(s);
  s.fx.drop(tail);
}

// --- the hall ------------------------------------------------------------------------------------
/** What fraction of an ogre there is. Somebody wrote centimetres. */
const K = 0.088;
function* hall(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("oni");
  const oni = s.cast.oni,
    place = moonless(places.hall, 0.4);
  yield* s.enter(place);
  s.fetch("cliff");
  s.eye.box = undefined;
  const mood = s.glow.uniforms.uMood.value,
    dawn = s.glow.uniforms.uDawn.value,
    lights: [number, number, number][] = [];
  for (let z = 4; z <= 24; z += 4) lights.push([-2.75, 1.68, z], [2.75, 1.68, z]);
  lights.push([-1.75, 1.93, 21.9], [1.75, 1.93, 21.9]);
  const flames = kindle(s, lights, 0.15, 0),
    lit = (k: number) => {
      s.shine(lerp(0.07, 1, k));
      s.place = { ...place, fill: lerp(0.55, place.fill ?? 2, k), lift: lerp(0.035, 0.1, k) };
    };
  let day = 0;
  /** One pair of candles, and all the drums that go with it. */
  const pair = (z: number, k: number) => {
    for (const f of flames) if (Math.abs(f.at.z - z) < 1.5) f.on = 1;
    s.sound.play("ignite", 0.9, V(0, 1.6, z), { vary: 0.08 });
    s.sound.play("drum", 0.3 + 0.5 * k, undefined, { rate: 0.9 });
    s.fx.flash(V(0, 2.2, z), 0xffa040, 3.4, 5);
    const from = day,
      d0 = dawn.x;
    day = k;
    s.run(s.tween(0.35, (q) => ((dawn.x = lerp(d0, z + 2.6, q)), lit(lerp(from, k, q)))));
  };
  dawn.set(-4, 1.5);
  mood.x = 0.5;
  lit(0);
  s.hud.film(true);
  s.sound.bed("hall", 0.9);
  const HERE = 13.4, // he
    THERE = 11.3; // they
  ninja.put([0.62, THERE], 0);
  hime.put([-0.6, THERE - 0.12], 0);
  ninja.shown = hime.shown = true;
  ninja.play("ready");
  hime.play("clutch");
  ninja.feel("keen", 60);
  hime.feel("fear", 60);
  s.subject = ninja;
  const size = { x: 1, y: 1 };
  const scale = () => oni.p.root.scale.set(K * size.x, K * size.y, K * size.x);
  oni.onStep = () => {};
  oni.put([0, HERE], PI);
  oni.play(loom, 0.001);
  oni.look([0, 0.3, THERE]);
  oni.shown = true;
  scale();
  const blade = sword(s, oni, 1.5 * K);
  blade.both = 0;
  blade.lie.set(-0.45, 0.85, 0.1).normalize();
  s.each.add(scale);

  // --- the entrance is as good as it ever was
  s.eye.cut(move([[0, 1.18, 9.0], [0, 1.5, 21], 42], [[0, 1.05, 12.6], [0, 1.6, 21], 34], 3.0));
  yield* rise(s, 0.3);
  yield 0.2;
  for (const [z, k] of [[4, 0.1], [8, 0.25], [12, 0.45], [16, 0.65], [20, 0.85]] as const) {
    pair(z, k);
    yield 0.36;
  }
  pair(24, 1);
  s.sound.play("drum", 1, undefined, { rate: 0.7 });
  s.sound.cue("duel", { now: true });
  s.sound.level(0.6, 0.1);
  s.sound.bed("flame", 0.35);
  yield 0.8;
  // From as near as the lens will go.
  s.subject = oni;
  s.eye.cut(fixed([0.13, 0.09, HERE - 0.26], [0.02, 0.13, HERE], 44, { creep: [-0.008, 0, 0], blur: 0.1 }));
  s.sound.play("armor", 0.9, undefined, { rate: 0.7 });
  yield 0.25;
  s.say("none", oni);
  yield 1.35;
  s.hud.boss("鬼面の武者");
  s.sound.play("heavy", 0.8, undefined, { rate: 0.8 });
  s.eye.cut(fixed([0.035, 0.115, HERE - 0.27], [0, 0.195, HERE - 0.02], 36, { creep: [0, 0.001, 0.008] }));
  yield 2.7;
  // And then from a little further away.
  const near = V(0.035, 0.12, HERE - 0.24),
    far = V(0.06, 1.72, THERE - 2.5);
  s.eye.cut((q, t) => {
    const k = smoothstep(t, 0.05, 2.7),
      d = (HERE - near.z) * ((HERE - far.z) / (HERE - near.z)) ** k; // every moment so many times as far
    const u = (d - (HERE - near.z)) / (near.z - far.z);
    q.at.set(lerp(near.x, far.x, u), lerp(near.y, far.y, u ** 0.8), HERE - d);
    q.to.set(0, lerp(0.17, 0.72, u), HERE - 0.02);
    q.fov = lerp(36, 52, k);
  });
  s.subject = ninja;
  yield 3.4;
  // They can hear him perfectly well.
  hime.feel("alert", 9);
  const about = (a: Actor, x: number, y: number) => a.look([x, y, THERE + 4]);
  about(ninja, -3, 2.4);
  about(hime, 3, 2.8);
  yield 0.75;
  about(ninja, 2.5, 3.4);
  about(hime, -2.5, 1.6);
  yield 0.8;
  s.eye.cut(fixed([0.1, 1.05, THERE + 2.5], [0, 1.0, THERE], 40, { creep: [0, 0, -0.03], blur: 0.1 }));
  ninja.look();
  hime.look();
  ninja.play("stand", 0.12);
  hime.play("demure", 0.12);
  yield 0.35;
  ninja.look(hime);
  hime.look(ninja);
  ninja.feel("calm", 9);
  hime.feel("calm", 9);
  yield 0.75;
  hime.layer("shrug", (t) => ({ tilt: 0.2 * smoothstep(t, 0, 0.25), lo: 0.1 }), 12);
  yield 0.7;
  hime.layer("shrug", null, 8);

  // --- PLAY: the decisive battle
  s.hud.film(false);
  s.hud.place(5, "{場所の名前}");
  s.hud.goal("TODO：同上");
  s.sound.cue("blade", { now: true });
  s.sound.level(1, 0.1);
  ninja.look();
  hime.look();
  ninja.put([0.46, HERE - 1.5], 0);
  hime.put([-0.09, HERE - 2.6], 0); // so that her left foot comes down where he stands
  hime.play("stand", 0.01);
  oni.play(bellow, 0.1);
  blade.lie.set(-0.5, 0.86, 0.05).normalize();
  oni.look([0, 1.2, HERE - 1.4]);
  s.subject = oni;
  s.eye.cut(fixed([-0.2, 0.13, HERE + 0.62], [0.06, 0.34, HERE - 1.2], 58, { creep: [0, 0, 0.01] }));
  yield 0.3;
  s.say("roar", oni);
  ninja.start([[0.46, HERE + 1.6]], { gait: "walk", speed: 1.0, from: 0.7 });
  yield 0.95;
  hime.start([[-0.09, HERE - 0.4]], { gait: "walk", speed: 1.45, from: 0.8 });
  yield () => ninja.pos.z > HERE - 0.1;
  s.eye.kick(0.2);
  oni.look([0.46, 0.5, HERE + 1]);
  s.run(s.tween(0.2, (k) => (oni.pos.y = 0.03 * sin(PI * k)), "line"));
  yield () => !hime.moving;
  // A shadow falls on him.
  oni.look(hime);
  s.sound.cue(undefined, { now: true, out: 0.1 });
  s.eye.cut(fixed([-1.0, 0.2, HERE + 0.42], [0.02, 0.2, HERE - 0.1], 38, { creep: [0.02, 0, 0] }));
  hime.play({ ...poses.stand, az: 0.33, z: 0.05, ay: 0.27, ap: -0.3, y: 0.02, pitch: -0.06, bend: 0.02, lo: 0.4, ro: 0.4 }, 0.1);
  s.hud.ask("歩", "歩く", 0.85, true);
  yield 0.9;
  s.hud.press();
  hime.play({ ...poses.stand, az: 0.33, z: 0.05, ay: 0.01, ap: 0, y: -0.03, bend: 0.04 }, 0.022);
  yield 0.05;
  Object.assign(size, { x: 1.55, y: 0.13 });
  blade.held = false;
  s.sound.play("thud", 0.8, oni.pos, { rate: 1.6 });
  s.sound.play("clank", 0.5, oni.pos, { rate: 1.4 });
  s.eye.kick(0.4);
  s.fx.dust(oni.pos, 6, { spread: 0.4, size: 0.04, grow: 0.16 });
  s.say("ouch", oni);
  s.hud.beaten();
  yield 0.35;
  s.snap("決戦", undefined, proof("鬼面の武者を倒す"));
  yield 0.75;

  // --- something is under her sandal
  s.hud.film(true);
  s.hud.boss(null);
  s.subject = hime;
  ninja.put([0.5, HERE + 1.3], 0);
  ninja.play("stand", 0.01);
  s.eye.cut(fixed([-0.75, 0.95, HERE + 1.55], [0.12, 0.92, HERE - 0.2], 44, { creep: [0.02, 0, -0.03], blur: 0.1 }));
  hime.feel({ ...looks.alert, gx: 0.3 }, 20);
  hime.look([0.1, 0, HERE + 0.1]);
  yield 0.6;
  ninja.turn(PI + 0.35, 8);
  ninja.look(hime);
  yield 0.45;
  hime.look([-1.4, 1.2, HERE + 2]);
  hime.feel({ ...looks.calm, open: 1.05, iris: 0.85, gx: -0.4, gy: 0.3, brow: 0.6, mouth: 0.1, round: 0.6, blush: 1 }, 10);
  yield* s.speak("notme", 0.4, hime);
  passed(s, 6, "鬼面の武者を倒す", "所要　一歩");
  hime.look(ninja);
  yield 0.7;

  // --- he has a line left
  ninja.put([0.42, HERE + 2.3], 0);
  hime.put([-0.22, HERE + 1.6], 0);
  ninja.look();
  hime.look();
  ninja.feel("keen", 60);
  hime.feel("calm", 60);
  ninja.start([[0.4, HERE + 7]], { gait: "walk", speed: 1.15, from: 1.1 });
  hime.start([[-0.24, HERE + 6.4]], { gait: "walk", speed: 1.15, from: 1.1 });
  oni.play({ ...loom, y: -0.3, bend: 0.4, nod: 0.3 }, 0.01);
  oni.turn(0, 40);
  oni.look();
  s.subject = oni;
  s.eye.cut(fixed([0.2, 0.12, HERE - 0.5], [-0.12, 0.3, HERE + 2], 50, { creep: [0, 0, 0.012] }));
  yield 0.5;
  s.sound.play("pop", 0.7, oni.pos, { rate: 0.8 });
  s.run(
    (function* (): Script {
      for (let t = 0; t < 1; t += s.dt) {
        const w = exp(-t * 5) * cos(t * 26);
        Object.assign(size, { x: 1 + 0.4 * w, y: 1 - 0.7 * w });
        yield;
      }
      Object.assign(size, { x: 1, y: 1 });
    })(),
  );
  yield 0.5;
  oni.play({ ...loom, ro: 0.14, ru: 0.12, rf: 0.97, ri: 0, rh: 1, bend: 0.1 }, 0.1);
  yield* s.speak("end", 0.2, oni);
  yield* shut(s);
}

// --- the moat ------------------------------------------------------------------------------------
const MOON = 7;
/** What fell off the sky, seen from as near as anybody has been. */
function moonfall(s: Stage, radius = MOON) {
  const map = s.paint("moon", 2048, 1024, (g) => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      blot = (x: number, y: number, r: number, inner: string, outer: string) => {
        for (const w of [-2048, 0, 2048]) {
          const f = g.createRadialGradient(x + w, y, 0, x + w, y, r);
          f.addColorStop(0, inner);
          f.addColorStop(1, outer);
          g.fillStyle = f;
          g.fillRect(x + w - r, y - r, 2 * r, 2 * r);
        }
      };
    g.fillStyle = "#fbeecb";
    g.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 90; i++) blot(rnd() * 2048, rnd() * 1024, 60 + rnd() * 190, "rgba(171,150,122,.26)", "rgba(171,150,122,0)");
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 2048,
        y = rnd() * 1024,
        r = 4 + 34 * rnd() ** 4;
      blot(x, y, r * 1.5, "rgba(255,250,230,.75)", "rgba(255,250,230,0)");
      g.fillStyle = "rgba(150,128,100,.5)";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillStyle = "rgba(233,216,180,.95)";
      g.beginPath();
      g.arc(x + r * 0.16, y + r * 0.16, r * 0.86, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(140,120,96,.16)" : "rgba(255,252,240,.2)";
      g.fillRect(rnd() * 2048, rnd() * 1024, 1 + rnd() * 3, 1 + rnd() * 3);
    }
  });
  map.wrapS = T.RepeatWrapping;
  const m = new T.Mesh(new T.SphereGeometry(radius, 96, 64), s.matter({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.86, roughness: 0.95 }));
  m.rotation.set(PI / 2, 0, 0.6); // its poles, where the drawing is all creases, to the sides
  m.receiveShadow = true;
  const glow = s.paint("moonglow", 256, 256, (g) => {
      const f = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (const [k, a] of [[0, 1], [0.36, 0.8], [0.42, 0.42], [0.6, 0.14], [0.8, 0.04], [1, 0]] as const) f.addColorStop(k, `rgb(${255 * a},${232 * a},${184 * a})`);
      g.fillStyle = f;
      g.fillRect(0, 0, 256, 256);
    }),
    halo = new T.Mesh(new T.PlaneGeometry(radius * 5, radius * 5), new T.MeshBasicMaterial({ ...light, map: glow })),
    root = new T.Group();
  root.add(m, halo);
  s.each.add(() => halo.quaternion.copy(s.eye.cam.quaternion));
  return root;
}

function* moat(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess,
    place = moonless(places.cliff, 0.42);
  yield* s.enter(place);
  s.eye.box = undefined;
  s.hud.film(false);
  s.sound.bed("night", 0.9);
  s.sound.bed("river", 0.4);
  const C = V(0.2, -17.6, 27),
    top = C.y + MOON,
    moon = moonfall(s);
  moon.position.copy(C);
  s.add(moon);
  // It lights whatever stands near it, and most of what stands near it is a cliff.
  s.fx.torch = { at: V(C.x, top + 1.5, C.z - 5), c: new T.Color(0xffe9bd), k: 5 };
  s.water?.uniforms.uMoon.value.set(0, -1, 0);
  // What went up has come down.
  const poles = s.props.many("spear", 16);
  for (let i = 0; i < 16; i++) {
    const a = PI + 0.9 + (i * 4.5) / 15 + R(-0.12, 0.12), // nobody lands in front of the lens
      tilt = R(0.3, 0.75),
      n = V(sin(tilt) * sin(a), cos(tilt), sin(tilt) * cos(a));
    poles.put(i, C.clone().addScaledVector(n, MOON - 0.35), new T.Quaternion().setFromUnitVectors(UP, n.clone().add(V(R(-0.25, 0.25), 0, R(-0.25, 0.25))).normalize()), V(1, 1, 1));
  }
  s.add(poles.root);
  /** It floats, and takes it well when somebody comes down on it. */
  const bob = { k: 0, since: 0, on: [] as Actor[] };
  s.each.add(() => {
    const t = s.time - bob.since,
      y = -bob.k * exp(-t * 0.9) * sin(t * 3.4);
    moon.position.y = C.y + y;
    poles.root.position.y = y;
    for (const a of bob.on) a.pos.y = top + y;
  });

  // --- PLAY: to the bridge
  ninja.shown = hime.shown = true;
  ninja.put([0.32, 2.7], 0);
  hime.put([-0.38, 2.35], 0);
  ninja.feel("keen", 60);
  hime.feel("keen", 60);
  s.subject = ninja;
  s.floor = -50;
  s.sound.cue("escape", { now: true });
  s.sound.level(0.9, 0.1);
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  const END = 12.3;
  ninja.start([[0.3, 6], [0.24, END]], { gait: "dash", speed: 4.1, from: 2.6, acc: 14 });
  hime.start([[-0.38, 6], [-0.4, END - 0.35]], { gait: "patter", speed: 4.0, from: 2.6, acc: 14 });
  s.eye.cut(follow(ninja, { back: 2.9, up: 1.7, side: 0.35, look: 1.0, ahead: 3.0, fov: 56, yaw: 0, lag: 7 }));
  yield* rise(s, 0.3);
  s.hud.place(0, "{場所の名前}");
  s.hud.goal("TODO：同上");
  s.say("bridge", ninja);
  yield () => ninja.pos.z > 9.6;
  // There is no bridge. It takes them a moment.
  s.hud.film(true);
  s.eye.cut(fixed([5.6, 1.3, 11.8], [0.0, 0.55, 11.25], 48, { creep: [-0.04, 0, 0] }));
  yield () => !ninja.moving && !hime.moving;
  s.sound.cue(undefined, { now: true, out: 0.15 });
  s.sound.level(1, 0.1);
  ninja.play({ ...poses.ready, bend: 0.05 }, 0.1);
  hime.play("stand", 0.1);
  yield 0.9;
  hime.look([-0.35, -4, END + 0.5]);
  hime.layer("peer", { bend: 0.3, nod: 0.25 }, 7);
  yield 0.75;
  s.subject = hime;
  hime.layer("peer", null, 60);
  hime.look([-0.5, 0.9, END + 4]);
  s.eye.cut(fixed([-0.62, 1.05, END + 2.1], [-0.12, 0.95, END - 0.2], 40, { creep: [0, 0, -0.03], blur: 0.12 }));
  hime.feel({ ...looks.calm, open: 1.1, brow: 0.4 }, 12);
  yield 0.2;
  yield* s.speak("cliff", 0.25, hime);
  ninja.look([0.3, -4, END + 0.6]);
  ninja.layer("peer", { bend: 0.25, nod: 0.2 }, 9);
  yield 0.8;
  ninja.layer("peer", null, 12);
  ninja.look(hime);
  hime.look(ninja);
  yield 0.75;
  // Being seen through is what does it.
  s.sound.play("whoosh", 0.8, ninja.pos, { rate: 0.8 });
  const fall = { y: 0, v: 0, on: true };
  s.each.add((dt) => {
    if (!fall.on) return;
    fall.v += 9.8 * dt;
    fall.y -= fall.v * dt;
    ninja.pos.y = hime.pos.y = fall.y;
  });
  ninja.play(poses.fall, 0.06);
  hime.play({ ...poses.fall, lu: 0.8, ru: 0.8 }, 0.06);
  hime.feel("shock", 40);
  ninja.look();
  hime.look();
  s.say("hii", hime);
  yield 0.42;

  // --- down, towards the only light there is
  s.subject = ninja;
  const x0 = C.x,
    z0 = C.z;
  s.wind.set(0, 24, 0);
  s.sound.cue("hope", { now: true });
  fall.on = false;
  for (const [a, dx, dz] of [[ninja, -0.42, 0], [hime, 0.42, 0]] as const) {
    a.put([x0 + dx, top + 15, z0 + dz], PI);
    a.play(a === ninja ? poses.fall : { ...poses.fall, lu: 0.8, ru: 0.8 }, 0.01);
  }
  hands.k = hands.to = 1;
  s.eye.cut((q, t) => {
    q.at.set(x0 + 0.2, ninja.pos.y + 4.0 - 0.6 * t, z0 - 3.0);
    q.to.set(x0, ninja.pos.y - 1.2, z0 + 0.2);
    q.fov = 58;
  });
  yield* s.tween(1.75, (k) => (ninja.pos.y = hime.pos.y = top + 15 * (1 - 0.35 * k - 0.65 * k * k)), "line");
  // For the first time tonight, something is there.
  s.wind.set(0, 0, 0);
  for (const a of [ninja, hime]) {
    a.play("land", 0.02);
    a.feel("shut", 60);
  }
  s.floor = top;
  Object.assign(bob, { k: 0.34, since: s.time, on: [ninja, hime] });
  s.water?.ring(C.x, C.z, 1.4);
  s.sound.play("splash", 0.35, C, { rate: 0.7 });
  s.sound.play("land", 0.9, ninja.pos);
  s.sound.play("mat", 0.8, hime.pos);
  s.eye.kick(0.55);
  s.fx.dust(V(x0, top, z0), 26, { spread: 1.6, size: 0.12, grow: 0.7, alpha: 0.5, c: 0xfff3d6, life: 1.6, floor: top });
  s.eye.cut(fixed([x0 - 1.5, top + 0.62, z0 - 3.4], [x0, top + 0.6, z0], 40, { creep: [0.05, 0, 0.03], blur: 0.06 }));
  yield 1.35;
  hands.to = 0;
  for (const a of [ninja, hime]) {
    a.feel({ ...looks.calm, open: 0.9 }, 6);
    a.play("stand", 0.2);
    a.look([x0, top - 0.6, z0 - 2.4]);
  }
  yield 0.8;
  // He would like to be sure.
  for (let i = 0; i < 2; i++) {
    ninja.play({ ...poses.stand, az: 0.12, ay: 0.13, ap: -0.2, bend: 0.12 }, 0.05);
    yield 0.2;
    ninja.play({ ...poses.stand, az: 0.12, bend: 0.14, nod: 0.1 }, 0.02);
    yield 0.05;
    s.sound.play("mat", 1, ninja.pos, { rate: 1.1 });
    s.fx.dust(V(ninja.pos.x - 0.1, top, ninja.pos.z - 0.14), 3, { spread: 0.3, size: 0.05, c: 0xfff3d6, floor: top });
    yield 0.3;
  }
  ninja.look(hime, 0.7);
  hime.look(ninja, 0.7);
  ninja.feel({ ...looks.alert, open: 1.2 }, 14);
  hime.feel({ ...looks.joy }, 9);
  yield 1.15;

  // --- two of them, on it
  s.sound.cue("ending", { now: true, in: 1 });
  for (const [a, dx] of [[ninja, -0.36], [hime, 0.36]] as const) {
    a.put([x0 + dx, top, z0 - 0.3], PI + dx * 0.3);
    a.play(sit, 0.01);
    a.look([x0 + 2, top + 6, z0 - 12]);
    a.feel({ ...looks.soft }, 60);
  }
  bob.k = 0.05;
  bob.since = s.time;
  // Its own light is all they need.
  s.eye.cut(move([[x0 + 0.5, top + 0.5, z0 - 4.6], [x0 - 0.1, top + 0.72, z0], 40], [[x0 + 0.9, top + 0.55, z0 - 7.7], [x0 - 0.82, top + 0.92, z0], 40], 8.5));
  yield 1.5;
  s.say("close", hime);
  yield 2.9;
  // It is a figure of speech, as a rule.
  hime.look([x0 + 0.3, top - 0.2, z0 - 1.2]);
  yield 0.45;
  ninja.look([x0 - 0.3, top - 0.2, z0 - 1.2]);
  yield 1.0;
  s.snap("月上の二人");
  ninja.look();
  hime.look();
  const seal = s.hud.panel("sealed", "<div class='seal'><span>月上の二人</span><small>無事脱出</small></div>");
  yield 2.4;
  const e = s.hud.panel("check whole", `<u>簡易試験　結果</u><b>${TESTS}件中　${TESTS}件</b><i>合格</i><span>屋敷からは　出ている</span>`);
  s.sound.play("accept", 0.42, undefined, { vary: 0 });
  yield 2.2;
  // The pebble has found something to come to rest on.
  const stone = s.props.make("stone"),
    q = V(x0 + 0.95, top + 5, z0 - 0.9),
    ground = (x: number, z: number) => C.y + Math.sqrt(MOON ** 2 - (x - x0) ** 2 - (z - z0) ** 2);
  stone.scale.setScalar(1.5);
  s.add(stone);
  let to = V(x0 + 0.95, 0, z0 - 0.9);
  to.y = ground(to.x, to.z) + 0.03;
  yield* s.tween(0.7, (k) => stone.position.lerpVectors(q, to, k), "in");
  for (const [h, d] of [[0.42, 0.16], [0.16, 0.09], [0.05, 0.05], [0.015, 0.02]] as const) {
    s.sound.play("pebble", 0.35 + h, stone.position, { rate: 1.05 });
    for (const a of [ninja, hime]) a.look(stone.position.clone());
    const next = V(to.x - d * 0.6, 0, to.z - d);
    next.y = ground(next.x, next.z) + 0.03;
    yield* toss(s, stone, to, next, h, 2 * Math.sqrt((2 * h) / 9.8), 3);
    to = next;
  }
  s.sound.play("pebble", 0.25, stone.position);
  yield 2.6;
  yield* s.fade(0, 1.3);
  e.gone();
  seal.gone();
  yield 0.2;
}

export const scenes: Record<string, (s: Stage) => Script> = { "hasty.roof": roof, "hasty.cell": cell, "hasty.corridor": corridor, "hasty.hall": hall, "hasty.cliff": moat };
/** Who and what it needs that the others do not. */
export function hasty({ ending, parts }: Delivery): Gag[] {
  if (ending !== "draft") return [];
  return [
    {
      job: "finish",
      maker: parts.finish.maker,
      size: 3,
      finale: true,
      figures: [["guard", "guard"], ["oni", "oni"]],
      audio: ["accept", "bell", "clank"],
      stock: (s) => [moonfall(s, 0.1), new Bubble().mesh],
    },
  ];
}
