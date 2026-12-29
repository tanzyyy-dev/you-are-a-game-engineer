// The hall of the ogre mask. Nobody wins against him; the trick is to leave.
import * as T from "three";
import { chase, face, fixed, follow, move } from "../camera";
import { Cord } from "../bits";
import type { Script } from "../clock";
import { looks } from "../face";
import { clip, poses } from "../moves";
import type { Part } from "../puppet";
import { Shaft } from "../sky";
import type { Stage } from "../stage";
import { Aim, clamp, Fissure, hold, kindle, lerp, pick, pool, R, release, rings, rise, shut, smoothstep, stroke, sword, V } from "./kit";
import { hall as place } from "./places";

/** How the ogre carries himself. */
export const fists: Part = { li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8 };
export const seat: Part = { ...fists, y: -0.46, z: -0.05, ax: 0.12, az: 0.3, ay: 0.02, aw: 0.9, bx: 0.12, bz: 0.28, by: 0.02, bw: 0.9, lo: 0.5, lu: -0.6, lf: 0.5, ro: 0.72, ru: -0.4, rf: 0.42, bend: 0.1, nod: 0.12 };
export const loom: Part = { ...fists, ax: 0.1, bx: 0.1, az: 0.12, bz: -0.12, lo: 0.6, lu: -0.4, lf: 0.3, ro: 0.5, ru: -0.3, rf: 0.5, bend: 0.08 };
export const bellow: Part = { ...fists, ax: 0.16, bx: 0.16, az: 0.1, bz: -0.06, y: -0.06, lo: 0.9, lu: -0.25, lf: 0.2, ro: 0.8, ru: -0.2, rf: 0.3, bend: -0.22, nod: -0.12 };
const wound: Part = { ...fists, y: -0.14, z: -0.04, ax: 0.1, bx: 0.1, az: 0.16, bz: -0.2, bp: 0.5, pitch: 0.12, bend: 0.2, nod: -0.25, lo: 0.1, lu: 0.5, lf: 0.4, ro: 0.1, ru: 0.6, rf: 0.35 };
export const raised: Part = { ...fists, y: 0.05, ay: 0.16, az: 0.14, ap: 0.3, by: 0.1, bz: -0.2, bp: 0.9, pitch: -0.1, bend: -0.22, nod: 0.05, lo: 0.05, lu: 0.95, lf: -0.1, ro: 0.05, ru: 0.95, rf: -0.15 };
const cleft: Part = { ...fists, y: -0.2, z: 0.06, ax: 0.14, bx: 0.14, az: 0.3, bz: -0.3, bp: 0.6, pitch: 0.24, bend: 0.4, nod: -0.5, lo: 0.05, lu: -0.4, lf: 0.85, ro: 0.05, ru: -0.4, rf: 0.88 };

/** Down, both of us. */
export const cower: Part = { y: -0.24, z: -0.02, pitch: 0.12, bend: 0.34, nod: 0.06, ax: 0.06, bx: 0.06, az: 0.1, bz: 0.02, ap: 0.5, bp: 0.6, lo: 0.34, lu: 0.62, lf: 0.36, ro: 0.34, ru: 0.62, rf: 0.36, li: 0.4, lr: 0.4, ri: 0.4, rr: 0.4, le: 0.5, re: 0.5 };
export const coil: Part = { ...fists, y: -0.1, ax: 0.14, bx: 0.14, az: 0.14, bz: -0.18, yaw: 0.2, twist: 0.75, turn: -0.7, bend: 0.16, nod: -0.1, ro: -0.4, ru: -0.12, rf: 0.6, lo: 0.42, lu: -0.12, lf: 0.45 };
const reap: Part = { ...fists, y: -0.13, ax: 0.14, bx: 0.14, az: 0.2, bz: -0.2, yaw: -0.2, twist: -0.75, turn: 0.6, bend: 0.2, nod: -0.1, ro: 0.72, ru: -0.05, rf: 0.45, lo: -0.1, lu: -0.08, lf: 0.75 };

export function* hall(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("oni");
  const oni = s.cast.oni;
  yield* s.enter(place);
  s.fetch("cliff");
  s.soon("toad");
  const node = s.node,
    mood = s.glow.uniforms.uMood.value,
    dawn = s.glow.uniforms.uDawn.value;
  const LAMP = mood.y;

  // --- the room
  const lights: [number, number, number][] = [];
  for (let z = 4; z <= 24; z += 4) lights.push([-2.75, 1.68, z], [2.75, 1.68, z]);
  lights.push([-1.75, 1.93, 21.9], [1.75, 1.93, 21.9]);
  const flames = kindle(s, lights, 0.15, 0);
  /** How far the light has come. */
  const lit = (k: number) => {
    s.shine(lerp(0.07, 1, k));
    s.place = { ...place, fill: lerp(0.55, place.fill ?? 2, k), lift: lerp(0.035, 0.1, k) };
  };
  dawn.set(-4, 1.5);
  mood.x = 0.6;
  lit(0);
  const spill = pool(s, [-1.2, 1.2, -0.96], [-2.2, 2.2, 5.4], 0x5f8ce0, 0.55);
  const step = oni.onStep;
  oni.onStep = (_l, f) => {
    s.sound.play("heavy", 0.55 * f, oni.pos, { vary: 0.1 });
    s.eye.kick(clamp(0.5 - oni.pos.distanceTo(s.eye.cam.position) * 0.03, 0.1, 0.4) * f);
    s.fx.dust(oni.pos, 3, { spread: 0.7, alpha: 0.2 });
  };
  const blade = sword(s, oni);
  yield* s.beat("hall.blade", undefined, { blade });
  oni.put([0, 21.1], Math.PI);
  oni.pos.y = 0.36;
  oni.shown = true;
  oni.play(seat, 0.001);
  blade.both = 0;
  blade.lie.set(-0.2, 1, 0.16).normalize();
  oni.look(ninja);
  /** Until the candles reach him there is nothing of him but two small lights. */
  const shadow = (k: number) => {
    for (const m of oni.p.meshes) {
      (m.material as T.MeshStandardMaterial).color.setScalar(k);
      m.visible = k > 0.02 || m.name === "glow";
    }
    blade.mesh.visible = k > 0.02;
  };
  s.each.add(() => k0 < 1 && shadow(k0));
  let k0 = 0;

  // --- the door
  s.hud.film(true);
  s.hud.sense(null);
  s.sound.cue(undefined, { out: 0.8 });
  s.sound.bed("hall", 0.9);
  s.sound.bed("flame", 0);
  s.sound.bed("night", 0.2);
  ninja.put([0.36, -2.3], 0);
  hime.put([-0.42, -2.75], 0);
  ninja.shown = hime.shown = true;
  ninja.play("stand");
  hime.play("stand");
  ninja.feel("keen", 60);
  hime.feel("alert", 60);
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  s.subject = ninja;
  const beam = (s.fx.torch = { at: V(0, 2.3, -1.5), c: new T.Color(0x7fa6ff), k: 0 });
  const open = (k: number) => {
    node.in0.rotation.y = 1.4 * k;
    node.in1.rotation.y = -1.4 * k;
    beam.k = 0.8 * k;
    spill.scale.x = Math.max(0.001, 1 - Math.cos(1.4 * k));
  };
  open(0);
  s.eye.cut(fixed([0.75, 0.5, 5.6], [0, 1.2, -1], 34, { creep: [-0.02, 0, 0.12] }));
  yield* rise(s, 0.3);
  yield 0.15;
  s.sound.play("creak", 0.6, V(0, 1, -1), { rate: 0.8 });
  s.run(s.tween(1.5, open));
  yield 0.7;
  ninja.start([[0.36, 0.15]], { gait: "sneak", speed: 1.15 });
  hime.start([[-0.42, -0.35]], { gait: "tiptoe", speed: 1.15 });
  yield () => !ninja.moving;
  yield 0.3;
  // It shuts by itself.
  s.sound.play("whoosh", 0.4, V(0, 1, -1), { rate: 0.7 });
  yield* s.tween(0.13, (k) => open(1 - k), "in");
  s.sound.play("heavy", 1, V(0, 1, -1), { rate: 1.1 });
  s.eye.kick(0.6);
  s.fx.dust(V(0, 0.1, -0.85), 14, { spread: 1.2, up: 0.8 });
  spill.visible = false;
  mood.x = 1.1;
  hime.play("startle", 0.04);
  hime.feel("shock", 60);
  ninja.play("ready", 0.05);
  yield 0.5;

  // --- walking in the dark
  hime.play("clutch", 0.1);
  hime.feel("fear", 12);
  ninja.put([-0.55, 4.6], 0);
  hime.put([-1.12, 3.95], 0);
  ninja.play("stand");
  ninja.start([[-0.5, 8.2]], { gait: "sneak", speed: 1.0, from: 1 });
  hime.start([[-1.05, 7.55]], { gait: "tiptoe", speed: 1.0, from: 1 });
  s.hud.film(false);
  s.hud.place(5, "鬼面の間");
  s.hud.goal("奥の門から外へ");
  s.hud.sense(0.3);
  beam.c.set(0x6f8fd8);
  const lamp = s.each;
  const near = () => {
    beam.at.set(0.7, 2.4, ninja.pos.z + 1.2);
    beam.k = 2.6;
  };
  lamp.add(near);
  s.eye.cut(follow(ninja, { back: 3.1, up: 1.55, side: -0.95, look: 1.05, ahead: 2.4, fov: 50, yaw: 0, lag: 6 }));
  yield 2.7;

  // --- one pair after another
  s.hud.film(true);
  ninja.put([0.4, 11.2], 0);
  hime.put([-0.42, 11.05], 0);
  ninja.play("stand");
  hime.play("clutch");
  ninja.start([[0.4, 11.7]], { gait: "sneak", speed: 0.9, from: 0.9 });
  hime.start([[-0.42, 11.55]], { gait: "tiptoe", speed: 0.9, from: 0.9 });
  s.eye.cut(fixed([0.12, 0.82, 14.0], [-0.02, 0.94, 11.4], 36, { creep: [0, 0.01, -0.05], blur: 0.1 }));
  let day = 0;
  const pair = (z: number, k: number) => {
    for (const f of flames) if (Math.abs(f.at.z - z) < 1.5) f.on = 1;
    s.sound.play("ignite", 0.9, V(0, 1.6, z), { vary: 0.08 });
    s.sound.play("drum", 0.3 + 0.5 * k, undefined, { rate: 0.9 });
    s.fx.flash(V(0, 2.2, z), 0xffa040, 3.4, 5);
    const from = day,
      d0 = dawn.x;
    day = k;
    s.run(s.tween(0.35, (q) => ((dawn.x = lerp(d0, z + 2.6, q)), (mood.x = Math.min(mood.x, 0.55 - 0.45 * q)), lit(lerp(from, k, q)))));
  };
  yield 0.45;
  pair(4, 0.1);
  yield 0.12;
  ninja.halt();
  hime.halt();
  ninja.play("halt", 0.05);
  ninja.feel({ ...looks.alert, gx: 0.6 }, 30);
  hime.feel("shock", 30);
  yield 0.42;
  pair(8, 0.25);
  hime.feel({ ...looks.fear, gx: -0.6 }, 30);
  yield 0.5;
  lamp.delete(near);
  s.fx.torch = undefined;
  pair(12, 0.5);
  yield 0.46;

  // --- and there he is
  ninja.put([0.62, 11.7], 0);
  hime.put([-0.62, 11.6], 0);
  s.eye.cut(move([[0, 1.18, 9.6], [0, 1.2, 21], 42], [[0, 0.8, 17.2], [0, 1.62, 21], 34], 3.2, { e: "soft" }));
  yield 0.12;
  pair(16, 0.7);
  yield 0.36;
  pair(20, 0.9);
  s.run(s.tween(0.5, (k) => (k0 = 0.25 * k)));
  yield 0.34;
  s.run(s.tween(0.3, (k) => (k0 = lerp(0.25, 1, k)), "line"));
  pair(24, 1);
  s.sound.play("drum", 1, undefined, { rate: 0.7 });
  s.sound.cue("duel", { now: true });
  s.sound.level(0.5, 0.1);
  s.sound.bed("flame", 0.35);
  yield 2.0;

  // --- his name for them
  shadow(1);
  s.eye.cut(fixed([0.95, 0.62, 19.35], [0.52, 1.12, 21.0], 30, { creep: [-0.05, 0, 0.02], blur: 0.35 }));
  oni.layer("grip", (t) => ({ ri: 1, rr: 1, rb: 0.16 * smoothstep(t, 0.35, 0.6), ru: -0.4 + 0.05 * smoothstep(t, 0.35, 0.6) }), 30);
  yield* s.beat("hall.name", function* () {
    s.say("none", oni);
    s.run(s.after(0.42, () => s.sound.play("draw", 0.4, blade.fist, { rate: 0.8 })));
    yield 1.35;
    s.eye.cut(face(oni, [0.5, -0.62, 2.2], 30, { yaw: Math.PI, blur: 0.12, creep: [-0.05, 0.02, -0.12], aim: [0, 0.05, 0] }));
    yield 2.5;
    // Two of them, and one of him.
    hands.k = 0;
    ninja.put([0.34, 11.7], 0);
    hime.put([-0.34, 11.45], 0.12);
    ninja.play("ready", 0.05);
    hime.play("clutch", 0.05);
    hime.feel({ ...looks.fear, open: 1.3, iris: 0.52, mouth: 0.3 }, 40);
    hime.p.blinks = false;
    ninja.feel("keen", 40);
    ninja.look(oni);
    hime.look(oni);
    s.subject = ninja;
    s.eye.cut(fixed([0.1, 0.86, 13.7], [0.0, 0.95, 11.6], 38, { creep: [0, 0, -0.06], blur: 0.12 }));
    yield 1.75;
  }, { blade, hands });
  yield* s.linger();
  hime.layer("hide", { x: 0.05, roll: -0.1, tilt: 0.16, y: -0.03 }, 10);
  yield* s.speak("ogre", 0.15, hime);
  hime.p.blinks = true;

  // --- he stands, and goes on standing
  s.subject = oni;
  oni.layer("grip", null, 6);
  s.eye.cut(fixed([-0.75, 0.16, 15.4], [0.08, 1.5, 20], 44, { creep: [0, 0, 0.05] }));
  ninja.shown = hime.shown = false;
  s.sound.play("drum", 0.9, undefined, { rate: 0.75 });
  s.sound.play("armor", 0.9, oni.pos, { rate: 0.7 });
  const from = oni.pos.clone();
  s.run(s.tween(1.35, (k) => oni.pos.lerpVectors(from, V(0, 0.27 * (1 - smoothstep(k, 0.75, 1)), 18.9), smoothstep(k, 0.1, 1))));
  s.run(stroke(s, oni, blade, [[0.45, { ...seat, y: -0.36, bend: 0.5, nod: -0.1, z: 0.06 }, [-0.25, 1, 0.3]], [1.2, { ...loom, bz: 0.3, by: 0.1, az: -0.1 }, [-0.42, 0.9, 0.1]], [1.36, { ...loom, y: -0.07, bz: 0.2, az: -0.16, bend: 0.2 }, [-0.45, 0.85, 0.1], "in"], [1.8, loom, [-0.45, 0.85, 0.1]]], 0.1));
  yield 1.34;
  s.sound.play("heavy", 1, oni.pos, { rate: 0.85 });
  s.sound.play("drum", 1, undefined, { rate: 0.65 });
  s.eye.kick(0.85);
  s.fx.dust(V(oni.pos.x + 0.2, 0.03, 18.4), 14, { spread: 1.4, alpha: 0.3 });
  s.hud.boss("鬼面の武者");
  yield 0.7;
  ninja.shown = hime.shown = true;

  // --- and shouts
  s.sound.level(1, 0.1);
  s.run(stroke(s, oni, blade, [[0.3, { ...loom, y: -0.1, bend: 0.25, nod: 0.2 }, [-0.5, 0.7, 0.2]], [0.55, bellow, [-0.75, 0.62, 0.05], "out"], [3.2, { ...bellow, bend: -0.28 }, [-0.75, 0.6, 0]]], 0.08));
  s.eye.cut(face(oni, [-0.3, -0.75, 3.1], 34, { yaw: Math.PI, creep: [0.02, 0, -0.35], aim: [0, 0.1, 0], lag: 6, roll: 0.06 }));
  yield 0.3;
  yield* s.beat("hall.roar", function* () {
    s.say("roar", oni);
  });
  s.lens.centre.set(0.5, 0.56);
  const gale = s.run(
    (function* (): Script {
      for (let t = 0; t < 2.7; t += s.dt) {
        const k = smoothstep(t, 0, 0.25) * smoothstep(2.7 - t, 0, 0.7);
        s.lens.rush = 0.3 * k;
        s.eye.kick(0.42 * k);
        s.wind.set(0, 1.5 * k, -30 * k);
        for (const f of flames) f.lean.set(f.at.x * 0.1 * k, (f.at.z < oni.pos.z ? -1 : 1) * 1.1 * k);
        if (Math.random() < 0.5) s.fx.sparks.emit(V(R(-1.6, 1.6), R(0.3, 2.6), 18.5), V(R(-0.5, 0.5), R(-0.1, 0.4), R(-11, -7)), { life: R(0.5, 0.9), w: 0.006, len: 0.05, power: 1.4, c: 0xffd9a8, fall: 0, drag: 0.4 });
        yield;
      }
      s.lens.rush = 0;
      s.wind.set(0, 0, 0);
      for (const f of flames) f.lean.set(0, 0);
    })(),
  );
  yield 1.05;
  // What it does to two small people.
  s.subject = ninja;
  s.lens.centre.set(0.5, 0.5);
  const braced: Part = { y: -0.13, z: 0.02, pitch: 0.3, bend: 0.3, nod: -0.5, az: 0.16, bz: -0.2, bp: 0.4, ax: 0.05, bx: 0.05, lo: -0.05, lu: 0.35, lf: 0.8, li: 1, lr: 1, le: 0.8, ro: 0.5, ru: -0.5, rf: -0.5 };
  ninja.put([0.36, 11.9], 0);
  hime.put([-0.3, 11.42], 0.06);
  ninja.play(braced, 0.02);
  ninja.feel({ ...looks.strain, open: 0.5 }, 60);
  hime.play({ ...poses.clutch, pitch: -0.2, bend: -0.1, y: -0.05, az: 0.14, ap: -0.35, bz: -0.02, bp: -0.3, lo: 0.1, lu: 0.35, lf: 0.8, ro: 0.05, ru: 0.3, rf: 0.8 }, 0.02);
  hime.feel({ ...looks.shut, squint: 0.8, tilt: -1, brow: 0.6, mouth: 0.5, wide: 1.3, teeth: 1, smile: -0.5 }, 60);
  ninja.look();
  hime.look();
  ninja.layer("shake", (t) => ({ side: 0.03 * Math.sin(t * 70), turn: 0.03 * Math.sin(t * 83) }), 40);
  hime.layer("shake", (t) => ({ side: 0.05 * Math.sin(t * 63), turn: 0.06 * Math.sin(t * 77), roll: 0.03 * Math.sin(t * 55) }), 40);
  s.eye.cut(fixed([-1.0, 0.72, 13.7], [0.05, 0.86, 11.5], 40, { creep: [0, 0, -0.08], blur: 0.1 }));
  s.sound.play("gust", 0.8, ninja.pos, { rate: 0.9 });
  const push = s.run(
    (function* (): Script {
      for (let t = 0; t < 1.5; t += s.dt) {
        const v = 0.62 * smoothstep(1.5 - t, 0, 0.8);
        ninja.pos.z -= v * s.dt;
        hime.pos.z -= v * 1.1 * s.dt;
        if (Math.random() < 0.4) s.fx.dust(V(ninja.pos.x + R(-0.1, 0.1), 0.02, ninja.pos.z + 0.15), 1, { dir: V(0, 0.1, -1.6), alpha: 0.24 });
        yield;
      }
    })(),
  );
  yield () => push.done && gale.done;
  yield* s.linger();
  ninja.layer("shake", null, 9);
  hime.layer("shake", null, 9);
  hime.layer("hide", null, 9);

  // --- PLAY: the first blow
  s.hud.film(false);
  s.hud.goal("鬼面から逃げきれ");
  s.hud.sense(null);
  s.sound.cue("blade", { now: true });
  s.sound.level(1, 0.1);
  ninja.put([0.05, 11.1], 0);
  hime.put([0.82, 10.75], 0);
  ninja.play("ready");
  hime.play("clutch");
  ninja.feel("keen", 40);
  hime.feel("fear", 40);
  ninja.look(oni);
  hime.look(oni);
  yield* s.beat("hall.first");
  // The lens cannot look away either.
  let pull = 0;
  s.eye.cut((q, t) => {
    q.at.set(-1.0 + 0.3 * pull, 0.78, 8.1 + 0.12 * t + 0.9 * pull);
    q.to.set(0.05, lerp(1.62, 2.3, pull), 13.4);
    q.fov = lerp(56, 45, pull);
  });
  blade.both = 1;
  oni.put([0, 19.6], Math.PI);
  oni.play(wound, 0.02);
  blade.lie.set(-0.1, 0.75, -0.65).normalize();
  oni.start([[0, 16.9]], { gait: "stomp", speed: 4.2, face: Math.PI, from: 3.4 });
  yield () => !oni.moving;
  s.hud.ask("避", "飛びのく", 1.0, true);
  s.sound.play("whoosh", 0.8, oni.pos, { rate: 0.5 });
  s.eye.kick(0.4);
  s.run(oni.leap([0, 13.8], 1.8, 0.86));
  const slam = s.run(
    stroke(s, oni, blade, [
      [0.14, { ...wound, y: 0 }, [0, 0.45, -0.9]],
      [0.34, raised, [0, 0.12, -1]],
      [0.66, { ...raised, bend: -0.3 }, [0, 0.12, -1]],
      [0.76, { ...raised, bend: 0.1, lf: 0.4, rf: 0.4, lu: 0.8, ru: 0.8 }, [0, 1, 0.15], "line"],
      [0.86, cleft, [0, -0.32, 1], "line"],
      [1.5, cleft, [0, -0.33, 1]],
    ]),
  );
  yield 0.56;
  s.slow(0.09, 0.78);
  s.real.run(s.real.tween(0.6, (k) => (pull = k), "out"));
  s.sound.haze(0.6);
  yield* s.pause(0.52);
  s.hud.press("見切り");
  ninja.look();
  hime.look();
  hands.to = 1;
  s.run(ninja.leap([1.75, 12.0], 0.34, 0.4, clip([[0, "leap"], [0.26, "leap"], [0.4, "land"], [0.9, "crouch"]])));
  s.run(hime.leap([2.5, 11.45], 0.42, 0.42, clip([[0, { ...poses.startle, ay: 0.1, by: 0.14 }], [0.4, "land"], [0.9, "clutch"]])));
  ninja.turn(1.0, 14);
  hime.turn(1.3, 14);
  yield* s.pause(0.12);
  s.sound.haze(0);
  oni.look([-1.2, 0.9, 10.2]);
  s.eye.cut(fixed([-2.45, 0.62, 9.5], [0.35, 1.0, 12.9], 56, { creep: [0, 0, 0] }));
  s.hud.film(true);
  yield () => blade.dir.y < -0.1 || slam.done;
  // The floor of the hall, in two halves.
  const crack = new Fissure(s, V(0, 0, 12.3), V(0.1, 0, 5.2), 0.15, 26);
  s.sound.play("crash", 1, V(0, 0, 11.5), { rate: 0.8 });
  s.sound.play("heavy", 1, V(0, 0, 11.5), { rate: 0.8 });
  s.sound.play("burst", 0.7, V(0, 0, 10));
  s.fx.splinters(V(0, 0, 11.8), 34, 1.5);
  s.fx.splinters(V(0, 0, 11.4), 12, 1.2, 0x8a1a24);
  s.fx.strike(V(0, 0.05, 11.7), V(0, 1.4, -0.6), 18, 0.7);
  s.fx.dust(V(0, 0.05, 11.7), 20, { spread: 2.2, up: 1.3, size: 0.2, grow: 0.9, alpha: 0.4, life: 1.3 });
  s.hit(0.11, 1.15);
  for (const f of flames) f.lean.set((f.at.x > 0 ? 1 : -1) * 0.9, (f.at.z - 12) * 0.05);
  s.run(s.after(0.35, () => flames.forEach((f) => f.lean.set(0, 0))));
  s.run(s.tween(0.5, (k) => crack.set(k), "out"));
  yield 0.75;

  // --- the second
  oni.look(ninja);
  ninja.look(oni);
  hime.look(oni);
  hime.feel("shock", 30);
  ninja.put([1.38, 12.0], 2.75); // well clear of the tall candle at 2.75, or it seems to burn on somebody's head
  hime.put([2.16, 11.75], 2.9);
  ninja.play("ready", 0.02);
  hime.play("clutch", 0.02);
  hands.k = 0;
  hands.to = 0;
  s.eye.cut(fixed([2.95, 0.66, 8.7], [1.42, 1.12, 13.2], 50, { creep: [0, 0, 0.12] }));
  oni.put([0.55, 14.1], Math.PI);
  oni.turn(2.72, 9);
  oni.start([[1.1, 13.95]], { gait: "stomp", speed: 1.8 });
  s.sound.play("creak", 0.7, oni.pos, { rate: 0.6 });
  s.sound.play("armor", 0.8, oni.pos, { rate: 0.8 });
  s.fx.splinters(V(0.2, 0, 11.9), 8, 0.8);
  const sweep = s.run(
    stroke(s, oni, blade, [
      [0.16, { ...cleft, bend: 0.2, y: -0.1 }, [0.4, -0.05, 0.9]],
      [0.5, coil, [0.96, 0.22, -0.3]],
      [0.86, { ...coil, y: -0.14, twist: 0.95 }, [0.9, 0.2, -0.5]],
      [0.94, { ...coil, twist: 0.3, ro: 0.1, lo: 0.2, rf: 0.85, lf: 0.8, ru: 0.05, lu: 0.05 }, [0.85, 0.1, 0.6], "line"],
      [1.0, { ...reap, twist: -0.3, ru: 0.08, lu: 0.08 }, [0, 0.12, 1], "line"],
      [1.07, reap, [-0.98, 0.1, 0.1], "line"],
      [1.16, { ...reap, twist: -0.95 }, [-0.7, 0.16, -0.75], "out"],
      [2.6, { ...reap, twist: -0.95, y: -0.15 }, [-0.68, 0.14, -0.76]],
    ]),
  );
  yield 0.62;
  // He puts her head down for her.
  s.sound.play("whoosh", 1, oni.pos, { rate: 0.6 });
  ninja.look();
  hime.look();
  ninja.play({ ...cower, ro: 0.95, ru: 0.25, rf: 0.05, ri: 0.2, rr: 0.2 }, 0.035);
  hime.play(cower, 0.035);
  ninja.look([2.2, 3, 10]);
  ninja.feel({ ...looks.strain, open: 0.8 }, 60);
  hime.feel({ ...looks.shut, squint: 1, tilt: -1, mouth: 0.5, teeth: 1, wide: 1.2, smile: -0.4 }, 60);
  yield 0.33;
  s.slow(0.07, 0.6);
  s.sound.play("sweep", 1, oni.pos);
  s.eye.kick(0.35);
  yield () => blade.lie.x < -0.9;
  const post = V(3.9, 1.55, 14);
  s.sound.play("draw", 0.9, post, { rate: 1.5 });
  s.fx.strike(V(3.72, 1.55, 13.85), V(1.2, 0.2, -0.4), 16, 0.6);
  s.sound.level(0, 0.05);
  yield 0.55;

  // Nothing happens. Then it does.
  s.eye.cut(fixed([2.55, 1.02, 12.35], [3.86, 1.62, 14], 36, { creep: [0.02, 0.02, 0.05], blur: 0.1 }));
  yield* s.beat("hall.silence", function* () {
    yield 0.5;
  });
  const stump = rings(s, 0.236);
  stump.position.set(post.x, post.y + 0.002, post.z);
  stump.rotation.x = -Math.PI / 2;
  const top = node.felled,
    home = top.position.clone(),
    lean = V(-0.72, 0, -0.69).normalize(),
    axis = V(lean.z, 0, -lean.x);
  s.sound.play("creak", 0.9, post, { rate: 0.55 });
  yield* s.tween(0.75, (k) => {
    top.position.copy(home).addScaledVector(lean, 0.22 * k);
    top.position.y -= 0.012 * k;
    if (Math.random() < 0.6) s.fx.dust(V(post.x + R(-0.2, 0.2), post.y, post.z - 0.15), 1, { spread: 0.1, up: -0.2, size: 0.03, grow: 0.12, alpha: 0.4 });
  }, "in");
  // Straight at them.
  ninja.look([3.4, 3, 13.4]);
  hime.look([3.4, 3, 13.4]);
  ninja.play("frozen", 0.05);
  hime.play("frozen", 0.05);
  ninja.feel("shock", 40);
  hime.feel("shock", 40);
  s.eye.cut(fixed([0.55, 0.5, 9.0], [2.7, 1.55, 13.2], 56));
  s.sound.play("fall", 0.7, post, { rate: 0.8 });
  const base = top.position.clone();
  // Cut wood has never seen the light; give both ends a face of their own.
  for (const [y, f] of [[0.002, 1], [3.232, -1]] as const) {
    const end = rings(s, 0.236);
    end.position.set(0, y - 0.004 * f, 0);
    end.rotation.x = (Math.PI / 2) * f;
    top.add(end);
  }
  let crashed = false;
  s.run(
    (function* (): Script {
      yield* s.tween(0.78, (k) => {
        top.quaternion.setFromAxisAngle(axis, 1.5 * k);
        top.position.copy(base).addScaledVector(lean, 0.5 * k);
        top.position.y = lerp(base.y, 0.26, k * k);
      }, "in");
      crashed = true;
      s.sound.play("crash", 1, V(2, 0, 11.6), { rate: 0.7 });
      s.sound.play("heavy", 1, V(2, 0, 11.6), { rate: 0.7 });
      s.hit(0.06, 1.0);
      for (let i = 0; i < 9; i++) s.fx.dust(V().copy(top.position).addScaledVector(lean, i * 0.36).setY(0.05), 8, { spread: 2.2, up: 1.1, size: 0.26, grow: 1.5, alpha: 0.6, life: 2.2 });
      s.fx.splinters(V(1.8, 0, 11.8), 24, 1.3);
    })(),
  );
  yield 0.24;
  s.sound.play("whoosh", 0.6, ninja.pos);
  const dive = clip([[0, "leap"], [0.3, "leap"], [0.46, "land"], [1, "crouch"]]);
  ninja.look();
  hime.look();
  s.run(ninja.leap([-0.25, 10.7], 0.36, 0.46, dive));
  s.run(hime.leap([-1.0, 10.75], 0.42, 0.48, clip([[0, { ...poses.startle, ay: 0.14, by: 0.08 }], [0.44, "land"], [1.1, "clutch"]])));
  ninja.turn(-1.9, 16);
  hime.turn(-1.9, 16);
  yield () => crashed;
  yield 0.6;

  // --- PLAY: smoke
  s.hud.film(false);
  s.hud.goal("煙にまぎれろ");
  s.hud.tool("smoke");
  s.sound.cue("danger", { now: true });
  s.sound.level(1, 0.1);
  ninja.put([0.0, 10.5], 0);
  hime.put([0.78, 10.1], 0);
  ninja.play("pouch", 0.05);
  hime.play("clutch", 0.05);
  ninja.feel("keen", 40);
  hime.feel("fear", 40);
  ninja.look(oni);
  hime.look(oni);
  const bomb = s.props.make("bomb");
  bomb.scale.setScalar(1.5);
  hold(ninja, "R", bomb, { at: V(0, 0, 0.05) });
  blade.lie.set(-0.5, 0.85, -0.2).normalize();
  oni.put([0.4, 15.4], Math.PI);
  oni.play({ ...loom, bend: 0.2, nod: 0.05 }, 0.03);
  oni.look(ninja);
  oni.start([[-0.42, 12.7]], { gait: "stomp", speed: 1.9, from: 1.4, face: Math.PI });
  s.eye.cut(fixed([-0.85, 0.95, 7.5], [-0.05, 1.45, 12.6], 52, { creep: [0.03, 0, 0.1] }));
  yield 0.85;
  hime.feel({ ...looks.shock, mouth: 0.4 }, 20);
  s.sound.level(0.4, 0.12); // he is whispering
  yield* s.cutin({ who: ninja, line: "hush", shout: "煙玉！", mood: "keen", side: 1 });
  s.sound.level(1, 0.2);
  s.hud.ask("煙", "煙玉をたたきつける", 0.6, true);
  s.run(stroke(s, oni, blade, [[0.4, { ...raised, y: 0, ay: 0, by: 0, az: 0.2, bz: -0.2, ap: 0 }, [0, 0.35, -1]], [1.2, { ...raised, y: 0, ay: 0, by: 0, az: 0.2, bz: -0.2, ap: 0 }, [0, 0.3, -1]]]));
  ninja.play(clip([[0, "pouch"], [0.34, { ...poses.aim, lu: 0.5, lf: 0.4, ru: 0.95, rf: 0.05, ro: 0.4, bend: -0.2, y: 0.02 }], [0.52, { ...poses.aim, lu: 0.5, lf: 0.4, ru: 0.98, rf: 0, ro: 0.4, bend: -0.24, y: 0.03 }], [0.62, "slam", "in"], [1.4, "slam"]]), 0.05);
  yield 0.6;
  s.hud.press("ドロン");
  s.hud.use("smoke");
  release(s, bomb);
  bomb.visible = false;
  const puff = V(0.05, 0.12, 11.15);
  s.sound.play("poof", 1, puff);
  s.sound.play("burst", 0.6, puff, { rate: 0.8 });
  s.hit(0.05, 0.7);
  s.real.run(s.real.tween(0.55, (k) => (s.lens.flash = 0.85 * (1 - k) ** 2)));
  s.run(s.fx.burst(puff, { n: 84, reach: 2.9, life: 4.2, c: 0xf1ece4, floor: 0 }));
  s.murk.c.set(0xb59c80).multiplyScalar(0.62);
  Object.assign(s.murk, { from: 1.0, to: 5.4 });
  s.run(s.tween(0.5, (k) => (s.murk.k = k), "out"));
  yield 0.62;

  // --- inside it
  s.fx.smoke.clear();
  s.hud.film(true);
  s.hud.boss(null);
  s.sound.cue("prologue", { now: true, out: 0.4 });
  s.sound.level(0.35, 0.3);
  /** The cloud keeps rolling for as long as they are in it. */
  const cloud = s.run(
    (function* (): Script {
      for (;;) {
        const c = s.eye.shot.at,
          f = V().subVectors(s.eye.shot.to, c).setY(0).normalize();
        const p = V().copy(c).addScaledVector(f, R(1.5, 4)).add(V(f.z, 0, -f.x).multiplyScalar(R(-2, 2)));
        s.fx.smoke.emit(p.setY(R(0.1, 2.2)), V(R(-0.35, 0.35), R(-0.04, 0.12), R(-0.35, 0.35)), { life: R(2.2, 3.4), size: R(0.5, 0.9), grow: 0.35, alpha: R(0.1, 0.24), rise: 0.02, drag: 0.3, c: 0xe9dfd2 });
        yield 0.16;
      }
    })(),
  );
  yield* s.beat("hall.smoke");
  ninja.shown = hime.shown = false;
  oni.put([0.35, 12.8], Math.PI);
  oni.play(loom, 0.02);
  oni.look();
  blade.both = 0;
  blade.lie.set(-0.75, 0.5, 0.45).normalize();
  s.subject = oni;
  const search = (t: number): Part => ({ turn: 0.75 * Math.sin(t * 1.9), twist: 0.35 * Math.sin(t * 1.9 - 0.3), lo: 0.55, lu: 0.35 + 0.1 * Math.sin(t * 5), lf: 0.7, lb: 0.5 * Math.sin(t * 5), li: 0, lr: 0 });
  oni.layer("search", search, 14);
  s.eye.cut(fixed([-0.95, 0.62, 9.9], [0.3, 1.62, 12.8], 42, { creep: [0.06, 0, 0.05] }));
  s.say("where", oni);
  yield 2.0;

  // His blade goes by, a hand's breadth from two noses.
  const puffed = { ...looks.fear, open: 1.25, iris: 0.6, tilt: -0.8, mouth: 0, wide: 0.42, smile: -1, blush: 1, wet: 0.6, pale: -0.15 };
  ninja.shown = hime.shown = true;
  ninja.look();
  hime.look();
  s.subject = hime;
  ninja.put([-0.8, 11.75], Math.PI + 0.12);
  hime.put([-1.62, 11.7], Math.PI - 0.05);
  const low: Part = { ...cower, y: -0.17, bend: 0.2, pitch: 0.08 };
  ninja.play({ ...low, ...pick(poses.hush, "ro", "ru", "rf", "ri", "rr", "rh", "re") }, 0.02);
  hime.play({ ...low, lo: 0.05, lu: 0.1, lf: 0.6, ro: 0.05, ru: 0.06, rf: 0.6, li: 1, lr: 1, ri: 1, rr: 1 }, 0.02);
  hime.feel(puffed, 60);
  hime.p.blinks = false;
  hime.p.bones.head.scale.set(1.045, 1, 1.02);
  ninja.feel({ ...looks.alert, mouth: 0 }, 60);
  oni.layer("search", null, 60);
  oni.put([1.65, 11.65], -Math.PI / 2);
  oni.play({ ...loom, ro: 0.12, ru: -0.52, rf: 0.55, bend: 0.3 }, 0.02);
  blade.lie.set(0.0, 0.5, -0.9).normalize();
  s.eye.cut(fixed([-1.2, 0.86, 9.55], [-1.2, 0.84, 11.7], 34, { creep: [0, 0, 0.04], blur: 0.05 }));
  yield 0.5;
  s.sound.play("sweep", 0.9, V(-1, 1, 11.4), { rate: 1.1 });
  s.eye.kick(0.4);
  const thrust: Part = { ...loom, ro: 0.1, ru: -0.42, rf: 0.72, bend: 0.36, az: 0.3, bz: -0.25, y: -0.1 };
  s.run(stroke(s, oni, blade, [[0.12, thrust, [0.02, 0.02, 1], "out"], [0.3, thrust, [0.0, 0.0, 1]], [3, thrust, [0, 0.0, 1]]], 0.03));
  const shy = { gx: 0, gy: 0.1 };
  yield 0.1;
  ninja.feel({ ...looks.shock, ...shy, mouth: 0 }, 60);
  hime.feel({ ...puffed, ...shy, open: 1.35, iris: 0.42 }, 60);
  hime.layer("back", { z: -0.05, pitch: -0.14, nod: 0.1 }, 40);
  ninja.layer("back", { z: -0.05, pitch: -0.12, nod: 0.08 }, 40);
  // She is still holding her breath.
  s.run(s.tween(2.2, (k) => hime.feel({ ...puffed, ...shy, open: 1.35, iris: 0.42, pale: -0.15 - 0.85 * k }, 60), "line"));
  hime.layer("hold", (t) => ({ side: 0.02 * Math.sin(t * 44) * smoothstep(t, 0.6, 2) }), 30);
  yield 1.55;
  s.run(stroke(s, oni, blade, [[0.7, { ...thrust, rf: 0.3, bend: 0.1, twist: -0.3 }, [-0.12, 0.05, 1]], [1.1, loom, [-0.5, 0.5, 0.4]]], 0.12));
  yield 0.6;

  // --- PLAY: past his boots
  hime.p.bones.head.scale.set(1.04, 1, 1.02);
  s.hud.film(false);
  s.hud.goal("気づかれずに抜けろ");
  s.hud.sense(0.55);
  oni.put([0.55, 13.0], Math.PI);
  oni.layer("search", search, 14);
  oni.play(loom, 0.02);
  blade.lie.set(-0.75, 0.45, 0.5).normalize();
  for (const a of [ninja, hime]) a.layer("back", null, 99);
  hime.layer("hold", (t) => ({ side: 0.014 * Math.sin(t * 44) }), 30);
  ninja.put([-0.55, 12.1], 0);
  hime.put([-1.2, 11.5], 0);
  ninja.play("stand", 0.02);
  hime.play("stand", 0.02);
  ninja.feel("keen", 40);
  hime.feel({ ...puffed, pale: -1 }, 60);
  s.link(ninja, "R", hime, "L").k = 1;
  ninja.start([[-0.62, 14.6]], { gait: "sneak", speed: 0.95, from: 0.9 });
  hime.start([[-1.25, 14.0]], { gait: "tiptoe", speed: 0.95, from: 0.9 });
  s.subject = ninja;
  s.eye.cut(fixed([-1.05, 0.42, 16.3], [-0.12, 1.08, 12.9], 44, { creep: [0, 0.0, 0.05] }));
  yield 1.05;
  // Did something move?
  s.hud.sense(0.92);
  oni.layer("search", null, 20);
  oni.layer("turned", { turn: 0.95, twist: 0.5, tilt: 0.1, bend: 0.3, nod: 0.25 }, 7);
  s.sound.play("sense", 0.4);
  s.sound.play("drum", 0.5, undefined, { rate: 1.1 });
  ninja.halt();
  hime.halt();
  ninja.play({ ...cower, y: -0.12, by: 0.13, bz: 0.12, bp: 0.6, lo: 0.7, lu: 0.0, lf: 0.2, ro: 0.4 }, 0.06);
  hime.play({ ...poses.frozen, ay: 0.1, az: 0.1 }, 0.06);
  ninja.feel({ ...looks.alert, gx: 0.8, gy: 0.3, mouth: 0 }, 60);
  yield 1.0;
  oni.layer("turned", null, 5);
  oni.layer("search", (t) => search(t + 1.7), 5);
  s.hud.sense(0.5);
  yield 0.35;
  ninja.feel("keen", 12);
  ninja.start([[-0.5, 15.2]], { gait: "sneak", speed: 1.2 });
  hime.start([[-1.2, 14.6]], { gait: "tiptoe", speed: 1.2 });
  yield 0.55;
  s.say("now", ninja);
  yield 0.3;

  // --- out, and running
  s.stop(cloud);
  s.murk.k = 0;
  s.fx.smoke.clear();
  // Seen from outside, it stands in the hall like a wall.
  const bank = (z0: number, z1: number, n: number, o: { a?: number; life?: number; at?: number } = {}) => {
    for (let i = 0; i < n; i++)
      s.fx.smoke.emit(V(R(-2.6, 2.6), R(0.15, 2.7), R(z0, z1)), V(R(-0.2, 0.2), R(0, 0.12), R(0, 0.5)), { life: (o.life ?? 5) * R(0.7, 1.2), size: R(0.55, 0.95), grow: 0.3, alpha: (o.a ?? 0.8) * R(0.7, 1), rise: 0.03, drag: 0.5, c: 0xf0e8dc, floor: -0.05 });
  };
  bank(12.4, 14.6, 74);
  for (const a of [ninja, hime]) for (const l of ["hold", "back"]) a.layer(l, null, 99);
  hime.p.blinks = true;
  hime.p.bones.head.scale.set(1, 1, 1);
  oni.layer("search", null, 99);
  oni.shown = false;
  s.hud.sense(null);
  s.hud.goal("門へ走れ");
  s.sound.cue("escape", { now: true });
  s.sound.level(1, 0.1);
  s.sound.play("whoosh", 0.7, V(0, 1, 14));
  ninja.put([0.25, 13.6], 0);
  hime.put([-0.42, 13.0], 0);
  ninja.play("stand");
  hime.play("stand");
  ninja.feel("strain", 40);
  // Air!
  hime.feel({ ...looks.shock, mouth: 1.2, open: 0.9, squint: 0.3, pale: -0.9, blush: 1 }, 60);
  s.run(s.after(0.7, () => hime.feel({ ...looks.fear, pale: -0.3 }, 3)));
  ninja.start([[0.25, 17.7]], { gait: "dash", speed: 3.5, from: 3.3 });
  hime.start([[-0.45, 17.4]], { gait: "patter", speed: 3.5, from: 3.3 });
  const ahead = (t: number) => 17.6 + 1.5 * t;
  s.eye.cut((q, t) => {
    q.at.set(-0.55, 0.62, ahead(t));
    q.to.set(0.05, 1.12, ahead(t) - 4.6);
    q.fov = 48;
  });
  s.lens.rush = 0.12;
  yield 0.5;
  s.hud.film(true);

  // --- he has heard them
  s.say("there", oni);
  s.lens.rush = 0;
  oni.shown = true;
  oni.look(ninja);
  oni.put([0.0, 13.0], 0);
  blade.both = 1;
  oni.play({ ...wound, y: -0.05 }, 0.02);
  blade.lie.set(-0.45, 0.62, -0.7).normalize();
  oni.start([[0.05, 15.35]], { gait: "run", speed: 5.4, from: 5, stop: true, acc: 14 });
  s.sound.play("burst", 0.8, V(0, 1, 13.5), { rate: 0.8 });
  for (let i = 0; i < 26; i++) s.fx.smoke.emit(V(R(-1, 1), R(0.3, 2.2), R(13.6, 14.4)), V(R(-1.6, 1.6), R(0, 1), R(1.5, 4)), { life: R(0.8, 1.6), size: R(0.3, 0.6), grow: 0.9, alpha: 0.6, drag: 2, c: 0xf0e8dc });
  for (const f of flames) if (f.at.z > 12) f.lean.set(0, 0.8);
  s.eye.kick(0.4);
  yield 0.42;
  for (const f of flames) f.lean.set(0, 0);

  // --- PLAY: the blade that follows
  yield* s.beat("hall.run", undefined, { blade });
  yield* s.beat("hall.chase", undefined, { blade });
  s.hud.film(false);
  s.hud.boss("鬼面の武者");
  s.hud.goal("刃を弾け");
  ninja.halt();
  hime.halt();
  ninja.unfollow();
  for (const a of [ninja, hime]) s.unlink(a);
  ninja.put([0.12, 17.5], Math.PI);
  hime.put([-0.35, 18.75], Math.PI);
  hime.play("startle", 0.03);
  hime.feel("shock", 60);
  hime.look(oni);
  ninja.look(oni);
  ninja.feel("strain", 60);
  ninja.play({ ...poses.ready, lo: 0.3, lu: 0.1, lf: 0.6 }, 0.04);
  ninja.put([0.22, 17.5], Math.PI);
  oni.put([0.0, 14.9], 0);
  s.fx.smoke.clear();
  bank(11.4, 13.4, 60, { a: 0.7 });
  s.hud.ask("弾", "手甲で弾く", 0.62, true);
  s.eye.cut(fixed([-3.05, 0.86, 16.7], [0.1, 1.22, 16.45], 50, { creep: [0.03, 0, 0] }));
  s.run(oni.leap([0.0, 15.35], 0.25, 0.4));
  const hew: Part = { ...cleft, y: -0.12, bend: 0.26, nod: -0.3, twist: 0.3, turn: -0.2, ro: -0.05, ru: 0.02, rf: 0.85, lo: 0.25, lu: -0.05, lf: 0.75 };
  s.run(
    stroke(s, oni, blade, [
      [0.16, { ...raised, by: 0.2, bz: 0.1, twist: -0.4 }, [-0.55, 0.65, -0.6]],
      [0.42, { ...raised, by: 0.16, bz: 0.2, ay: 0, twist: -0.6 }, [-0.75, 0.6, -0.35]],
      [0.56, { ...hew, twist: -0.1, rf: 0.7 }, [-0.7, 0.2, 0.7], "in"],
      [0.62, hew, [-0.16, -0.08, 1], "line"],
      [4, hew, [-0.16, -0.08, 1]],
    ]),
  );
  // Forearm up beside his head: the plate meets the edge, the edge never meets him.
  const block: Part = { y: -0.12, z: -0.02, pitch: 0.06, bend: 0.12, nod: -0.06, yaw: 0.25, twist: 0.35, turn: -0.35, side: -0.06, az: 0.16, ax: 0.06, bz: -0.16, bx: 0.04, bp: 0.5, lo: 0.62, lu: 0.42, lf: 0.55, li: 1, lr: 1, lh: 1, le: -0.35, ro: 0.4, ru: -0.5, rf: 0.2, ri: 1, rr: 1 };
  yield 0.34;
  ninja.play(block, 0.04);
  s.slow(0.06, 0.5);
  yield* s.pause(0.28);
  yield* s.cutin({ who: ninja, line: "parry", shout: "手甲！", mood: { ...looks.roar, mouth: 0.2, teeth: 1 }, side: -1, a: 0x2a0a10, b: 0xe04a2a, hold: 0.7 });
  const plate = (o = V()) => ninja.p.where("handL", o).lerp(ninja.p.where("foreL", V()), 0.4);
  const grind = () => {
    plate(blade.mark);
    blade.mark.x -= 0.085;
    blade.mark.z -= 0.02;
    blade.bite = smoothstep(blade.lie.z, 0.2, 0.95);
  };
  s.each.add(grind);
  yield () => blade.lie.z > 0.94;
  s.hud.press("弾いた！");
  s.sound.play("clash", 1, blade.mark, { rate: 0.8 });
  s.sound.play("clap", 1, blade.mark, { rate: 0.6 });
  s.sound.play("heavy", 0.9, blade.mark, { rate: 1.2 });
  s.lens.ink = 1;
  s.real.run(s.real.after(0.085, () => (s.lens.ink = 0)));
  s.hit(0.13, 1.1);
  s.fx.strike(blade.mark, V(-0.6, 0.7, -0.4), 60, 1.25);
  s.fx.dust(ninja.pos, 22, { spread: 3, up: 0.25, size: 0.16, grow: 0.8, alpha: 0.4 });
  s.lens.split = 0.5;
  s.real.run(s.real.tween(0.35, (k) => (s.lens.split = 0.5 * (1 - k))));
  yield* s.beat("hall.parry", undefined, { blade });
  // Steel on steel; he gives a foot of floor and no more.
  let sing = 1,
    inFace = false;
  const sparks = s.run(
    (function* (): Script {
      for (;;) {
        // Always towards whoever is watching.
        for (let i = 0; i < (inFace ? 5 : 3); i++) s.fx.sparks.emit(blade.mark, inFace ? V(R(-0.9, 2.2), R(0.3, 2.9), R(-2.8, 0.4)) : V(R(-2.4, 0.4), R(0.2, 2.6), R(-0.5, 3)), { life: R(0.2, 0.5), w: R(0.004, 0.009), len: 0.03, power: R(4, 9), c: Math.random() < 0.4 ? 0xfff0c8 : 0xffa446 });
        s.fx.flash(V(blade.mark.x - (inFace ? 0.12 : 0.35), blade.mark.y + 0.1, blade.mark.z - (inFace ? 0.5 : 0.2)), 0xffb866, (inFace ? 0.9 : 1.3) * sing * R(0.5, 1), 14);
        yield 0.035;
      }
    })(),
  );
  const slid = ninja.pos.z,
    came = oni.pos.z;
  s.run(s.tween(0.75, (k) => ((ninja.pos.z = slid + 0.34 * k), (oni.pos.z = came + 0.34 * k)), "out"));
  s.run(s.after(0.1, () => s.snap("鬼面")));
  yield 0.4;
  inFace = s.close;
  s.hud.film(true);
  ninja.layer("strain", (t) => ({ side: 0.02 * Math.sin(t * 61), y: -0.15 }), 12);
  ninja.feel({ ...looks.strain, open: 0.8, wink: 0.3, slant: 0.9, iris: 0.8, gx: -0.6, mouth: 0.85, wide: 1.42, smile: -1.1, blush: 0.5 }, 60);
  oni.layer("strain", (t) => ({ side: 0.016 * Math.sin(t * 57) }), 12);
  s.eye.cut(
    s.close
      ? fixed([0.92, 0.76, 16.42], [-0.04, 0.95, 17.8], 42, { creep: [-0.07, -0.02, 0.16], blur: 0.05 })
      : // Down the length of the steel, from the end nobody wants to see.
        (q, t) => {
          q.at.copy(blade.mark).add(V(-0.62 + 0.05 * t, 0.36, 0.95));
          q.to.copy(blade.mark).add(V(0.12, 0.12, -1.6));
          q.fov = 52;
          q.focus = 0.9;
          q.blur = 0.1;
        },
  );
  s.sound.play("clash", 0.4, blade.mark, { rate: 0.6 });
  yield 0.85;

  // Away with it.
  s.each.delete(grind);
  s.stop(sparks);
  sing = 0;
  ninja.layer("strain", null, 30);
  oni.layer("strain", null, 30);
  s.eye.cut(fixed([-2.5, 0.42, 17.2], [0.05, 1.32, 16.5], 58));
  s.sound.play("clash", 1, blade.mark, { rate: 1.1 });
  s.sound.play("sweep", 0.8, blade.mark, { rate: 1.3 });
  s.fx.strike(blade.mark, V(-1.4, 1, 0), 34, 1);
  ninja.play(clip([[0, block], [0.09, { ...poses.fling, lo: 1, lu: 0.5, lf: 0.1, twist: 0.7 }, "out"], [0.9, { ...poses.fling, twist: 0.6 }]]), 0.02);
  ninja.feel({ ...looks.roar, mouth: 0.8 }, 60);
  blade.held = false;
  blade.bite = 0;
  s.eye.kick(0.6);
  oni.play({ ...bellow, bend: -0.35, pitch: -0.14, lo: 0.95, lu: 0.35, lf: 0.15, ro: 0.95, ru: 0.45, rf: 0.1, li: 0.1, lr: 0.1, ri: 0.1, rr: 0.1, lh: 0, rh: 0 }, 0.04);
  s.slow(0.3, 0.5);
  // Over and over, up into the dark, and into the lacquer.
  const flown = blade.mesh.position.clone(),
    spin0 = blade.mesh.quaternion.clone(),
    goal = V(-3.78, 2.05, 18.0),
    into = V(-0.93, -0.3, 0.2).normalize(),
    lodged = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), into),
    seat1 = goal.clone().addScaledVector(into, -1.62 * blade.size);
  const turns = new T.Quaternion();
  const flight = s.run(
    s.tween(
      0.72,
      (k) => {
        blade.mesh.position.lerpVectors(flown, seat1, k);
        blade.mesh.position.y += 1.15 * 4 * k * (1 - k);
        turns.setFromAxisAngle(V(0.2, 0.1, 1).normalize(), (1 - k) * Math.PI * 6);
        blade.mesh.quaternion.slerpQuaternions(spin0, lodged, smoothstep(k, 0, 0.5)).multiply(k < 1 ? turns.multiply(new T.Quaternion()) : turns.identity());
        blade.trail.add(blade.at(0.4), blade.at(1), 0.8);
      },
      "line",
    ),
  );
  for (let i = 0; i < 4; i++) s.run(s.after(0.08 + i * 0.15, () => s.sound.play("whoosh", 0.6, blade.mesh.position, { rate: 1.5 + 0.1 * i })));
  yield 0.3;
  s.eye.cut(chase(() => V(-1.75, 0.95, 13.9), () => blade.mesh.position.clone().lerp(goal, 0.72), 50));
  yield () => flight.done;
  s.sound.play("thud", 1, goal, { rate: 1.2 });
  s.sound.play("clash", 0.4, goal, { rate: 0.5 });
  s.fx.splinters(goal, 16, 0.8, 0xc0915c);
  s.eye.kick(0.4);
  const hum = s.time;
  const quiver = () => {
    const t = s.time - hum;
    blade.mesh.quaternion.copy(lodged).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.07 * Math.exp(-t * 3.4) * Math.sin(t * 52)));
  };
  s.each.add(quiver);
  yield 0.55;
  // He looks for it where he left it.
  yield* s.beat("hall.empty", function* () {
    s.eye.cut(fixed([0.35, 0.72, 17.9], [-0.02, 1.62, 15.7], 40, { creep: [0, 0, -0.05], blur: 0.05 }));
    ninja.shown = hime.shown = false;
    oni.look([0, 0.8, 17]);
    oni.play({ ...loom, bend: 0.3, nod: 0.35, lo: 0.28, lu: -0.1, lf: 0.72, ro: 0.28, ru: -0.1, rf: 0.72, li: 0.1, lr: 0.1, ri: 0.1, rr: 0.1, lh: 0, rh: 0, lt: -0.9, rt: -0.9 }, 0.12);
    yield 0.7;
    oni.look(goal);
    oni.layer("find", { turn: 0.5, tilt: 0.12 }, 8);
    yield 0.55;
  }, { blade, goal });

  // --- PLAY: over his own cushion, and a long throw
  oni.layer("find", null, 99);
  oni.look(goal);
  oni.put([-2.5, 16.4], -0.7);
  oni.play({ ...loom, lo: 0.3, lu: 0.4, lf: 0.7, ro: 0.3, ru: 0.4, rf: 0.7 }, 0.02);
  ninja.shown = hime.shown = true;
  s.hud.film(false);
  s.hud.boss(null);
  s.hud.goal("開門のレバーを射抜け");
  s.hud.tool("kunai");
  s.subject = ninja;
  const lever = s.props.make("lever"),
    pivot = V(-2.65, 2.35, 26.82);
  lever.position.copy(pivot);
  lever.scale.setScalar(1.15);
  lever.rotation.z = 0.42;
  s.add(lever);
  const knob = V(pivot.x - 0.3, pivot.y + 0.66, pivot.z - 0.03);
  yield* s.beat("hall.lever", undefined, { pivot });
  ninja.put([0.3, 17.6], 0);
  hime.put([-0.42, 17.1], 0);
  ninja.look();
  hime.look();
  ninja.play("stand");
  hime.play("stand");
  ninja.feel("strain", 40);
  hime.feel("fear", 40);
  s.link(ninja, "R", hime, "L").k = 1;
  ninja.start([[0.3, 0, 19.9], [0.25, 0.3, 20.35], [0.15, 0.42, 21.3]], { gait: "dash", speed: 3.7, from: 3.4, stop: false });
  hime.start([[-0.42, 0, 19.9], [-0.42, 0.3, 20.35], [-0.42, 0.42, 21.6]], { gait: "patter", speed: 3.6, from: 3.4, stop: false });
  s.eye.cut(follow(ninja, { back: 3.0, up: 1.45, side: 0.5, look: 1.15, ahead: 3.2, fov: 54, yaw: 0, lag: 8 }));
  yield 0.2;
  s.say("gate", hime);
  yield () => !ninja.moving;
  s.unlink(ninja);
  const kunai = s.props.make("kunai");
  kunai.scale.setScalar(1.7);
  hold(ninja, "R", kunai, { at: V(0, 0.05, 0.02), rot: new T.Euler(-Math.PI / 2, 0, 0) });
  s.sound.play("silk", 0.7, ninja.pos);
  const aloft: Part = { ...poses.aim, y: 0.04, ay: 0.17, az: 0.12, ap: 0.5, by: 0.12, bz: -0.16, bp: 1.1, bend: 0.02, pitch: 0.08 };
  s.run(ninja.leap([0.0, 0, 24.35], 0.92, 0.98, clip([[0, "leap"], [0.2, aloft], [2, aloft]])));
  ninja.look(knob);
  ninja.feel("keen", 60);
  yield 0.4;
  s.slow(0.05, 1.9);
  s.sound.haze(0.7);
  s.sound.level(0.35, 0.1);
  const from2 = V(ninja.pos.x - 0.3, ninja.pos.y + 0.95, ninja.pos.z + 0.35),
    sight = new Aim(from2, knob, 0.12, 0xffe2a0);
  s.add(sight.root);
  sight.to = 1;
  const spot = () => sight.update(1 / 60, V(0, 0, -1));
  s.each.add(spot);
  s.eye.glide(
    (q, t) => {
      q.at.set(ninja.pos.x - 0.86, ninja.pos.y + 1.05, ninja.pos.z - 1.9 + 0.12 * t);
      q.to.set(-1.75, 2.35, 26.8);
      q.fov = 50 - 9 * smoothstep(t, 0.2, 1.2);
    },
    0.3,
    "out",
  );
  s.hud.ask("投", "苦無でレバーを射る", 0.95, true);
  yield* s.pause(0.95);
  s.hud.press("見事");
  s.hud.use("kunai");
  sight.to = 0;
  ninja.play({ ...poses.cast, y: 0.03, ay: 0.12, az: 0.16, by: 0.16, bz: -0.2, bp: 1 }, 0.02);
  s.slow(0.2, 1.5);
  s.say("reach", ninja);
  release(s, kunai);
  s.sound.play("whoosh", 0.9, from2, { rate: 1.6 });
  s.sound.haze(0);
  // Along for the ride.
  ninja.shown = hime.shown = false;
  const line = V().subVectors(knob, from2),
    glint = s.fx.arc(0xdfe9ff, 1.6, 0.05);
  kunai.quaternion.setFromUnitVectors(V(0, 0, 1), line.clone().normalize());
  s.eye.cut((q) => {
    const d = line.clone().normalize();
    q.at.copy(kunai.position).addScaledVector(d, -0.74).add(V(0.2, 0.17, 0));
    q.to.copy(kunai.position).addScaledVector(d, 1.6);
    q.fov = 58;
    q.roll = 0.12;
  });
  s.lens.rush = 0.32;
  yield* s.tween(0.2, (k) => {
    kunai.position.copy(sight.curve(k));
    glint.add(kunai.position.clone().add(V(0.012, 0, 0)), kunai.position.clone().add(V(-0.012, 0, 0)));
  }, "line");
  s.lens.rush = 0;
  s.fx.drop(glint);
  s.each.delete(spot);
  sight.free();

  // --- the gate
  s.hud.film(true);
  s.eye.cut(fixed([-1.75, 2.35, 24.9], [-2.6, 2.55, 26.9], 34));
  s.hit(0.05, 0.4);
  s.sound.play("clash", 1, knob, { rate: 1.4 });
  s.sound.play("lever", 1, knob);
  s.fx.strike(knob, V(0.4, 0.6, -1), 30, 0.7);
  s.fx.flash(V(knob.x, knob.y, knob.z - 0.6), 0xffc070, 2, 12);
  const drop = kunai.position.clone();
  s.run(s.tween(0.7, (k) => (kunai.position.set(drop.x - 0.5 * k, drop.y + 0.5 * k - 3.4 * k * k, drop.z - 0.5 * k), kunai.rotation.set(9 * k, 5 * k, 0)), "line"));
  s.run(s.tween(0.32, (k) => (lever.rotation.z = lerp(0.42, -2.25, k)), "over"));
  yield 0.62;
  const door = { lift: 0, rising: true, indoors: true };
  const gate = node.gate,
    beams = new Shaft(s.fx.noise, { corners: [[-1.7, 0, 27.05], [1.7, 2.9, 27.05]], dir: [-0.06, -0.2, -1], length: 6.5, power: 0.05, colour: 0xa9c6ff, slices: 10 });
  s.add(beams.mesh);
  const raise = (dt: number) => {
    if (door.rising) door.lift = Math.min(2.8, door.lift + dt * (0.34 + 0.05 * Math.sin(s.time * 9)));
    gate.position.y = door.lift + (door.rising ? 0.006 * Math.sin(s.time * 47) : 0);
    beams.uniforms.uTime.value = s.time;
    beams.mesh.scale.y = Math.max(0.01, door.lift / 2.9);
    if (door.indoors) mood.x = 0.08 + 0.55 * smoothstep(door.lift, 0, 0.8);
    if (door.rising && Math.random() < 0.3) s.fx.dust(V(R(-1.6, 1.6), 2.9, 27.0), 1, { up: -0.6, spread: 0.1, size: 0.04, grow: 0.16, alpha: 0.35, floor: -1 });
  };
  s.each.add(raise);
  const works = s.run(
    (function* (): Script {
      for (;;) {
        s.sound.play("gears", 0.8, V(0, 3, 27), { rate: 0.9 });
        yield 1.6;
      }
    })(),
  );
  s.sound.play("gate", 0.9, V(0, 1, 27));
  s.sound.cue("hope", { now: true });
  s.sound.level(0.8, 0.2);
  ninja.shown = hime.shown = true;
  ninja.put([0.62, 0, 25.5], 0);
  hime.put([-0.62, 0, 25.0], 0);
  ninja.play("land", 0.02);
  hime.play("stand", 0.02);
  s.run(s.after(0.35, () => ninja.play("ready", 0.12)));
  hime.start([[-0.6, 25.85]], { gait: "patter", speed: 3, from: 2 });
  s.eye.cut(fixed([0.0, 0.52, 21.9], [0, 0.98, 27], 40, { creep: [0, -0.02, 0.16] }));
  yield 1.45;

  // --- he has found it
  s.subject = oni;
  oni.look();
  oni.put([-2.35, 17.55], -1.45);
  s.each.delete(quiver);
  blade.held = true;
  blade.both = 1;
  const rip: Part = { ...fists, y: -0.12, ax: 0.16, bx: 0.16, az: 0.22, bz: -0.24, pitch: -0.05, bend: 0.16, nod: -0.15, lo: 0.05, lu: 0.2, lf: 0.8, ro: 0.05, ru: 0.25, rf: 0.8 };
  oni.play(rip, 0.001);
  blade.lie.set(0.0, -0.22, 1).normalize();
  s.sound.level(1, 0.1);
  s.sound.cue("danger", { now: true });
  s.eye.cut(fixed([-4.75, 0.95, 15.5], [-2.95, 1.62, 17.6], 44, { creep: [0.04, 0, 0.02] }));
  s.sound.play("creak", 0.8, goal, { rate: 0.7 });
  yield 0.45;
  s.run(stroke(s, oni, blade, [[0.12, { ...rip, bend: -0.3, pitch: -0.14, lf: 0.35, rf: 0.35, lu: 0.4, ru: 0.45, bz: -0.35 }, [-0.1, 0.6, 0.8], "out"], [0.55, { ...wound, y: -0.08 }, [-0.5, 0.75, -0.4]]], 0.03));
  s.sound.play("snap", 1, goal, { rate: 0.6 });
  s.sound.play("draw", 1, goal, { rate: 0.8 });
  s.fx.splinters(goal, 26, 1.1, 0xc0915c);
  s.eye.kick(0.45);
  oni.turn(0.25, 12);
  oni.look([0, 1, 26]);
  yield 0.35;
  s.sound.play("armor", 1, oni.pos, { rate: 0.8 });
  yield 0.35;

  // --- as much sky as a hand is high
  s.eye.box = undefined;
  const prone: Part = { y: -0.3, pitch: 1.2, bend: -0.2, nod: -1.05, az: -0.25, bz: -0.3, ap: 1.2, bp: 1.2, lo: 0.45, lu: 0.75, lf: 0.5, ro: 0.45, ru: 0.75, rf: 0.5, li: 0.3, lr: 0.3, ri: 0.3, rr: 0.3 };
  door.lift = 0.42;
  s.subject = hime;
  ninja.put([0.46, 26.5], 0);
  hime.put([-0.46, 26.45], 0);
  ninja.look();
  hime.look();
  ninja.play({ ...prone, tilt: -0.1 }, 0.001);
  hime.play({ ...prone, tilt: 0.16 }, 0.001);
  ninja.feel({ ...looks.alert, mouth: 0.1 }, 60);
  hime.feel({ ...looks.fear, wet: 0.5 }, 60);
  oni.put([0.2, 19.2], 0);
  oni.play({ ...wound, y: -0.05 }, 0.02);
  blade.lie.set(-0.45, 0.62, -0.7).normalize();
  oni.start([[0.1, 24.3]], { gait: "run", speed: 3.6, from: 3 });
  s.eye.cut(fixed([0.14, 0.24, 29.9], [0, 0.42, 26], 36, { creep: [0, 0, -0.06] }));
  yield 0.55;
  // Behind them the floor has begun to jump.
  for (const a of [ninja, hime]) a.layer("glance", (t) => ({ turn: (a === hime ? 0.5 : -0.5) * smoothstep(t, 0, 0.15), y: -0.3 + 0.012 * Math.abs(Math.sin(t * 9)) }), 20);
  yield 0.4;
  hime.feel({ ...looks.shock, mouth: 0.9 }, 60);
  ninja.feel({ ...looks.strain }, 60);
  for (const a of [ninja, hime]) a.layer("glance", null, 20);
  yield 0.3;

  yield* s.beat("hall.last", function* () {
    // --- the cut that finds the wrong thing
    s.subject = ninja;
    const flat: Part = { ...prone, bend: -0.1, nod: -0.9, az: -0.3, bz: -0.34, lo: 0.2, lu: 1, lf: 0.2, ro: 0.2, ru: 1, rf: 0.2, li: 0, lr: 0, ri: 0, rr: 0 };
    const slip = (a: typeof ninja, x: number, z0: number, z1: number, time: number, lag: number): Script =>
      (function* (): Script {
        yield lag;
        a.look();
        a.play(clip([[0, "leap"], [time * 0.55, flat], [time, prone]]), 0.03);
        s.sound.play("silk", 0.7, a.pos);
        yield* s.tween(time, (k) => (a.pos.set(x, 0.42 * 4 * k * (1 - k) * (1 - k), lerp(z0, z1, k)), k > 0.6 && s.fx.dust(a.pos, 1, { spread: 0.4, alpha: 0.2 })), "out");
      })();
    door.lift = 0.98;
    door.rising = false;
    ninja.put([0.32, 25.35], Math.PI);
    hime.put([-0.55, 25.9], 0);
    ninja.play({ ...poses.ready, y: -0.1 }, 0.001);
    hime.play("ready", 0.001);
    ninja.look(oni);
    ninja.feel("strain", 60);
    oni.put([0.75, 22.3], 0);
    oni.start([[-0.4, 24.3]], { gait: "run", speed: 5.4, from: 5.4, acc: 20 });
    s.eye.cut(fixed([1.75, 0.5, 21.9], [-0.95, 1.42, 26.4], 56, { creep: [0, 0, 0.08] }));
    const under = [s.run(slip(hime, -0.75, 25.9, 28.9, 0.6, 0)), s.run(slip(ninja, 0.3, 25.5, 27.05, 0.46, 0.27))];
    const cocked: Part = { ...coil, twist: 0.85, lo: 0.6, ro: -0.35, y: -0.16, pitch: 0.1, bend: 0.24, nod: -0.05 };
    const wide: Part = { ...reap, twist: -0.55, turn: 0.3, y: -0.16, ro: 0.55, ru: 0.2, rf: 0.7, lo: 0.1, lu: 0.1, lf: 0.8, bz: -0.3 };
    s.run(
      stroke(s, oni, blade, [
        [0.2, cocked, [0.8, 0.3, -0.6]],
        [0.34, cocked, [0.86, 0.12, -0.5]],
        [0.44, { ...wide, twist: 0.1, ru: -0.2, lu: -0.2 }, [0.25, -0.12, 1], "in"],
        [0.53, wide, [-0.66, 0.34, 0.72], "line"],
        [0.64, { ...wide, twist: -0.8 }, [-0.95, 0.5, 0.0], "out"],
        [2, { ...wide, twist: -0.75 }, [-0.9, 0.55, -0.1]],
      ]),
    );
    yield 0.4;
    s.slow(0.1, 0.36);
    s.sound.play("sweep", 1, oni.pos, { rate: 0.8 });
    yield 0.075;
    // He meant it for them. It finds the rope.
    const hemp = new T.MeshStandardMaterial({ color: 0xb98f5a, roughness: 0.9, vertexColors: true, emissive: 0x150d06 }),
      upper = new Cord(56, 0.036, hemp, 7, 0.34),
      lower = new Cord(20, 0.036, hemp, 7, 0.34),
      split = V(-2.85, 2.8, 26.8);
    s.add(upper.mesh, lower.mesh);
    let since = 0,
      cut = false;
    const whip = (dt: number) => {
      if (cut) since += dt;
      const up = Math.min(2.1, 14 * since * since + 1.2 * since),
        sag = Math.min(1, since * 3.2);
      upper.set((k, o) => o.set(split.x + 0.5 * k * k * Math.sin(since * 21 - k * 5) * Math.min(1, since * 6), lerp(5.45, split.y + up, k), split.z - 0.42 * k * k * Math.min(1, since * 7)));
      lower.set((k, o) => o.set(split.x - 0.34 * sag * Math.sin(k * 3) * k, lerp(2.6, split.y, k) - sag * k * 0.75, split.z - 0.5 * sag * k * k));
    };
    whip(0);
    s.each.add(whip);
    node.cord.visible = false;
    blade.mark.copy(split);
    s.run(s.tween(0.05, (k) => (blade.bite = k), "line"));
    s.slow(0.11, 0.6);
    oni.halt();
    oni.put([-0.9, 24.55], 0);
    s.eye.cut(fixed([-4.1, 2.3, 24.7], [-2.62, 2.92, 26.8], 44, { creep: [0, 0.03, 0.02] }));
    yield* s.beat("hall.rope", function* () {
      yield () => blade.lie.x < -0.52;
      cut = true;
      s.stop(works);
      s.sound.play("snap", 1, split, { rate: 1.3 });
      s.sound.play("rope", 0.8, split, { rate: 1.6 });
      s.fx.splinters(split, 26, 0.8, 0xe0bd84);
      s.fx.flash(split.clone().add(V(0.3, 0, -0.5)), 0xd8e4ff, 1.6, 9);
      s.eye.kick(0.25);
      s.run(s.tween(0.05, (k) => (blade.bite = 1 - k), "line"));
      s.slow(0.14, 0.45);
      yield* s.pause(0.5);
    }, { blade, split });

    // --- and she is the one who pulls
    yield* s.beat("hall.gate", function* () {
      let v = 0,
        down = false;
      s.each.add((dt) => {
        if (down) return;
        v += 9.8 * dt;
        door.lift -= v * dt;
        if (door.lift > 0) return;
        door.lift = 0;
        down = true;
      });
      door.lift = 0.98;
      s.subject = hime;
      const haul: Part = { y: -0.13, z: -0.06, pitch: -0.36, bend: 0.2, nod: 0.02, turn: 0.6, ax: 0.05, bx: 0.05, az: 0.24, bz: 0.1, ap: -0.35, bp: -0.1, lo: 0.0, lu: -0.25, lf: 0.98, ro: 0.0, ru: -0.25, rf: 0.98, li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8 };
      for (const j of under) s.stop(j);
      hime.put([0.04, 28.08], Math.PI + 0.3);
      hime.play(haul, 0.001);
      hime.look();
      hime.p.blinks = ninja.p.blinks = false;
      hime.feel({ ...looks.strain, mouth: 0.75, wet: 0.7 }, 60);
      ninja.put([0.16, 27.0], -0.16);
      ninja.play({ ...flat, nod: -0.95 }, 0.001);
      ninja.look();
      ninja.feel({ ...looks.shock, mouth: 0.4 }, 60);
      const grip = s.link(ninja, "R", hime, "L");
      grip.k = 1;
      oni.shown = false;
      door.indoors = false;
      mood.x = 0.6;
      s.fx.smoke.clear();
      s.eye.cut(fixed([-2.75, 0.5, 28.25], [0.1, 0.62, 27.72], 44, { creep: [0.06, 0, 0] }));
      s.slow(0.13, 1.05);
      s.sound.play("gears", 0.9, V(0, 3, 27), { rate: 1.7 });
      yield 0.05;
      // Heels down, and back she goes.
      hime.play({ ...haul, pitch: -0.6, bend: 0.1, nod: 0.08, z: -0.12, y: -0.15, az: 0.34, bz: 0.26, ap: -0.55, bp: -0.45 }, 0.1);
      hime.feel({ ...looks.strain, mouth: 0.6, teeth: 1, wide: 1.25, squint: 0.35, wet: 0.7 }, 60);
      s.run(s.tween(0.34, (k) => ((ninja.pos.z = lerp(27.0, 27.98, k)), (hime.pos.z = lerp(28.08, 29.2, k))), "soft"));
      yield () => down;
      s.sound.play("heavy", 1, V(0, 0, 27), { rate: 0.7 });
      s.sound.play("crash", 1, V(0, 0, 27), { rate: 0.8 });
      s.sound.play("drum", 1, undefined, { rate: 0.6 });
      s.hit(0.06, 1.3);
      for (let i = 0; i < 26; i++) s.fx.smoke.emit(V(R(-1.7, 1.7), R(0.05, 0.2), R(27.7, 27.95)), V(R(-0.6, 0.6), R(0.1, 0.9), R(1.4, 3.4)), { life: R(0.7, 1.5), size: R(0.16, 0.3), grow: 0.9, alpha: 0.34, drag: 3, c: 0xb9b4b8 });
      s.fx.splinters(V(0, 0.06, 27.55), 18, 0.9);
      s.unlink(ninja);
      hime.play({ y: -0.36, z: -0.1, pitch: -0.5, bend: 0.3, nod: 0.1, az: 0.42, bz: 0.36, ax: 0.1, bx: 0.1, ap: -0.9, bp: -0.9, lo: 0.8, lu: 0.3, lf: 0.3, ro: 0.8, ru: 0.3, rf: 0.3 }, 0.06);
      hime.feel({ ...looks.shut, mouth: 0.2 }, 60);
      ninja.play({ ...prone, nod: -0.2, lo: 0.8, lu: 0.6, ro: 0.8, ru: 0.6 }, 0.05);
      yield 0.42;
    }, { door, under, prone, flat, blade });
  }, { blade, door, works, prone });

  // --- and nothing at all
  s.lens.fade = 0;
  s.sound.cue(undefined, { out: 0.25 });
  s.sound.bed("hall", 0);
  s.sound.bed("flame", 0);
  s.hud.boss(null);
  yield* s.pause(0.8);
  s.each.delete(raise);
  blade.free();
  oni.onStep = step;
  hime.p.blinks = ninja.p.blinks = true;
  for (const a of [ninja, hime, oni]) a.look();
}
