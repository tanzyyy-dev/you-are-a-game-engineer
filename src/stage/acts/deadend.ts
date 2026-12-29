// A corridor that ends in a wall. The candles know better.
import * as T from "three";
import { face, fixed, follow, move } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import { gaits, poses, reversed } from "../moves";
import type { Stage } from "../stage";
import { kindle, lantern, pole, R, revolve, rise, shut, V, watch } from "./kit";
import { deadend as place } from "./places";

const SEAM = 0.785,
  FACE = 8.99;
const back = reversed(gaits.amble);

export function* deadend(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("guard");
  const guard = s.cast.guard;
  yield* s.enter(place);
  s.fetch("shaft");
  s.soon("oni");
  const { turn } = s.node;
  const flames = kindle(s, [[-1.02, 1.215, 8.3], [1.02, 1.215, 8.3]], 0.12);
  const dark = new T.Mesh(new T.BoxGeometry(2.6, 2.7, 2.6), new T.MeshBasicMaterial({ color: 0x050305, side: T.BackSide }));
  dark.position.set(0, 1.3, 10.42);
  s.add(dark);
  const behind = dark.clone();
  behind.scale.set(1.15, 1.2, 2);
  behind.position.set(0, 1.4, -3.62);
  s.add(behind);
  // What leaks through the gap: a hair of cold light, once you know where to look.
  const leak = new T.Mesh(new T.PlaneGeometry(0.0032, 2.1), new T.MeshBasicMaterial({ color: 0, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  leak.position.set(SEAM, 1.12, FACE - 0.012);
  leak.rotation.y = Math.PI;
  s.add(leak);
  const seam = (k: number) => leak.material.color.setRGB(0.22 * k, 0.5 * k, 1.0 * k);

  // --- running
  s.hud.film(true);
  s.hud.sense(null);
  s.sound.bed("flame", 0.4);
  s.sound.bed("night", 0);
  s.sound.level(0.9, 0.3);
  ninja.put([0.12, -0.7], 0);
  hime.put([-0.05, -1.35], 0);
  ninja.shown = hime.shown = true;
  ninja.play("stand");
  hime.play("stand");
  ninja.feel("strain", 60);
  hime.feel("fear", 60);
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  ninja.start([[0.05, 3], [0.0, 6.7]], { gait: "dash", speed: 3.5, from: 3.2, acc: 7 });
  hime.follow(ninja, 0.75, 0, "patter", 5.4);
  s.subject = ninja;
  // Their light comes round the corner behind them, and their feet.
  const torch = (s.fx.torch = { at: V(0, 1.2, -2.4), c: new T.Color(0xff8a3a), k: 0 });
  let hunt = 0.6;
  const brands = [0, 1, 2].map((i) => s.flames.add(V(0, -9, 0), 0.17 + 0.03 * i));
  const chase = () => {
    brands.forEach((f, i) => f.at.set(0.5 * (i - 1) + 0.1 * Math.sin(s.time * 3.3 + i * 2), 1.45 + 0.16 * ((i * 2) % 3) + 0.07 * Math.abs(Math.sin(s.time * 8.5 + i * 1.3)), -4.6 + hunt * 2.6 - 0.45 * i));
    torch.at.set(0.7 * Math.sin(s.time * 3.1), 1.0 + 0.1 * Math.sin(s.time * 7), -2.4 + hunt * 1.5);
    torch.k = 3 * hunt * (1 + 0.18 * Math.sin(s.time * 13) * Math.sin(s.time * 6));
  };
  s.each.add(chase);
  const feet = s.run(
    (function* (): Script {
      for (;;) {
        s.sound.play("wood", 0.1 + 0.3 * hunt, V(0, 0, -5 + hunt * 3), { rate: R(0.65, 0.85), vary: 0.1 });
        yield R(0.09, 0.17);
      }
    })(),
  );
  s.eye.cut(fixed([0.42, 0.7, 8.1], [-0.02, 0.86, 1.0], 42, { creep: [-0.03, 0.02, -0.12], blur: 0.05 }));
  yield* rise(s, 0.25);
  yield 1.05;
  s.hud.film(false);
  s.hud.place(3, "袋小路");
  s.hud.goal("追手をふり切れ");
  s.hud.sense(0.8);
  s.eye.cut(follow(ninja, { back: 2.5, up: 1.55, side: 0.6, look: 0.95, ahead: 1.6, fov: 54, yaw: 0, lag: 7 }));
  yield () => !ninja.moving;
  hands.to = 0;
  hime.unfollow();
  hime.halt();
  ninja.play("ready", 0.1);
  hime.play("clutch", 0.12);
  yield 0.45;

  // --- nowhere left
  s.hud.film(true);
  s.subject = hime;
  hime.put([-0.42, 6.55], 0.2);
  ninja.put([0.36, 6.8], 0.0);
  s.eye.cut(fixed([0.62, 0.98, 8.55], [-0.12, 0.88, 6.6], 42, { creep: [-0.05, 0, 0.02], blur: 0.1 }));
  hime.feel({ ...looks.fear, mouth: 0.6 }, 30);
  s.say("dead", hime);
  yield 0.75;
  hime.layer("back", { turn: 1.0, twist: 0.5 }, 9);
  hime.look();
  s.run(s.tween(5, (k) => (hunt = 0.6 + 0.5 * k), "line"));
  yield 0.8;
  hime.layer("back", null, 9);

  // --- the flames lean
  s.subject = ninja;
  ninja.feel({ ...looks.calm, gx: 0.55, gy: 0.1 }, 12);
  s.eye.cut(face(ninja, [-0.18, 0, 1.35], 30, { yaw: 0, blur: 0.3, creep: [0, 0, -0.1] }));
  yield 0.7;
  for (const f of flames) f.lean.set(-Math.sign(f.at.x) * 0.3, 0.95);
  const wisps = s.run(
    (function* (): Script {
      for (;;) {
        for (const x of [-1, 1])
          s.fx.smoke.emit(V(x * R(0.86, 1.05), R(0.5, 1.7), 8.35 + R(-0.1, 0.1)), V(-x * R(0.14, 0.24), R(-0.05, 0.05), R(0.6, 0.85)), { life: 0.8, size: 0.02, grow: 0.045, alpha: 0.34, rise: 0, drag: 0.1, c: 0xd9cdb8, floor: -1 });
        yield 0.045;
      }
    })(),
  );
  s.sound.play("gust", 0.3, V(SEAM, 1.2, 9), { rate: 1.4 });
  s.eye.cut(move([[0.5, 1.34, 7.5], [1.0, 1.27, 8.35], 27], [[0.44, 1.34, 7.6], [0.94, 1.27, 8.5], 24], 1.6, { blur: 0.12 }));
  yield 0.5;
  s.say("draft", ninja);
  yield 0.95;
  // Follow the smoke: it has somewhere to be.
  s.run(s.tween(1.1, (k) => seam(k)));
  s.eye.glide(move([[0.3, 1.2, 8.0], [SEAM, 1.2, 9], 30], [[0.42, 1.22, 8.2], [SEAM, 1.18, 9], 25], 1.6, { blur: 0.1 }), 0.55);
  yield 1.15;
  // His hand has already found it.
  ninja.put([0.24, 8.46], 1.45);
  ninja.play({ ...poses.stand, bend: 0.06, az: 0.05, bz: -0.05 }, 0.05);
  ninja.feel({ ...looks.keen, smile: 0.5 }, 60);
  ninja.p.grasp.R.at.set(SEAM - 0.02, 1.0, FACE - 0.03);
  ninja.p.grasp.R.k = 1;
  hime.put([-0.55, 7.6], 0.9);
  s.eye.cut(fixed([1.12, 1.12, 7.36], [0.36, 1.0, 8.5], 38, { creep: [-0.02, 0, 0.03], blur: 0.1 }));
  ninja.look([SEAM, 1.05, 9]);
  s.run(s.tween(0.5, (k) => (ninja.p.grasp.R.at.y = 1.12 - 0.2 * k)));
  yield 0.6;
  ninja.look(hime);
  ninja.feel({ ...looks.smug, open: 0.85 }, 14);
  yield 0.75;
  ninja.p.grasp.R.k = 0;

  // --- through the wall
  s.hud.film(false);
  s.hud.goal("壁を抜けろ");
  s.hud.sense(1);
  hunt = 1;
  hime.put([-0.35, 8.0], 0.2);
  hime.play("stand");
  hime.feel("alert", 30);
  ninja.put([0.52, 8.5], 0.0);
  ninja.look();
  hime.look();
  ninja.play({ ...poses.tug, yaw: 0, pitch: 0.3, bend: 0.2, lo: 0.2, lu: 0.1, lf: 0.95, ro: 0.2, ru: 0.1, rf: 0.95, li: 0, lr: 0, ri: 0, rr: 0, lh: 0, rh: 0, az: -0.02, bz: -0.24 }, 0.1);
  s.eye.cut(fixed([-0.5, 1.36, 5.35], [0.14, 0.98, 9.0], 46, { creep: [0.02, 0, 0.1] }));
  s.hud.ask("押", "壁を押す", 0.95, true);
  hime.start([[-0.1, 8.42]], { gait: "patter", speed: 1.6, face: 0 });
  yield 0.75;
  hime.play({ ...poses.clutch, lo: 0, ro: 0, bend: 0.1 }, 0.1);
  yield 0.2;
  s.hud.press("見切った");
  s.stop(wisps);
  s.sound.play("lever", 0.5, V(SEAM, 1, 9), { rate: 0.8 });
  s.eye.kick(0.25);
  const seats = [
    { who: ninja, x: ninja.pos.x, z: -0.7, face: 0 },
    { who: hime, x: -0.1, z: -0.64, face: 0 },
  ];
  const from = ninja.pos.z;
  yield* s.tween(0.12, (k) => {
    ninja.pos.z = from + (turn.position.z - 0.7 - from) * k;
    hime.pos.set(-0.1, 0, 8.42 - 0.01 * k);
  });
  seam(0);
  s.fx.dust(V(SEAM, 0.1, 9), 8, { spread: 0.4, up: 0.8 });
  s.run(s.after(0.3, () => s.snap("回転扉")));
  yield* s.beat("deadend.turn", () => revolve(s, turn, -Math.PI, 0.78, seats), { turn, seats });
  s.sound.play("thud", 0.6, V(0, 1, 9), { rate: 0.9 });
  s.eye.kick(0.3);
  s.fx.dust(V(0, 0.05, 8.95), 10, { spread: 0.9, up: 0.3 });
  ninja.shown = hime.shown = false;
  turn.rotation.y = 0;
  for (const f of flames) f.lean.set(0, 0);
  s.sound.level(0.25, 0.3);
  s.hud.sense(null);
  yield 0.4;

  s.stop(feet);
  s.each.delete(chase);
  s.fx.torch = undefined;
  for (const f of brands) f.on = 0;
  yield* s.beat("deadend.after", function* (): Script {
    // --- the man behind them
    s.hud.film(true);
    s.eye.cut(fixed([-0.85, 1.5, 4.55], [0.14, 0.95, 9.0], 44, { creep: [0, 0, 0.06] }));
    s.subject = guard;
    guard.put([0.35, 3.6], 0);
    guard.shown = true;
    guard.play("stand");
    guard.feel({ ...looks.strain, open: 0.9 }, 60);
    guard.layer("lamp", watch.lamp, 40);
    guard.layer("pole", watch.pole, 40);
    const lamp = lantern(s, guard, "L", 0.9),
      staff = pole(s, guard);
    guard.start([[0.1, 7.2]], { gait: "run", speed: 3.4, from: 3.2, acc: 11 });
    yield () => !guard.moving;
    s.sound.play("wood", 0.5, guard.pos, { rate: 0.7 });
    s.fx.dust(guard.pos, 8, { dir: V(0, 0.1, 0.8), spread: 0.5 });
    guard.play({ ...poses.skid, yaw: 0, twist: 0, bend: 0.2 }, 0.04);
    yield 0.4;
    guard.play({ ...poses.stand, bend: 0.1 }, 0.12);
    guard.layer("seek", (t) => ({ turn: 0.75 * Math.sin(t * 5.2), twist: 0.25 * Math.sin(t * 5.2) }), 14);
    yield 0.75;
    guard.layer("seek", null, 14);
    guard.turn(Math.PI, 8);
    guard.feel({ ...looks.shock, mouth: 0.5 }, 30);
    s.eye.cut(fixed([-0.45, 1.05, 5.2], [0.06, 0.98, 7.4], 40, { creep: [0.02, 0, 0.05], blur: 0.06 }));
    yield 0.25;
    yield* s.speak("gone", 0.3, guard);
    // He needs to sit down. He leans on the wall instead.
    guard.feel({ ...looks.sad, wet: 0, open: 0.4, mouth: 0.15 }, 8);
    guard.play({ ...poses.stand, bend: 0.25, nod: 0.25, squash: -0.03 }, 0.2);
    yield 0.45;
    guard.start([[0.3, 8.35]], { gait: back, speed: 1.6, face: Math.PI });
    s.eye.cut(fixed([-0.7, 1.3, 5.0], [0.1, 0.98, 9.0], 46));
    yield () => !guard.moving;
    guard.play({ ...poses.stand, bend: -0.16, pitch: -0.16, z: -0.03, az: 0.14, bz: 0.12, nod: 0.1 }, 0.12);
    guard.feel({ ...looks.shut, mouth: 0.3, round: 0.6 }, 10);
    yield 0.6;
    s.sound.play("lever", 0.5, V(SEAM, 1, 9), { rate: 0.9 });
    guard.feel("shock", 60);
    guard.play({ ...poses.startle, lo: 0.4 }, 0.05);
    for (const f of flames) f.lean.set(-Math.sign(f.at.x) * 0.3, 0.95);
    yield 0.22;
    yield* revolve(s, turn, -Math.PI, 0.46, [{ who: guard, x: guard.pos.x, z: guard.pos.z - turn.position.z, face: Math.PI }], "in");
    guard.shown = false;
    lamp.free();
    staff.free();
    turn.rotation.y = 0;
    s.sound.play("thud", 0.7, V(0, 1, 9));
    s.eye.kick(0.35);
    s.fx.dust(V(0, 0.05, 8.95), 8, { spread: 0.9, up: 0.3 });
    for (const f of flames) f.lean.set(0, 0);
    yield 0.45;
    s.sound.play("crash", 0.35, V(0, -3, 14), { rate: 1.1 });
    yield 0.75;
  }, { turn, flames });
  yield* shut(s);
  for (const n of ["lamp", "pole", "seek"]) guard.layer(n, null, 99);
}
