// The cell. A sleeping guard, a ring of keys at his belt, and a very long arm from the ceiling.
import * as T from "three";
import { Bubble, Cord, sag } from "../bits";
import { face, fixed, follow, move } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import { poses } from "../moves";
import { Shaft } from "../sky";
import type { Stage } from "../stage";
import { hold, release, rise, shut, V } from "./kit";
import { cell as place } from "./places";

/** Slumped on his barrel, short legs dangling. */
export const asleep = { y: 0.0, bend: 0.3, nod: 0.42, tilt: 0.16, side: 0.05, ax: 0.03, ay: 0.13, az: 0.21, ap: -0.15, bx: 0.03, by: 0.12, bz: 0.2, bp: -0.1, lo: 0.75, lu: -0.35, lf: 0.35, lt: 0.5, li: 0.9, lr: 0.9, lh: 0.6, ro: -0.3, ru: -0.52, rf: 0.8, ri: 0.85, rr: 0.85, rh: 0.6 };
const dangle = { ...poses.bat, spin: 2.55, nod: -0.4, lo: 0.24, lu: 0.72, lf: 0.6, li: 0.8, lr: 0.9, lh: 0.7, ro: 0.3, ru: 0.45, rf: 0.7, ri: 0.8, rr: 0.8, rh: 0.6 };

export function* cell(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("guard");
  const guard = s.cast.guard;
  yield* s.enter(place);
  s.fetch("corridor");
  const { gate, hatch } = s.node;
  s.hud.film(true);
  s.sound.bed("night", 0.35);
  s.sound.bed("flame", 0.4);
  s.sound.cue(undefined, { out: 1 });

  // --- who and what is here
  hime.put([-0.32, 7.15], 0.25);
  hime.shown = true;
  hime.play("clutch");
  hime.feel("sad");
  hime.look([0.1, 2.5, 9.5]);
  guard.put([1.16, 0.05, 2.9], Math.PI);
  guard.shown = true;
  guard.feel("sleep", 40);
  guard.play(asleep);
  guard.p.blinks = false;
  let breath = 0;
  guard.layer("breath", () => ({ bend: asleep.bend - 0.05 * Math.sin(breath), nod: asleep.nod + 0.05 * Math.sin(breath - 0.4), lu: asleep.lu + 0.03 * Math.sin(breath), ru: asleep.ru + 0.03 * Math.sin(breath) }), 40);
  const staff = hold(guard, "L", s.props.make("staff"), { slide: 0.12 }),
    dango = hold(guard, "R", s.props.make("dango"), { slide: 0.05, size: 1.25 });
  const keys = s.props.make("keys");
  keys.scale.setScalar(1.4);
  keys.position.set(-0.265, 0.0, -0.03);
  keys.rotation.set(0, 1.4, 0);
  guard.p.bones.hips.add(keys);
  const bubble = new Bubble();
  guard.p.bones.head.add(bubble.mesh);
  let swell = 1,
    snoring = true;
  const snore = (dt: number) => {
    bubble.uniforms.uTime.value = s.time;
    const was = breath;
    if (snoring) breath += dt * 2.05;
    const r = snoring ? 0.022 + 0.055 * swell * (0.5 + 0.5 * Math.sin(breath - 0.9)) : 0;
    bubble.mesh.scale.setScalar(Math.max(1e-4, r));
    bubble.mesh.position.set(0.045 + r * 0.55, 0.165 + r * 0.2, 0.335 + r * 0.72);
    if (snoring && Math.floor((breath + 0.6) / 6.283) !== Math.floor((was + 0.6) / 6.283)) s.sound.play("snore", 0.6, guard.pos, { vary: 0.06 });
  };
  s.each.add(snore);
  /** His sleep, for anybody who has plans for it. `loose` is how far the keys have slipped on the hook. */
  const doze = { bubble, keys, asleep, loose: { x: 0, y: 0, roll: 0 } };
  yield* s.beat("cell.sleep", undefined, doze);
  const beam = new Shaft(s.fx.noise, { corners: [[-0.92, 1.42, 8.12], [0.92, 2.52, 8.12]], dir: [-0.16, -1.06, -1.04], length: 3.3, power: 0.085 });
  s.add(beam.mesh);
  s.each.add(() => (beam.uniforms.uTime.value = s.time));

  // Nothing up there but dark.
  const attic = new T.Mesh(new T.BoxGeometry(1.8, 1.8, 2.2), new T.MeshBasicMaterial({ color: 0x020103, side: T.BackSide }));
  attic.position.set(1.04, 3.96, 2.6);
  s.add(attic);

  // --- moonlight
  s.subject = hime;
  s.eye.cut(move([[0.95, 1.02, 8.0], [-0.22, 1.12, 7.1], 40], [[0.72, 1.1, 8.0], [-0.3, 1.12, 7.1], 37], 5, { blur: 0.12 }));
  yield* rise(s, 0.9);
  s.hud.place(1, "座敷牢");
  yield 1.5;
  hime.layer("sigh", (t) => ({ bend: 0.18 + 0.12 * Math.sin(Math.min(t, 1.2) * 2.6), nod: 0.1 + 0.16 * Math.sin(Math.min(t, 1.2) * 1.3) }), 6);
  hime.look([0.1, 0.9, 8.6]);
  yield 1.5;
  hime.layer("sigh", null, 4);

  // --- the one with the keys
  s.subject = guard;
  s.eye.cut(fixed([0.22, 0.86, 0.85], [1.1, 0.82, 2.9], 37, { creep: [0.05, 0, 0.09], blur: 0.2 }));
  yield 2.7;

  // --- a board that is not nailed down
  s.eye.glide(fixed([0.3, 1.25, 0.95], [1.04, 2.72, 2.6], 40), 0.9);
  yield 0.85;
  s.sound.play("panel", 0.22, V(1, 3, 2.6), { rate: 1.25 });
  s.run(s.tween(0.75, (k) => (hatch.position.x = 1.04 - 0.82 * k), "soft"));
  for (let i = 0; i < 5; i++) s.fx.dust(V(1.04 + i * 0.05, 2.96, 2.5), 1, { up: -0.3, spread: 0.15, size: 0.03, grow: 0.12, alpha: 0.3 });
  yield 0.75;
  ninja.put([1.0, 3.95, 2.72], 0);
  ninja.shown = true;
  ninja.play(dangle);
  ninja.p.snap();
  ninja.feel("alert", 60);
  s.run(s.tween(0.5, (k) => (ninja.pos.y = 3.95 - 1.09 * k), "out"));
  yield 1.0;
  ninja.feel("keen");
  yield 0.5;
  yield* s.beat("cell.hang");

  // --- the longest arm in the castle
  s.hud.film(false);
  s.hud.goal("番人を起こさず、鍵を釣り上げろ");
  s.hud.sense(0.12);
  s.hud.tool("hook");
  s.subject = guard;
  s.run(s.tween(0.7, (k) => (ninja.pos.y = 2.86 - 0.1 * k)));
  s.eye.cut(move([[-1.25, 1.6, 0.1], [0.66, 1.78, 2.75], 60], [[-1.1, 1.52, 0.2], [0.72, 1.7, 2.75], 57], 5));
  const line = new Cord(14, 0.0032, new T.MeshStandardMaterial({ color: 0xf2e6c8, roughness: 0.6, emissive: 0x3a3020, vertexColors: true }), 5),
    barb = s.props.make("grapple");
  barb.scale.setScalar(0.42);
  s.add(line.mesh, barb);
  const goal = V(1.36, 2.3, 2.82),
    at = goal.clone(),
    speed = V();
  let caught = false,
    sway = 0.05;
  const rod = V();
  const fish = (dt: number) => {
    ninja.p.where("handL", rod, 0, 0, 0.03);
    const g = goal.clone().add(V(Math.sin(s.time * 2.3) * sway, 0, Math.cos(s.time * 1.7) * sway * 0.7));
    speed.addScaledVector(g.sub(at), 60 * dt).multiplyScalar(Math.exp(-9 * dt));
    at.addScaledVector(speed, dt);
    line.set(sag(rod, at, 0.02));
    barb.position.copy(at);
    barb.rotation.y += dt * 0.7;
    if (caught) {
      const { loose } = doze;
      keys.position.copy(at).add(V(loose.x, -0.035 + loose.y, 0));
      keys.rotation.set(Math.sin(s.time * 5) * 0.12, 1.3 + Math.sin(s.time * 1.1) * 0.5, Math.sin(s.time * 6.1) * 0.12 + loose.roll);
    }
  };
  s.each.add(fish);
  yield* s.beat("cell.fish");
  yield 0.45;
  s.hud.ask("釣", "鍵を釣り上げる");
  ninja.feel({ ...looks.keen, squint: 0.35 }, 10);
  yield* s.tween(2.0, (k) => (goal.y = 2.3 - 1.58 * k), "soft");
  s.hud.unask();
  yield 0.3;

  // Closer. Closer.
  const ring = V();
  const belt = () => guard.p.where("hips", ring, -0.265, 0, -0.03);
  belt();
  s.eye.cut(move([[2.02, 0.66, 3.42], [1.42, 0.5, 2.92], 32], [[1.95, 0.62, 3.36], [1.42, 0.48, 2.93], 28], 3, { blur: 0.3 }));
  at.set(ring.x + 0.05, ring.y + 0.5, ring.z);
  goal.set(ring.x + 0.05, ring.y + 0.09, ring.z + 0.03);
  sway = 0.075;
  yield 1.1;
  s.hud.sense(0.45);
  s.sound.play("keys", 0.22, ring, { rate: 1.3 });
  yield 0.35;
  // He talks in his sleep, and turns the other hip.
  s.say("dango", guard);
  guard.play({ ...asleep, side: -0.16, tilt: -0.2, roll: -0.06, nod: 0.3 }, 0.22);
  guard.feel({ ...looks.sleep, mouth: 0.3 }, 6);
  goal.add(V(-0.1, 0.16, 0));
  s.sound.play("keys", 0.3, ring);
  yield 0.9;
  s.eye.cut(face(ninja, [-0.34, -0.55, -1.35], 34, { yaw: 0, aim: [0, 0.02, 0], blur: 0.2, creep: [0.03, 0, 0.05] }));
  ninja.feel({ ...looks.strain, wet: 0.3 }, 20);
  yield* s.beat("cell.nerves", function* () {
    yield 1.35;
  });
  s.eye.cut(face(guard, [-0.5, -0.04, 1.75], 30, { aim: [0.02, -0.1, 0.1], blur: 0.22, creep: [0.02, 0, -0.04] }));
  swell = 2.0;
  belt();
  guard.p.where("head", goal, -0.12, 0.3, 0.46);
  sway = 0.03;
  yield 2.35;
  swell = 1.1;
  guard.feel("sleep", 6);
  guard.play(asleep, 0.3);
  s.eye.cut(move([[1.98, 0.62, 3.4], [1.42, 0.49, 2.92], 30], [[1.9, 0.58, 3.32], [1.42, 0.47, 2.92], 26], 2.4, { blur: 0.3 }));
  belt();
  s.hud.ask("釣", "鍵を釣り上げる", 0.95);
  at.set(ring.x + 0.05, ring.y + 0.4, ring.z + 0.05);
  goal.set(ring.x, ring.y + 0.04, ring.z);
  sway = 0.015;
  yield 1.05;
  s.hud.press();
  release(s, keys);
  keys.scale.setScalar(1.4);
  caught = true;
  s.sound.play("keys", 0.5, ring, { rate: 1.1 });
  yield* s.beat("cell.catch", undefined, doze);
  s.hud.sense(0.55);
  yield 0.45;

  // Up past the belly, the chin, the nose.
  s.eye.cut(face(guard, [-0.42, -0.02, 1.95], 34, { aim: [-0.05, -0.12, 0.1], blur: 0.18, creep: [0, 0, -0.12] }));
  swell = 2.3;
  sway = 0.02;
  const nose = guard.p.where("head", V(), -0.13, 0.4, 0.44);
  yield* s.tween(2.3, (k) => {
    goal.set(ring.x + 0.04, ring.y + 0.04, ring.z).lerp(nose, k);
    goal.x += 0.12 * Math.sin(Math.PI * k);
    goal.z -= 0.1 * Math.sin(Math.PI * k);
  }, "soft");
  // Pop.
  snoring = false;
  s.sound.play("pop", 0.9, guard.pos);
  s.sound.level(0, 0.05);
  s.fx.sparks.emit(bubble.mesh.getWorldPosition(V()), V(0, 0.6, -0.4), { c: 0xcfe2ff, power: 2, life: 0.25 });
  for (let i = 0; i < 10; i++) s.fx.sparks.emit(bubble.mesh.getWorldPosition(V()), V(Math.cos(i) * 0.8, Math.sin(i * 1.7) * 0.8, -0.5), { c: 0xcfe2ff, power: 2.4, life: 0.3, w: 0.006 });
  s.hud.sense(1);
  sway = 0;
  guard.layer("breath", null, 40);
  guard.play({ ...asleep, nod: 0.12, bend: 0.16, tilt: 0 }, 0.05);
  guard.feel({ ...looks.calm, open: 0.62, iris: 0.8, brow: 0.5, mouth: 0.1, gx: 0, gy: 0 }, 60);
  ninja.feel({ ...looks.shock, pale: 0.5 }, 60);
  ninja.play({ ...dangle, lo: 0.5, ro: 0.6, ru: 0.7, rf: 0.2, ri: 0, rr: 0, rh: 0 }, 0.03);
  hime.put([-0.85, 5.72], 2.75);
  hime.play({ ...poses.clutch, lu: 0.34, ru: 0.32, lf: 0.6, rf: 0.6 });
  hime.feel("shock", 60);
  hime.look(guard);
  yield 0.95;
  s.eye.cut(face(ninja, [-0.2, -0.6, -1.2], 32, { yaw: 0 }));
  yield 0.75;
  s.subject = hime;
  s.eye.cut(face(hime, [-0.1, 0.02, 0.98], 45));
  yield 0.75;
  hime.put([-0.95, 5.12], 2.6);
  s.subject = guard;
  s.eye.cut(face(guard, [-0.18, 0, 1.45], 30, { creep: [0, 0, -0.06], aim: [0, -0.04, 0] }));
  yield 0.8;
  yield* s.beat("cell.wake", undefined, doze);
  // ...and he is gone again.
  guard.feel({ ...looks.sleep, mouth: 0.25 }, 3.5);
  guard.play(asleep, 0.35);
  yield 0.65;
  snoring = true;
  breath = 0.2;
  swell = 1.2;
  guard.layer("breath", () => ({ bend: asleep.bend - 0.05 * Math.sin(breath), nod: asleep.nod + 0.05 * Math.sin(breath - 0.4) }), 6);
  s.sound.play("snore", 0.7, guard.pos);
  s.sound.level(1, 0.8);
  s.hud.sense(0.2);
  yield 0.8;

  // Got them.
  s.eye.cut(face(ninja, [-0.55, -0.62, -1.5], 40, { yaw: 0, aim: [0.05, -0.1, 0] }));
  ninja.play(dangle, 0.1);
  ninja.feel("smug", 10);
  yield* s.tween(0.75, (k) => goal.lerpVectors(nose, V(0.98, 2.02, 2.3), k), "soft");
  s.hud.press("釣れた");
  s.sound.play("keys", 0.6, at);
  yield* s.beat("cell.got");
  ninja.look();
  yield 0.75;
  s.each.delete(fish);
  line.mesh.visible = barb.visible = keys.visible = false;

  // Down without a sound; behind the bars, someone has been watching.
  s.hud.film(true);
  s.hud.sense(null);
  s.subject = ninja;
  hime.look(ninja);
  hime.feel("alert", 9);
  hime.play("clutch", 0.2);
  s.eye.cut(fixed([0.95, 1.16, 6.5], [-0.5, 0.98, 4.4], 42, { creep: [-0.03, 0, -0.06], blur: 0.1 }));
  ninja.put([-0.12, 2.6, 3.72], 0);
  ninja.play("fall");
  ninja.p.snap();
  ninja.feel("calm", 60);
  yield* ninja.leap([-0.12, 3.72], 0.0, 0.34);
  ninja.play("land", 0.03);
  s.sound.play("silk", 0.4, ninja.pos);
  yield 0.4;
  ninja.look(hime);
  yield* s.speak("whoisit", 0.1, hime);
  ninja.play({ ...poses.ready, ro: 0.2, ru: -0.05, rf: 0.85, lo: 0.3, lu: -0.1, lf: 0.8, bend: 0.12 }, 0.14);
  hold(ninja, "R", keys, { slide: -0.02, size: 1.1, rot: new T.Euler(1.5, 0, 0) });
  keys.visible = true;
  yield 0.5;
  yield* s.beat("cell.unlock", undefined, doze);
  s.sound.play("lock", 0.8, V(-0.5, 1, 4.5));
  yield 0.45;
  keys.removeFromParent();
  ninja.play("ready", 0.14);
  ninja.look();
  s.sound.play("cage", 0.65, V(0, 1, 4.6));
  s.run(s.tween(1.0, (k) => (gate.rotation.y = -1.75 * k), "soft"));
  ninja.start([[-0.66, 3.6]], { gait: "walk", speed: 1.1, face: 0.3 });
  hime.start([[-0.7, 5.9], [-0.3, 6.75]], { gait: "tiptoe", speed: 1.15 });
  yield 0.85;
  s.eye.glide(fixed([1.35, 1.02, 7.5], [-0.12, 0.8, 5.75], 38, { creep: [-0.03, -0.01, -0.02], blur: 0.12 }), 1.3);
  yield* ninja.go([[-0.35, 4.5], [-0.12, 5.55]], { gait: "walk", speed: 1.7 });

  // On one knee in the moonlight.
  hime.turn(Math.PI - 0.1, 7);
  ninja.play("bow", 0.16);
  ninja.turn(0, 10);
  yield 0.55;
  s.say("arrived", ninja);
  yield 1.05;
  ninja.play({ ...poses.kneel, nod: -0.3 }, 0.18);
  ninja.look(hime);
  ninja.feel("soft", 7);
  yield 1.25;
  s.subject = hime;
  hime.look(ninja);
  hime.feel({ ...looks.sad, wet: 1, blush: 0.4, brow: -0.15, slant: 0.1 }, 6);
  hime.play({ ...poses.clutch, lo: 0.4, lu: -0.62, lf: 0.1, ro: 0.4, ru: -0.62, rf: 0.1, li: 1, lr: 1, ri: 1, rr: 1, bend: 0.06 }, 0.2);
  s.eye.cut(face(hime, [0.42, -0.06, 1.55], 29, { yaw: Math.PI, blur: 0.3, creep: [-0.03, 0, -0.03], aim: [0, -0.05, 0] }));
  yield 0.4;
  yield* s.beat("cell.late", function* () {
    s.say("late", hime);
    hime.feel({ ...looks.keen, open: 0.95, tilt: 0.8, brow: -0.35, wet: 1, blush: 0.9, smile: -0.7, wide: 0.6 }, 12);
    yield 1.0;
    hime.turn(Math.PI - 0.6, 6);
    hime.look();
    yield 0.75;
    hime.turn(Math.PI - 0.1, 5);
    hime.look(ninja);
    hime.feel({ ...looks.soft, wet: 1, blush: 0.8, tilt: -0.7, brow: 0.35 }, 5);
    yield 2.1;
  });

  // An order, a hand, a wink.
  s.subject = ninja;
  ninja.play({ ...poses.stand, ro: 0.2, ru: -0.2, rf: 0.8, ri: 0.1, rr: 0.1, rh: 0, bend: 0.06 }, 0.2);
  ninja.feel("calm");
  hime.put([-0.24, 6.34], Math.PI);
  hime.play("demure", 0.02);
  s.eye.cut(fixed([1.08, 1.04, 6.5], [-0.14, 0.92, 5.76], 38, { creep: [-0.03, 0, -0.02], blur: 0.16 }));
  yield 0.4;
  s.say("follow", ninja);
  yield 1.35;
  s.eye.cut(fixed([-1.02, 0.72, 6.5], [-0.27, 0.56, 5.92], 27, { creep: [0.02, 0, -0.02], blur: 0.3 }));
  hime.start([[-0.2, 6.22]], { gait: "tiptoe", speed: 0.8, face: Math.PI });
  hime.play({ ...poses.demure, lo: 0.2, lu: -0.2, lf: 0.8, li: 0.2, lr: 0.2 }, 0.18);
  const hands = s.link(ninja, "R", hime, "L");
  yield 1.15;
  hands.k = hands.to = 0;
  hime.put([-0.9, 6.9], Math.PI - 0.5);
  ninja.look([-0.05, 0.98, 7.3]);
  s.eye.cut(face(ninja, [-0.16, 0.0, 1.62], 33, { yaw: 0, blur: 0.3, aim: [0, -0.05, 0], creep: [0, 0, -0.03] }));
  ninja.play({ ...poses.hush, ro: 0.42, ru: -0.62, rf: 0.4, ri: 0.4, rr: 0.4, rh: 0.2, lo: -0.08, lu: 0.42, lf: 0.62, li: 0, lr: 1, lh: 1, le: 0.4 }, 0.12);
  yield 0.3;
  ninja.feel({ ...looks.calm, wink: 1 }, 14);
  yield 0.85;
  s.subject = hime;
  hime.feel({ ...looks.joy, wet: 0.5, blush: 0.8 }, 12);
  hime.put([-0.24, 6.3], Math.PI);
  ninja.put([-1.2, 5.3], 0.6);
  hime.look([-0.1, 0.95, 4.9]);
  s.eye.cut(face(hime, [0.16, -0.01, 1.42], 33, { yaw: Math.PI, blur: 0.3, aim: [0, -0.05, 0] }));
  hime.layer("nod", (t) => ({ nod: 0.3 * Math.max(0, Math.sin(t * 11)) * (t < 0.6 ? 1 : 0) }), 20);
  yield 0.95;
  hime.layer("nod", null);
  ninja.feel("keen");

  // Past the barrel, one board at a time.
  s.hud.film(false);
  s.hud.sense(0.3);
  s.hud.goal("姫を連れて、奥の門へ");
  ninja.put([-0.1, 4.2], Math.PI);
  hime.put([0.0, 4.95], Math.PI);
  ninja.play("stand");
  hime.play("demure");
  ninja.look();
  hime.look();
  ninja.start([[-0.22, 3.2], [-0.24, 1.6], [-0.1, 0.35]], { gait: "sneak", speed: 0.8 });
  hime.follow(ninja, 0.7, 0, "tiptoe", 1.6);
  s.eye.cut(follow(ninja, { back: 2.4, up: 1.62, side: 0.62, look: 0.8, ahead: 1.2, fov: 52, yaw: Math.PI, lag: 6 }));
  yield () => hime.pos.z < 2.92;
  // Something smells sweet.
  hime.unfollow();
  hime.halt();
  hime.speed = 0;
  hime.play("stand", 0.12);
  hime.look(dango.getWorldPosition(V()));
  hime.feel({ ...looks.alert, iris: 1.25, open: 1.15 }, 20);
  yield 0.55;
  s.hud.film(true);
  s.subject = hime;
  s.eye.cut(fixed([0.02, 0.92, 0.95], [0.62, 0.8, 2.6], 39, { creep: [0.03, 0, 0.03], blur: 0.12 }));
  hime.turn(Math.PI / 2 - 0.1, 7);
  ninja.put([-0.3, 0.4], Math.PI);
  yield 0.35;
  yield* hime.go([[0.44, 2.36]], { gait: "tiptoe", speed: 0.9, face: Math.PI * 0.72 });
  // Is he looking? He is not looking.
  hime.look(ninja);
  hime.feel({ ...looks.alert, gx: 0.6, open: 0.9 }, 20);
  hime.play({ ...poses.stand, ro: 0.3, ru: 0.0, rf: 0.9, ri: 0.3, rr: 0.4, bend: 0.1, lo: 0.5, lu: -0.3, lf: 0.2 }, 0.16);
  yield 0.6;
  hold(hime, "R", dango, { slide: 0.05, size: 1.25 });
  s.sound.play("silk", 0.35, hime.pos, { rate: 1.5 });
  guard.play({ ...asleep, ri: 1, rr: 1 }, 0.1);
  hime.play({ ...poses.stand, ro: 0.02, ru: 0.28, rf: 0.62, ri: 0.9, rr: 0.9, rh: 0.7, re: 0.5, lo: 0.4, lu: -0.5, lf: 0.3 }, 0.12);
  hime.feel({ ...looks.joy, mouth: 0.25 }, 14);
  hime.look();
  hime.turn(Math.PI - 0.35, 8);
  yield 0.55;
  // The hero turns round to an unscheduled snack.
  ninja.toward(hime, 9);
  ninja.look(hime);
  s.eye.cut(fixed([-1.2, 1.0, 2.9], [0.05, 0.8, 1.68], 43, { creep: [0.03, 0, -0.02], blur: 0.05 }));
  ninja.play({ ...poses.frozen, lo: 0.6, ro: 0.6 }, 0.05);
  ninja.feel({ ...looks.shock, mouth: 0.1 }, 40);
  hime.layer("munch", (t) => ({ nod: 0.05 + 0.05 * Math.sin(t * 15), squash: 0.012 * Math.sin(t * 15) }), 14);
  yield 1.0;
  // Out they go, all three of them as happy as they will ever be.
  s.eye.cut(fixed([-1.05, 0.86, -0.12], [0.3, 0.8, 2.1], 48, { creep: [-0.03, 0, 0], blur: 0.06 }));
  hime.put([0.2, 2.3], Math.PI);
  ninja.put([0.06, 1.55], Math.PI);
  ninja.play({ ...poses.tug, yaw: 0, pitch: 0.12, ro: 0.34, ru: -0.2, rf: 0.75, lo: 0.45, lu: -0.5, lf: 0.3 }, 0.05);
  ninja.feel({ ...looks.strain, teeth: 0.4 }, 60);
  ninja.look();
  s.link(ninja, "L", hime, "L");
  ninja.start([[0.05, -0.25]], { gait: "sneak", speed: 1.0, stop: false });
  hime.follow(ninja, 0.66, 0, "tiptoe", 2.4);
  yield 1.15;
  s.sound.play("panel", 0.3, V(0, 1, -0.4));
  yield 0.55;
  yield* shut(s);
  s.unlink(ninja);
  hime.layer("munch", null);
  dango.removeFromParent();
  staff.removeFromParent();
  bubble.mesh.removeFromParent();
  guard.p.blinks = true;
  guard.layer("breath", null, 99);
  line.free();
}
