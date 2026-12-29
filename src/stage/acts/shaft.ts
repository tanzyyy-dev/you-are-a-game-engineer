// Behind the walls: the machine that moves the house, a beam across it, and a very long drop.
import * as T from "three";
import { Cord } from "../bits";
import { fixed, follow, move } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import { ease, poses } from "../moves";
import type { Stage } from "../stage";
import { carry, clamp, lerp, R, revolve, rise, setDown, shut, smoothstep, V } from "./kit";
import { shaft as place } from "./places";

const RING = V(0, 6.12, 8.0);
/** Arms out, one foot in front of the other. */
const tightrope = (t: number) => ({
  lo: 0.95, lu: 0.1 + 0.16 * Math.sin(t * 2.6), lf: 0.05, li: 0, lr: 0, lh: 0, ro: 0.95, ru: 0.1 - 0.16 * Math.sin(t * 2.6), rf: 0.05, ri: 0, rr: 0, rh: 0,
  side: 0.09 * Math.sin(t * 2.6 + 0.6), ax: -0.07, bx: -0.07,
});

export function* shaft(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("guard");
  const guard = s.cast.guard;
  yield* s.enter(place);
  s.fetch("hall");
  s.soon("oni");
  const { turn, beam, exit0, exit1 } = s.node;

  // --- the works never stop
  const wheels: [string, "x" | "y" | "z", number][] = [
    ["g0", "x", 0.3], ["g2", "x", -0.53], ["g4", "x", -0.47], ["g1", "x", -0.25], ["g3", "x", 0.48], ["g6", "x", -0.36], ["g7", "x", 0.4], ["g5", "y", 0.22], ["g8", "z", 0.55], ["g9", "z", -0.62],
  ];
  const weights = Object.entries(s.node).filter(([k]) => /^w-?\d/.test(k)).map(([, n], i) => ({ n, y: n.position.y, i }));
  s.each.add((dt) => {
    for (const [k, axis, v] of wheels) if (s.node[k]) s.node[k].rotation[axis] += v * dt;
    for (const w of weights) w.n.position.y = w.y + 0.7 * Math.sin(s.time * 0.28 + w.i * 1.7);
  });
  s.run(
    (function* (): Script {
      for (;;) {
        s.sound.play("gears", 0.34, V(0, -1, 9), { rate: 0.8, vary: 0.04 });
        yield 2.4;
      }
    })(),
  );
  s.sound.bed("hall", 0.7);
  s.sound.bed("flame", 0.2);
  s.sound.cue("explore", { in: 1.2 });
  s.sound.level(0.55, 1);

  // --- round and out
  s.hud.film(true);
  ninja.shown = hime.shown = true;
  ninja.put([0.52, -1.0], 0);
  hime.put([-0.1, -0.94], 0);
  ninja.play({ ...poses.stand, bend: 0.1, lo: 0.2, lu: 0.1, lf: 0.9, ro: 0.2, ru: 0.1, rf: 0.9, li: 0, lr: 0, ri: 0, rr: 0 });
  hime.play("clutch");
  ninja.feel("keen", 60);
  hime.feel("shut", 60);
  s.subject = hime;
  s.eye.cut(fixed([0.75, 1.02, 4.0], [0.0, 0.88, 0.2], 40, { creep: [0, 0, -0.05], blur: 0.1 }));
  s.run(rise(s, 0.3));
  yield* s.beat("shaft.out", function* () {
    yield* revolve(s, turn, -Math.PI, 0.85, [
      { who: ninja, x: 0.52, z: -0.7, face: 0 },
      { who: hime, x: -0.1, z: -0.64, face: 0 },
    ]);
  }, { turn });
  s.sound.play("thud", 0.5, V(0, 1, 0), { rate: 0.9 });
  s.eye.kick(0.2);
  yield 0.35;
  ninja.play("stand", 0.12);
  ninja.turn(0.15, 7);
  ninja.feel("calm");
  yield 0.4;
  hime.play("stand", 0.15);
  hime.turn(-0.1, 5);
  hime.feel({ ...looks.alert, iris: 1.1, open: 1.25, brow: 0.8 }, 9);
  yield 0.55;
  hime.look([1.5, 6, 9]);
  ninja.look([-2.5, 5, 9]);
  hime.play({ ...poses.stand, lo: 0.05, ro: 0.05, lu: 0.0, ru: 0.0, lf: 0.72, rf: 0.72, li: 0.7, ri: 0.7, bend: -0.1 }, 0.25);
  s.eye.glide(move([[0.5, 1.15, 3.6], [0, 1.1, 0.8], 40], [[-1.5, 2.3, 16.4], [0.35, 0.5, 5.5], 58], 3.4), 0.5);
  s.hud.place(4, "歯車の間");
  yield 0.5;
  s.say("wow", hime);
  yield 2.6;

  // --- one plank wide
  s.hud.film(false);
  s.hud.goal("歯車の間を渡れ");
  s.hud.sense(null);
  s.subject = ninja;
  hime.look();
  ninja.look();
  ninja.put([0, 2.1], 0);
  hime.put([0, 1.05], 0);
  ninja.layer("rope", tightrope, 8);
  hime.layer("rope", (t) => tightrope(t + 0.9), 8);
  hime.feel({ ...looks.fear, mouth: 0.1 }, 20);
  ninja.feel("keen");
  ninja.start([[0, 6.35]], { gait: "sneak", speed: 1.12 });
  hime.follow(ninja, 1.05, 0, "tiptoe", 1.7);
  s.eye.cut(follow(ninja, { back: 2.9, up: 2.5, side: 0.85, look: 0.1, ahead: 1.5, fov: 58, yaw: -0.08, lag: 5 }));
  yield 0.5;
  yield* s.beat("shaft.step");
  s.say("step", ninja);
  yield () => ninja.pos.z > 3.9;
  // From far below they are two dolls on a stick.
  s.hud.film(true);
  s.eye.cut(move([[1.9, -2.3, 6.7], [0, 0.42, 4.1], 44], [[1.7, -2.5, 7.2], [0, 0.45, 4.8], 41], 2, { roll: [-0.05, -0.1] }));
  const crumbs = (z: number, n: number) => {
    for (let i = 0; i < n; i++) s.fx.dust(V(R(-0.15, 0.15), -0.14, z + R(-0.3, 0.3)), 1, { up: -0.8, spread: 0.1, size: 0.02, grow: 0.08, alpha: 0.4, life: 1.2, floor: -20 });
  };
  yield 0.55;
  s.sound.play("creak", 0.5, V(0, 0, 5));
  crumbs(5, 8);
  yield 0.75;

  // --- the wrong plank
  s.sound.level(0, 0.1);
  s.eye.cut(fixed([0.62, 0.2, 4.7], [-0.02, 0.05, 5.2], 34, { blur: 0.1 }));
  s.sound.play("snap", 0.8, V(0, 0, 5.2));
  s.fx.splinters(V(0.05, 0.02, 5.25), 9, 0.7, 0xc0915c, -13);
  crumbs(5.2, 6);
  ninja.halt();
  hime.unfollow();
  hime.halt();
  ninja.play("frozen", 0.05);
  hime.play("frozen", 0.05);
  s.run(s.tween(0.1, (k) => (beam.rotation.x = 0.035 * k), "out"));
  s.eye.kick(0.25);
  yield 0.42;
  s.subject = hime;
  const girl = hime.pos.z,
    boy = ninja.pos.z;
  s.eye.cut(fixed([-0.86, 1.02, girl + 0.66], [0.02, 0.86, girl], 44, { blur: 0.16 }));
  hime.feel({ ...looks.shock, mouth: 0.25, wet: 1 }, 60);
  hime.look([0, 0, girl + 0.1]);
  hime.layer("rope", null, 30);
  yield 0.5;

  // --- down
  yield* s.beat("shaft.slip");
  hime.look();
  s.say("slip", hime);
  s.sound.play("snap", 1, V(0, 0, 4.6), { rate: 0.8 });
  s.sound.play("crash", 0.5, V(0, 0, 5));
  s.fx.splinters(V(0, 0, 4.6), 14, 1, 0xc0915c, -13);
  s.fx.splinters(V(0, 0, 7.5), 10, 1, 0xc0915c, -13);
  let since = 0;
  const lost = (dt: number) => {
    since += dt;
    beam.rotation.x = 0.035 + Math.min(1.5, 2.2 * since + 2 * since * since);
    beam.position.y = -0.08 - 4.9 * Math.max(0, since - 0.12) ** 2;
    beam.position.z = 4.55 + 0.5 * since;
    beam.visible = since < 2.4;
  };
  s.each.add(lost);
  ninja.layer("rope", null, 40);
  ninja.look();
  ninja.turn(Math.PI, 30);
  const fell = { on: true };
  hime.play({ ...poses.fall, lo: 0.25, lu: 0.95, lf: 0.45, li: 0, lr: 0, lh: 0, ro: 0.7, ru: 0.6, rf: 0.3, bend: -0.1, nod: -0.4 }, 0.06);
  hime.feel({ ...looks.fear, mouth: 1, wide: 0.9, round: 0.4 }, 60);
  s.wind.set(0, 6, 0);
  s.floor = -14;
  const fall = () => {
    if (!fell.on) return;
    hime.pos.set(0, -4.9 * since * since, girl - 0.1 * since);
    hime.up.set(0.12, 1, -0.55 * Math.min(1, since * 2)).normalize();
    const k = clamp((since - 0.1) / 0.42, 0, 1);
    ninja.pos.set(0.05, 0.28 * Math.sin(Math.min(1, k * 1.6) * Math.PI) * (1 - k) - 0.62 * k * k, lerp(boy, girl + 0.72, ease.soft(k)));
    ninja.up.set(0, 1 - 0.75 * k, -1.05 * k).normalize();
  };
  s.each.add(fall);
  ninja.play({ ...poses.leap, ro: 0.02, ru: 0.45, rf: 0.98, ri: 0, rr: 0, rh: 0, lo: 0.7, lu: 0.2, lf: -0.6, nod: -0.55, bend: 0 }, 0.08);
  ninja.feel({ ...looks.roar, mouth: 0.6 }, 60);
  const mid = V();
  s.eye.cut((q, t) => {
    mid.addVectors(hime.pos, ninja.pos).multiplyScalar(0.5);
    q.at.set(-1.75, mid.y - 0.75 - 0.2 * t, mid.z + 1.35);
    q.to.set(0, mid.y + 0.72, mid.z);
    q.fov = 52;
    q.roll = 0.1;
  });
  s.slow(0.42, 1.25);
  s.sound.play("whoosh", 0.7, hime.pos, { rate: 0.6 });
  yield* s.beat("shaft.fall");
  yield () => since > 0.42;
  // Got her: two arms, one fist, and nothing under either of them.
  fell.on = false;
  hime.pos.set(0, -1.52, 5.42);
  hime.up.set(0, 0.86, -0.5).normalize();
  ninja.pos.set(0, -1.36, 5.36);
  ninja.up.set(0, 0.86, 0.5).normalize();
  ninja.yaw = Math.PI - 0.4;
  hime.yaw = 0.62;
  hime.play({ ...poses.fall, lo: 0.1, lu: 0.35, lf: 0.94, li: 0.8, lr: 0.8, lh: 0.4, ro: 0.8, ru: 0.6, rf: -0.1, nod: -0.05, bend: -0.12 }, 0.01);
  ninja.play({ ...poses.fall, ro: 0.1, ru: -0.05, rf: 0.98, ri: 0.8, rr: 0.8, rh: 0.4, lo: 0.8, lu: 0.7, lf: -0.2, nod: 0.05, bend: -0.12 }, 0.01);
  ninja.p.snap();
  hime.p.snap();
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  s.each.add((dt) => {
    if (hands.to !== 1) return;
    hime.pos.y -= 1.1 * dt;
    ninja.pos.y -= 1.1 * dt;
  });
  s.eye.cut((q, t) => {
    const y = 0.5 * (hime.pos.y + ninja.pos.y);
    // Two faces, and between them the only thing that matters.
    q.at.set(2.0, y + 1.42, 4.92);
    q.to.set(0, y + 0.8, 5.36);
    q.fov = 51 - 3 * t;
    q.roll = -0.1;
  });
  yield* s.beat("shaft.catch", function* () {
    s.lens.rush = 0.3;
    s.say("gotcha", ninja);
    s.sound.play("clap", 0.9, hime.pos, { rate: 0.8 });
    s.sound.play("clash", 0.25, hime.pos, { rate: 1.6 });
    s.hit(0.16, 0.45);
    s.slow(0.1, 1.05);
    yield* s.pause(0.95);
    yield* s.linger(0.1);
  }, { hands });
  s.lens.rush = 0;

  // --- the hook
  s.hud.film(false);
  s.hud.tool("hook");
  s.hud.ask("鉤", "鉤縄を投げる", 0.62, true);
  const line = new Cord(26, 0.011, new T.MeshStandardMaterial({ color: 0xd9b27c, roughness: 0.8, vertexColors: true, emissive: 0x1c1208 }), 6, 3),
    claw = s.props.make("grapple");
  s.add(line.mesh, claw);
  const fist = V(),
    tip = V(),
    ends = V();
  let thrown = 0,
    swing = 0;
  const cord = () => {
    ninja.p.where("handL", fist, 0, 0, 0.02);
    ends.copy(RING);
    tip.lerpVectors(fist, ends, thrown);
    const loose = 0.55 * Math.sin(Math.PI * Math.min(1, thrown)) + 0.02;
    line.set((k, o) => {
      o.lerpVectors(fist, tip, k);
      const w = Math.sin(Math.PI * k) * loose * (1 - swing);
      o.x += Math.sin(k * 15 - s.real.time * 16) * 0.28 * w;
      o.z += Math.cos(k * 12 - s.real.time * 14) * 0.28 * w;
    });
    claw.position.copy(tip);
    claw.visible = line.mesh.visible = thrown > 0;
    if (thrown < 1) claw.quaternion.setFromUnitVectors(V(0, -1, 0), V().subVectors(ends, fist).normalize());
  };
  s.each.add(cord);
  hands.k = hands.to = 0;
  let fuss = { k: 1 };
  yield* s.beat("shaft.carry", function* () {
    fuss = carry(ninja, hime);
  });
  hime.up.set(0, 1, 0);
  hime.feel({ ...looks.fear, mouth: 0.7 }, 60);
  ninja.look(RING);
  ninja.play({ ...poses.fall, lo: 0.5, lu: 0.1, lf: -0.7, li: 1, lr: 1, lh: 1, twist: 0.4, nod: -0.4 }, 0.02);
  ninja.up.set(0, 1, -0.25).normalize();
  ninja.yaw = 0;
  ninja.turn(0, 30);
  ninja.pos.set(0.02, -1.5, 5.2);
  s.eye.cut(fixed([-1.2, -1.75, 3.2], [0.95, 1.0, 6.6], 62, { roll: -0.06, creep: [0.05, 0, 0] }));
  s.slow(0.06, 1.1);
  yield* s.pause(0.62);
  s.hud.press();
  s.hud.use("hook");
  ninja.play({ ...poses.fall, lo: 0.12, lu: 0.95, lf: 0.45, li: 0.2, lr: 0.3, nod: -0.5 }, 0.004);
  s.sound.play("rope", 0.7, ninja.pos);
  s.sound.play("whoosh", 0.7, ninja.pos, { rate: 1.3 });
  yield* s.real.tween(0.3, (k) => (thrown = k), "out");
  s.eye.cut(fixed([0.62, 6.5, 7.15], [0.02, 6.02, 7.98], 44, { creep: [-0.05, 0, 0.05], blur: 0.06 }));
  s.sound.play("clash", 0.8, RING);
  s.fx.strike(RING.clone().add(V(0, 0.05, 0)), V(0, 0.4, -0.4), 24, 0.6);
  claw.rotation.set(0, 0.4, 0);
  s.eye.kick(0.45);
  yield* s.pause(0.42);

  // --- and through the teeth of it
  s.sound.cue("escape", { now: true });
  s.sound.level(1, 0.1);
  hime.feel({ ...looks.fear, mouth: 1 }, 60);
  ninja.feel("strain", 60);
  ninja.look();
  ninja.layer("rope", { lo: 0.04, lu: 1, lf: 0.12, li: 1, lr: 1, lh: 1, bend: -0.1 }, 60);
  ninja.play({ ...poses.fall, ay: 0.12, az: -0.12, by: 0.05, bz: -0.24, ap: 0.8, bp: 0.9, nod: -0.25 }, 0.08);
  ninja.yaw = 0;
  s.wind.set(0, 0, 0);
  const T0 = 2.55;
  /** How far across they are, and how fast it goes. */
  const trip = { k: 0, rate: 1 };
  let was = V();
  const at = (u: number, out = V()) => {
    const q = 0.5 - 0.5 * Math.cos(Math.PI * u);
    const a = lerp(-0.42, 0.93, q),
      L = lerp(8.5, 7.25, smoothstep(u, 0.55, 1));
    const x = -1.6 * Math.sin(Math.PI * smoothstep(u, 0.12, 0.72)) + 0.85 * Math.sin(Math.PI * smoothstep(u, 0.62, 1));
    return out.set(RING.x + x, RING.y - Math.sqrt(L * L - x * x) * Math.cos(a), RING.z + L * Math.sin(a));
  };
  const hang = V();
  const pose = (u: number) => {
    at(u, hang);
    const up = V().subVectors(RING, hang).normalize();
    ninja.up.copy(up);
    ninja.pos.copy(hang).addScaledVector(up, -1.06);
    const next = at(Math.min(1, u + 0.02)).sub(at(Math.max(0, u - 0.02)));
    ninja.yaw = clamp(Math.atan2(next.x, next.z) * 0.6, -0.6, 0.6);
  };
  pose(0);
  was.copy(ninja.pos);
  const go = (dt: number) => {
    trip.k = Math.min(1, trip.k + (dt * trip.rate) / T0);
    swing = 1;
    pose(trip.k);
    if (dt > 0) ninja.speed = was.distanceTo(ninja.pos) / dt;
    was.copy(ninja.pos);
    s.lens.rush = 0.32 * smoothstep(ninja.speed, 3, 8);
  };
  s.each.add(go);
  s.say("hang", ninja);
  s.sound.play("rope", 0.5, ninja.pos, { rate: 0.8 });
  // Coming straight at the lens, the drop underneath them.
  s.eye.cut((q) => {
    q.at.set(ninja.pos.x * 0.4 - 0.7, ninja.pos.y + 0.55, ninja.pos.z + 2.7);
    q.to.set(ninja.pos.x, ninja.pos.y + 0.62, ninja.pos.z);
    q.fov = 60;
    q.roll = -0.12 * Math.sin(trip.k * 7);
  });
  yield () => trip.k > 0.36;
  s.sound.play("sweep", 0.8, ninja.pos);
  // The play view, with a wheel the size of a house beside them.
  s.eye.cut((q) => {
    q.at.set(ninja.pos.x * 0.72 - 0.25, ninja.pos.y + 1.55, ninja.pos.z - 2.5);
    q.to.set(ninja.pos.x * 0.5, ninja.pos.y + 0.95, ninja.pos.z + 2.2);
    q.fov = 64;
    q.roll = 0.16 * Math.sin((trip.k - 0.36) * 6);
  });
  yield* s.beat("shaft.swing", undefined, { trip });
  hime.feel({ ...looks.alert, mouth: 0.6, open: 1.25 }, 6);
  yield () => trip.k > 0.8;
  hime.feel({ ...looks.joy, mouth: 1 }, 14);
  s.eye.cut(fixed([-1.25, 1.25, 16.95], [0.05, 1.42, 13.4], 54, { creep: [0.03, 0, 0.05] }));
  s.slow(0.5, 0.7);
  yield () => trip.k >= 1;
  s.each.delete(go);
  s.lens.rush = 0;
  ninja.layer("rope", null, 20);
  ninja.up.set(0, 1, 0);
  ninja.yaw = 0;
  s.floor = 0;
  // The rope swings home without them.
  s.each.delete(cord);
  let idle = 0;
  const left = at(1);
  s.each.add((dt) => {
    idle += dt;
    const a = 0.75 * Math.cos(idle * 1.15) * Math.exp(-idle * 0.16);
    line.set((u, o) => o.set(0.1 * Math.sin(u * 5 + idle * 3) * u, RING.y - u * 7.2 * Math.cos(a), RING.z + u * 7.2 * Math.sin(a * (0.7 + 0.3 * u))));
  });
  void left;
  yield* ninja.leap([0.05, 14.95], 0.42, 0.44);
  s.sound.play("thud", 0.7, ninja.pos, { rate: 1.2 });
  s.eye.kick(0.4);
  s.fx.dust(ninja.pos, 12, { spread: 1.1, size: 0.12 });
  ninja.play({ ...poses.skid, yaw: 0.1, twist: 0 }, 0.04);
  s.eye.cut(fixed([0.95, 0.8, 17.0], [-0.1, 0.74, 15.0], 47, { creep: [-0.03, 0, 0.04] }));
  yield* s.tween(0.5, (q) => (ninja.pos.z = 14.95 + 0.3 * q), "out");
  s.hud.press("見事", [74, 30]);
  s.sound.level(0.35, 0.8);
  yield 0.4;
  fuss.k = 0.2;
  yield* s.beat("shaft.down", () => setDown(s, ninja, hime, V(-0.68, 0, 15.3), 0.4, 0.35));

  // --- somebody else is still at it
  s.hud.film(true);
  s.subject = hime;
  ninja.play({ ...poses.stand, bend: 0.12 }, 0.15);
  ninja.turn(Math.PI + 0.25, 8);
  hime.turn(Math.PI - 0.35, 8);
  hime.play("demure", 0.15);
  hime.feel({ ...looks.alert, mouth: 0.05 }, 12);
  ninja.feel("calm");
  yield* s.beat("shaft.guard", function* (): Script {
    let turnAt = 2.2;
    guard.shown = true;
    guard.feel({ ...looks.shock, iris: 0.5, mouth: 0.6 }, 60);
    guard.play({ ...poses.stand, lo: 1, lu: 0.35, lf: 0, li: 0, lr: 0, lh: 0, ro: 1, ru: 0.35, rf: 0, ri: 0, rr: 0, rh: 0, ax: 0.16, bx: 0.16, bend: -0.1 });
    guard.yaw = -Math.PI / 2;
    s.each.add((dt) => {
      turnAt += 0.3 * dt * 2.1;
      guard.up.set(0, Math.cos(turnAt), Math.sin(turnAt));
      guard.pos.set(3.28, 0.6 + 0.95 * Math.cos(turnAt), 8.6 + 0.95 * Math.sin(turnAt));
      guard.yaw = -Math.PI / 2;
    });
    s.eye.cut(fixed([-0.16, 1.1, 17.05], [-0.22, 0.88, 14.6], 50, { creep: [0, 0, -0.03], blur: 0.03 }));
    yield 0.55;
    s.sound.play("crash", 0.25, V(0, -12, 8), { rate: 0.7 });
    yield 0.75;
  });
  hime.turn(-0.1, 6);
  ninja.turn(0.05, 6);
  yield 0.45;
  hime.look(ninja);
  hime.feel({ ...looks.alert, iris: 1.35, open: 1.2, brow: 0.6, tilt: -0.3, smile: 0.9, blush: 1, wet: 1, mouth: 0.1 }, 10);
  hime.play({ ...poses.clutch, lu: 0.12, ru: 0.12, lf: 0.7, rf: 0.7, nod: -0.08 }, 0.15);
  yield* s.speak("again", 0.1, hime);
  ninja.look(hime);
  ninja.feel({ ...looks.calm, open: 0.62, tilt: -0.2, smile: -0.2, gx: 0 }, 9);
  yield 0.9;
  ninja.look();
  ninja.layer("no", (t) => ({ turn: 0.32 * Math.sin(t * 13) * Math.exp(-t * 1.6) }), 20);
  yield 0.75;
  s.sound.play("panel", 0.4, V(0, 1, 17.4));
  void [exit0, exit1];
  yield* shut(s);
  ninja.layer("no", null, 99);
  line.free();
  for (const n of ["rope"]) {
    ninja.layer(n, null, 99);
    hime.layer(n, null, 99);
  }
}
