// Nowhere to run and nothing to hide behind. So the two of them become a wall.
import * as T from "three";
import { Veil } from "../bits";
import { face, fixed, follow } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import { gaits, poses, reversed } from "../moves";
import type { Stage } from "../stage";
import { lantern, light, pole, shut, V, watch } from "./kit";
import { corridor as place } from "./places";

const WALL = -1.5,
  HIM = 25.64,
  HER = 26.4;
const back = reversed(gaits.amble);

export function* hide(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("guard");
  const guard = s.cast.guard;
  if (s.place?.set !== place.set || !s.room) {
    yield* s.enter(place);
    ninja.put([-0.3, 19.9], -0.5);
    hime.put([-0.98, 20.0], 1.0);
    ninja.shown = hime.shown = true;
    s.lens.fade = 1;
  }
  s.fetch("deadend");
  const { endB0, endB1 } = s.node;
  const span: [number, number] = [25.13, 26.9],
    tall: [number, number] = [0.15, 1.8];
  const veil = new Veil(s.photo(V(WALL, (tall[0] + tall[1]) / 2, (span[0] + span[1]) / 2), V(1, 0, 0), span[1] - span[0], tall[1] - tall[0]), WALL, span, tall);
  veil.mesh.visible = false;
  veil.mesh.userData.veil = true;
  s.add(veil.mesh);
  s.each.add((dt) => veil.mesh.visible && veil.update(dt, s.time));
  // Beyond the far doors there is only dark.
  const dark = new T.Mesh(new T.BoxGeometry(3.4, 3, 3), new T.MeshBasicMaterial({ color: 0x020103, side: T.BackSide }));
  dark.position.set(0, 1.4, 30.52);
  s.add(dark);

  // --- on, softly
  s.subject = ninja;
  s.hud.film(false);
  s.hud.goal("奥の扉へ");
  s.hud.sense(0.08);
  s.sound.cue("explore", { in: 1.5 });
  s.sound.level(0.7, 1);
  ninja.play("stand", 0.14);
  hime.play("demure", 0.14);
  ninja.feel("keen");
  hime.feel("calm");
  ninja.look();
  hime.look();
  ninja.start([[0.02, 21.3], [0.0, 25]], { gait: "sneak", speed: 1.5 });
  hime.follow(ninja, 0.85, 0, "tiptoe", 2.8);
  s.eye.glide(follow(ninja, { back: 2.7, up: 1.6, side: 0.62, look: 0.86, ahead: 1.4, fov: 52, yaw: 0, lag: 6 }), 1.1);
  yield 1.5;

  // --- light under the door
  const slit = (w: number, h: number, x: number, y: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ ...light, color: 0x000000 }));
    m.position.set(x, y, 28.9);
    s.add(m);
    return m.material;
  };
  const slits = [slit(0.016, 2.05, 0, 1.08), slit(2.9, 0.03, 0, 0.03)];
  const torch = (s.fx.torch = { at: V(0.1, 0.8, 29.35), c: new T.Color(0xff9a45), k: 0 });
  let near = 0;
  const seep = () => {
    const f = near * (1 + 0.12 * Math.sin(s.time * 12) * Math.sin(s.time * 5));
    for (const m of slits) m.color.setRGB(5.5 * f, 2.4 * f, 0.7 * f);
    torch.k = 0.75 * f;
  };
  s.each.add(seep);
  s.run(s.tween(1.7, (k) => (near = k), "in"));
  const tread = s.run(
    (function* (): Script {
      for (let i = 0; i < 9; i++) {
        s.sound.play("wood", 0.16 + 0.07 * i, V(0, 0, 32 - i * 0.35), { rate: 0.72, vary: 0.05 });
        yield 0.52;
      }
    })(),
  );
  yield 0.75;
  s.hud.sense(0.5);
  s.sound.level(0.12, 0.5);
  ninja.halt();
  hime.unfollow();
  hime.halt();
  ninja.play("halt", 0.08);
  hime.play({ ...poses.clutch, bend: 0.05 }, 0.12);
  hime.feel("alert", 14);
  s.hud.film(true);
  s.eye.cut((q, t) => {
    q.at.set(0.62, 1.16, ninja.pos.z - 1.5 + 0.06 * t);
    q.to.set(0.0, 1.02, 29);
    q.fov = 36 - 1.6 * t;
    q.blur = 0.1;
    q.focus = 5.5;
  });
  yield 1.15;
  s.eye.cut(face(ninja, [0.35, -0.05, 1.45], 31, { yaw: 0, blur: 0.22, creep: [0, 0, -0.08] }));
  ninja.feel({ ...looks.keen, squint: 0.3, wet: 0.2 }, 18);
  yield 0.6;
  s.say("here", ninja);
  ninja.turn(-0.7, 10);
  yield 0.55;

  // --- become a wall
  s.hud.film(false);
  s.hud.goal("見つかるな");
  s.hud.sense(0.62);
  ninja.put([-0.15, 24.5], -1.0);
  hime.put([-0.35, 23.9], -0.4);
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  ninja.feel("keen", 60);
  hime.feel("fear", 30);
  ninja.start([[-0.7, 25.2], [-1.12, HIM]], { gait: "run", speed: 2.7 });
  hime.start([[-0.5, 24.9], [-0.72, 25.9], [-1.12, HER]], { gait: "patter", speed: 3.2 });
  const wide = fixed([1.33, 1.02, 24.75], [-1.5, 0.72, 25.93], 55);
  s.eye.cut(wide);
  s.hud.ask("隠", "壁に化ける", 1.15, true);
  yield 0.45;
  hands.to = 0;
  yield 0.2;
  ninja.turn(Math.PI / 2, 13);
  hime.turn(Math.PI / 2, 12);
  ninja.play("pouch", 0.06);
  yield 0.32;
  hime.play({ ...poses.clutch, lo: 0, ro: 0 }, 0.08);
  hime.feel("shut", 20);
  ninja.play({ ...poses.fling, lo: 0.7, lu: 0.7, ro: 0.7, ru: 0.75, rf: 0.2 }, 0.05);
  ninja.p.where("handR", veil.from);
  veil.bumps = [
    { y: 1.16, z: HIM, r: 0.5, out: 0.84 },
    { y: 1.13, z: HER, r: 0.5, out: 0.85 },
  ];
  veil.mesh.visible = true;
  s.sound.play("silk", 0.8, ninja.pos, { rate: 0.8 });
  s.sound.play("whoosh", 0.35, ninja.pos, { rate: 1.3 });
  s.run(s.tween(0.34, (k) => (veil.spread = k), "line"));
  yield 0.18;
  s.hud.press();
  yield 0.16;
  const pins = [span[0] + 0.03, span[1] - 0.03].map((z, i) => {
    const m = new T.Mesh(new T.ConeGeometry(0.013, 0.13, 6), new T.MeshStandardMaterial({ color: 0xb8c0d0, metalness: 0.7, roughness: 0.35, emissive: 0x1a1c22 }));
    m.rotation.set(0.25 * (i ? 1 : -1), 0, 1.9);
    m.position.set(WALL + 0.06, tall[1] - 0.03, z);
    m.visible = false;
    s.add(m);
    return m;
  });
  for (const m of pins) {
    m.visible = true;
    s.sound.play("snap", 0.4, m.position, { rate: 1.5 });
    veil.jolt = 1;
    yield 0.09;
  }
  const still = { lo: 0.02, lu: -0.7, lf: 0.25, ro: 0.02, ru: -0.7, rf: 0.25, bend: 0, twist: 0 };
  ninja.play(still, 0.1);
  hime.play({ ...still, bend: 0.03 }, 0.1);
  yield 0.35;
  yield* s.beat("hide.still", undefined, { veil });
  // One foot too many.
  hime.layer("toes", { ax: 0.09, az: 0.13, ay: 0 }, 60);
  yield 0.15;
  s.sound.play("silk", 0.2, hime.pos, { rate: 1.6 });
  hime.layer("toes", null, 13);
  yield 0.2;

  // --- the man with the lantern
  s.sound.play("panel", 0.65, V(0, 1, 29), { rate: 0.85 });
  s.stop(tread);
  s.each.delete(seep);
  for (const m of slits) m.color.set(0);
  s.fx.torch = undefined;
  s.run(
    s.tween(0.55, (k) => {
      endB0.position.x = -1.5 - 1.3 * k;
      endB1.position.x = 1.5 + 1.3 * k;
    }),
  );
  guard.put([0.05, 29.3], Math.PI);
  guard.shown = true;
  guard.feel({ ...looks.calm, open: 0.7, brow: -0.2 }, 60);
  guard.play({ ...poses.stand, bend: -0.08 });
  guard.layer("lamp", watch.lamp, 40);
  const lamp = lantern(s, guard, "L", 0.85);
  // His staff walks beside him, and points where he points it.
  const staff = pole(s, guard);
  guard.layer("pole", watch.pole, 40);
  s.sound.cue("danger", { in: 0.3 });
  s.sound.level(0.45, 1);
  s.hud.sense(0.7);
  guard.start([[-0.12, 27.4], [-0.16, 23.2]], { gait: "amble", speed: 1.12 });
  yield () => guard.pos.z < 26.3;
  s.hud.sense(0.82);
  yield () => guard.pos.z < 24.05;
  s.hud.sense(0.4);
  yield 0.55;
  // ...hm?
  s.hud.sense(0.9);
  guard.start([[-0.2, 25.75]], { gait: back, speed: 1.15, face: Math.PI });
  yield () => !guard.moving;
  guard.turn(-Math.PI / 2, 6);
  guard.feel({ ...looks.calm, open: 0.8, squint: 0.5, tilt: 0.5, brow: 0.15 }, 9);
  yield 0.45;

  // Three noses, one cloth.
  const under = (on: boolean) => {
    guard.shown = !on;
    veil.mesh.visible = !on;
    for (const m of pins) m.visible = !on;
    s.glow.uniforms.uMood.value.set(on ? 0.35 : 1, on ? 0.3 : 1, 1);
    s.place = on ? { ...place, fill: 0.8 } : place;
    s.fx.torch = on ? glim : lampTorch;
  };
  const lampTorch = s.fx.torch;
  const glim = { at: V(-0.1, 1.2, 25.8), c: new T.Color(0xff9a45), k: 0.3 };
  s.hud.film(true);
  s.subject = guard;
  ninja.shown = hime.shown = veil.mesh.visible = false;
  for (const m of pins) m.visible = false;
  guard.put([0.22, 25.85], -Math.PI / 2);
  guard.play({ ...poses.stand, bend: 0.26, nod: -0.1, z: 0.05, ro: 0.0, ru: 0.2, rf: 0.62, ri: 0.8, rr: 0.8, rh: 0.4 }, 0.16);
  s.eye.cut(face(guard, [-0.12, -0.1, 1.5], 40, { yaw: -Math.PI / 2, aim: [0, -0.12, 0], creep: [0.03, 0, -0.05], blur: 0.14, lag: 3 }));
  yield* s.beat("hide.odd", function* () {
    s.say("odd", guard);
    guard.layer("peer", (t) => ({ turn: 0.28 * Math.sin(t * 1.5), side: 0.07 * Math.sin(t * 1.5), tilt: 0.1 * Math.sin(t * 0.9) }), 5);
    yield 1.75;
  });
  ninja.shown = hime.shown = true;
  under(true);
  s.subject = hime;
  const spot = V(0.5, 1.1, 25.6);
  const sweep = () => {
    spot.set(0.4, 1.12, 26 + 0.75 * Math.sin(s.time * 1.9));
    glim.at.set(-0.15, 1.2, 26 + 0.6 * Math.sin(s.time * 1.9));
  };
  s.each.add(sweep);
  ninja.watch = hime.watch = spot;
  ninja.feel({ ...looks.alert, open: 1.12, mouth: 0, smile: -0.3, wet: 0.4 }, 60);
  hime.feel({ ...looks.fear, mouth: 0.0, smile: -0.8, pale: 0.3 }, 60);
  s.eye.cut(fixed([-0.02, 1.07, 26.02], [-1.2, 1.0, 26.02], 43, { creep: [-0.02, 0, 0], blur: 0.05 }));
  yield* s.beat("hide.under", function* () {
    yield 2.55;
  }, { under, veil, spot });
  yield* s.linger();

  // Knock, knock. That is not what a wall sounds like.
  under(false);
  s.subject = guard;
  guard.layer("peer", null, 8);
  guard.put([0.34, 25.6], -Math.PI / 2);
  guard.play({ ...poses.stand, bend: 0.16 }, 0.05);
  guard.layer("pole", { ...watch.pole, ro: 0.3, ru: -0.1, rf: 0.55 }, 12);
  s.eye.cut(fixed([-0.2, 1.05, 23.75], [-0.2, 0.92, 25.7], 42, { creep: [0, 0, 0.05], blur: 0.05 }));
  // The end of his staff finds the one spot in the wall that has a plate on it.
  const plate = V(-0.6, 1.2, HIM - 0.04);
  let gap = 0.2;
  const poke = () => {
    staff.aim.subVectors(plate, staff.fist);
    staff.slide = staff.aim.length() - 0.95 - gap;
  };
  s.each.add(poke);
  yield 0.55;
  for (let i = 0; i < 2; i++) {
    yield* s.tween(0.07, (k) => (gap = 0.13 * (1 - k)), "in");
    s.sound.play("clash", 0.24, plate, { rate: 2.1 });
    veil.jolt = 1.4;
    for (let j = 0; j < 5; j++) s.fx.sparks.emit(plate, V(0.7, 0.9 - j * 0.3, -0.6), { power: 7, life: 0.2 });
    yield* s.tween(0.22, (k) => (gap = 0.13 * k), "out");
  }
  s.each.delete(poke);
  staff.rest();
  guard.layer("pole", watch.pole, 8);
  guard.feel({ ...looks.alert, brow: 0.7, tilt: 0, gx: 0 }, 22);
  guard.layer("puzzle", { tilt: 0.34, nod: -0.05 }, 9);
  yield 0.75;
  under(true);
  s.subject = ninja;
  s.eye.cut(fixed([-0.2, 1.1, 25.72], [-1.2, 1.03, 25.72], 42, { blur: 0.12 }));
  ninja.feel({ ...looks.strain, wet: 1, teeth: 0.6, pale: 0.3 }, 60);
  ninja.look();
  hime.look(ninja);
  yield 0.5;
  // That is.
  ninja.play({ ...still, ro: 0.72, ru: 0.12, rf: -0.45, ri: 1, rr: 1, rh: 1 }, 0.06);
  yield 0.24;
  for (let i = 0; i < 2; i++) {
    ninja.layer("rap", { rf: -0.75, ro: 0.62 }, 60);
    yield 0.06;
    s.sound.play("wood", 0.5, ninja.pos, { rate: 1.25 });
    ninja.layer("rap", null, 30);
    yield 0.2;
  }
  ninja.feel({ ...looks.smug, wet: 0.6 }, 9);
  yield 0.55;
  under(false);
  ninja.play(still);
  s.subject = guard;
  guard.layer("puzzle", null, 8);
  guard.play({ ...poses.stand, bend: 0.05, ro: 0.3 }, 0.12);
  guard.feel({ ...looks.calm, open: 0, happy: 0.3, smile: 0.5 }, 12);
  guard.layer("yes", (t) => ({ nod: 0.26 * Math.max(0, Math.sin(t * 8)) }), 20);
  s.eye.cut(face(guard, [0.55, -0.05, 1.2], 36, { yaw: -Math.PI / 2, blur: 0.14 }));
  ninja.shown = hime.shown = veil.mesh.visible = false;
  yield 0.85;
  guard.layer("yes", null);

  // --- he is leaving. The evidence is, too.
  s.hud.film(false);
  s.hud.sense(0.55);
  s.eye.cut(wide);
  ninja.shown = hime.shown = veil.mesh.visible = true;
  yield* s.beat("hide.leave", undefined, { veil, lamp, staff, span, tall });
  guard.feel("calm", 9);
  guard.start([[-0.05, 25.0], [-0.1, 23.75]], { gait: "amble", speed: 1.05 });
  yield 1.0;
  const stick = new T.Mesh(new T.CylinderGeometry(0.0095, 0.007, 0.3, 8), new T.MeshStandardMaterial({ color: 0xf0cd9a, roughness: 0.7, emissive: 0x3a2612 }));
  s.add(stick);
  s.hud.film(true);
  lamp.power = 2.2;
  s.eye.cut(fixed([-0.02, 0.2, 25.56], [-1.0, 0.1, 26.16], 38, { creep: [0.02, 0, 0], blur: 0.03 }));
  s.run(
    s.tween(1.0, (k) => {
      const fall = Math.min(1, k * 2.6),
        roll = Math.max(0, k - 0.38);
      stick.position.set(-1.0 + 0.7 * roll, 0.42 * (1 - fall * fall) + 0.01 + 0.05 * Math.abs(Math.sin(roll * 22)) * Math.max(0, 1 - roll * 2.6), HER - 0.26 + 0.06 * roll);
      stick.rotation.set(Math.PI / 2 - 0.6 * (1 - fall) + 0.2 * Math.sin(roll * 22) * Math.max(0, 1 - roll * 2.6), 0, 0.25 + 0.5 * roll);
    }, "line"),
  );
  yield 0.39;
  s.sound.play("stick", 0.8, stick.position, { rate: 1.3 });
  yield 0.75;
  s.hud.film(false);
  s.hud.sense(0.95);
  lamp.power = 0.85;
  s.eye.cut(wide);
  yield () => !guard.moving;
  guard.feel("alert", 30);
  guard.play({ ...poses.frozen, lo: 0.2 }, 0.05);
  yield 0.35;
  guard.turn(-0.25, 8);
  guard.look(stick.position.clone());
  yield 0.4;
  s.hud.film(true);
  under(true);
  s.eye.cut(fixed([-0.12, 1.07, 26.0], [-1.2, 1.0, 26.0], 43, { blur: 0.05 }));
  ninja.look(hime);
  hime.look();
  hime.feel({ ...looks.fear, gx: -0.8, open: 1.25, mouth: 0.1, smile: -0.9 }, 60);
  ninja.feel({ ...looks.shock, mouth: 0.15 }, 60);
  yield 0.55;
  ninja.look();
  ninja.feel({ ...looks.shut, round: 1, brow: 0.6, wet: 0.6 }, 20);
  ninja.layer("mew", (t) => ({ nod: -0.12 * Math.sin(Math.min(1, t * 1.6) * Math.PI) }), 20);
  yield* s.speak("nyan", 0.32, ninja);
  ninja.layer("mew", null);
  under(false);
  s.subject = guard;
  s.eye.cut(face(guard, [0.18, -0.04, 1.5], 33, { yaw: -0.25, blur: 0.2 }));
  guard.look();
  guard.feel({ ...looks.calm, squint: 0.7, tilt: 0.6, brow: -0.2 }, 60);
  yield 0.5;
  guard.feel({ ...looks.soft, blush: 0.6 }, 7);
  guard.play({ ...poses.stand, bend: 0.03 }, 0.2);
  yield* s.speak("cat", 0.05, guard);
  guard.turn(Math.PI, 5);
  yield 0.35;

  yield* s.beat("hide.sneeze", function* (): Script {
    // --- dust
    under(true);
    s.subject = hime;
    s.sound.level(0.1, 0.4);
    s.eye.cut(fixed([-0.12, 1.07, 26.02], [-1.2, 1.0, 26.02], 43, { creep: [-0.035, 0, 0.03], blur: 0.05 }));
    glim.k = 0.24;
    hime.look();
    ninja.feel({ ...looks.shut, smile: 0.5, mouth: 0.15 }, 10);
    hime.feel({ ...looks.shut, smile: 0.6 }, 10);
    ninja.layer("phew", (t) => ({ squash: -0.05 * Math.min(1, t * 2), nod: 0.14 * Math.min(1, t * 2) }), 9);
    s.run(
      (function* (): Script {
        for (let i = 0; i < 12; i++) {
          s.fx.dust(V(-0.86, 1.62, HER - 0.05), 1, { up: -0.55, spread: 0.06, size: 0.018, grow: 0.05, alpha: 0.4, life: 1.6 });
          yield 0.07;
        }
      })(),
    );
    yield 0.95;
    hime.feel({ ...looks.calm, open: 0.7, squint: 0.4, gy: -0.6, brow: 0.3, tilt: -0.4, round: 0.5 }, 18);
    yield 0.4;
    s.say("achoo", hime);
    hime.feel({ ...looks.calm, open: 0.45, squint: 0.6, brow: 0.7, tilt: -0.8, mouth: 0.35, round: 0.7 }, 16);
    hime.layer("itch", (t) => ({ nod: -0.16 * Math.min(1, t * 0.7), bend: -0.1 * Math.min(1, t * 0.6) }), 12);
    yield 0.35;
    ninja.layer("phew", null, 20);
    ninja.look(hime);
    ninja.feel({ ...looks.shock, mouth: 0.4 }, 50);
    yield 0.42;
    ninja.play({ ...still, lo: 0.75, lu: 0.52, lf: 0.35, li: 0, lr: 0.6, lh: 0.6 }, 0.07);
    hime.feel({ ...looks.calm, open: 0.15, squint: 0.7, brow: 0.9, tilt: -0.9, mouth: 0.85, round: 0.8 }, 9);
    hime.layer("itch", { nod: -0.42, bend: -0.24, z: -0.02 }, 7);
    yield 1.0;

    // --- a wall leaves the house
    under(false);
    guard.put([-0.12, 24.35], 0.1);
    guard.play({ ...poses.startle, lo: 0.2, lu: 0.12, lf: 0.85 });
    guard.feel("shock", 60);
    veil.head = guard.p.bones.head;
    veil.cap = { y: 0.27, z: 0.02, r: 0.46 };
    for (const [i, m] of pins.entries()) {
      const v = V(3.2, 2.2 + i, i ? 2.4 : -2.6);
      s.run(s.tween(0.7, (k) => {
        m.position.addScaledVector(v, 0.016);
        v.y -= 0.16;
        m.rotation.z += 0.4;
        m.visible = k < 0.98;
      }, "line"));
    }
    hime.layer("itch", null, 60);
    hime.play({ ...poses.stand, bend: 0.75, nod: 0.3, pitch: 0.2, z: 0.03, lo: 0.6, lu: -0.2, lf: -0.5, ro: 0.6, ru: -0.2, rf: -0.5, squash: -0.05 }, 0.03);
    hime.feel({ ...looks.strain, open: 0, mouth: 1, teeth: 0, round: 0.4, wide: 1.1 }, 60);
    ninja.play({ ...poses.startle, lo: 0.8, ro: 0.8 }, 0.05);
    s.eye.cut(fixed([1.34, 1.05, 25.6], [-1.5, 0.84, 24.98], 60, { creep: [-0.05, 0, 0] }));
    s.eye.kick(0.6);
    s.sound.play("burst", 0.35, hime.pos, { rate: 1.7 });
    s.sound.play("whoosh", 0.6, hime.pos);
    s.fx.dust(V(-1, 1.0, HER), 10, { spread: 1.4, dir: V(1.6, 0.4, 0), size: 0.12, alpha: 0.4 });
    s.slow(0.3, 1.1);
    yield* s.tween(0.5, (k) => (veil.k = k), "line");
    s.sound.play("silk", 0.7, guard.pos, { rate: 0.8 });
    s.sound.level(0, 0.05);
    guard.play({ ...poses.frozen, lo: 0.2, lu: 0.12, lf: 0.85, ro: 0.5 }, 0.06);
    hime.play({ ...poses.clutch, lu: 0.34, ru: 0.32, lf: 0.6, rf: 0.6 }, 0.12);
    hime.feel({ ...looks.alert, blush: 1, open: 1.2 }, 20);
    hime.look(guard);
    ninja.look(guard);
    ninja.play({ ...poses.frozen, lo: 0.6, ro: 0.6 }, 0.1);
    yield 0.95;

    yield* s.beat("hide.alarm", function* (): Script {
      // --- a wall raises the alarm
      s.sound.cue("escape", { now: true });
      s.sound.level(0.9, 0.2);
      s.hud.film(false);
      s.hud.sense(1);
      s.hud.goal("逃げろ！");
      s.say("thief", guard);
      guard.layer("pole", null, 20);
      guard.layer("blind", (t) => ({ ro: 0.7, ru: 0.45 + 0.4 * Math.sin(t * 15), rf: 0.4 + 0.3 * Math.cos(t * 13), side: 0.12 * Math.sin(t * 9), twist: 0.3 * Math.sin(t * 7) }), 20);
      guard.start([[0.5, 23.7], [0.1, 23.1], [-0.6, 23.6], [-0.2, 24.1], [0.6, 23.4], [0.95, 23.0]], { gait: "run", speed: 2.1 });
      yield 0.9;
      s.say("run", ninja);
      ninja.feel("strain", 30);
      hime.feel("fear", 20);
      ninja.look();
      hime.look();
      ninja.put([-0.72, 25.9], 0.5);
      hime.put([-0.7, 25.3], 0.5);
      const grip = s.link(ninja, "R", hime, "L");
      ninja.play("stand");
      hime.play("stand");
      s.eye.cut(fixed([0.75, 0.92, 28.75], [-0.35, 0.86, 25.6], 50, { creep: [-0.05, 0, 0.1] }));
      ninja.start([[-0.3, 27.2], [-0.12, 29.4]], { gait: "dash", speed: 3.4, stop: false });
      hime.follow(ninja, 0.78, 0, "patter", 5.4);
      s.run(
        (function* (): Script {
          yield () => guard.pos.x > 0.8 || !guard.moving;
          guard.play({ ...poses.startle, bend: -0.4, lo: 0.2, lu: 0.12, lf: 0.85 }, 0.03);
          guard.layer("blind", null, 30);
          s.sound.play("thud", 0.8, guard.pos);
          s.sound.play("clap", 0.6, guard.pos, { rate: 0.7 });
          for (let i = 0; i < 12; i++) s.fx.sparks.emit(guard.p.where("head", V(), 0, 0.5, 0.3), V(Math.cos(i) * 1.6, 1.2 + Math.sin(i * 2.1), Math.sin(i) * 1.6), { c: 0xffe08a, power: 6, life: 0.5, w: 0.012 });
        })(),
      );
      yield () => ninja.pos.z > 28.3;
      grip.to = 0;
    }, { veil, under, lamp, staff });
  }, { veil, under, lamp, staff, still });
  yield* shut(s);
  veil.free();
  lamp.free();
  s.place = place;
  s.fx.torch = undefined;
  for (const n of ["lamp", "pole", "blind", "peer", "puzzle", "yes"]) guard.layer(n, null, 99);
}
