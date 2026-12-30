// The boarded corridor. Nothing here looks like a trap: the ninja feels it, a pebble proves
// it, and the only way across is the wall.
import * as T from "three";
import { beside, chase, fixed, follow, move } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import { clip, ease, gaits, poses } from "../moves";
import type { Stage } from "../stage";
import { Aim, carry, lerp, R, ride, rise, setDown, smoothstep, toss, V } from "./kit";
import { corridor as place } from "./places";

const FAR = 15.9,
  NEAR = 11.4,
  EDGE = 9.95; // where the ninja stops

/** The spears under the floor, and the ruin they make of it. */
export function spears(s: Stage) {
  const spots: { x: number; z: number; t: number; h: number; q: T.Quaternion }[] = [];
  const rows = 9,
    cols = 7;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const x = -1.26 + (2.52 * (j + (i % 2 ? 0.25 : -0.05) + 0.4)) / cols + R(-0.05, 0.05),
        z = NEAR + ((FAR - NEAR) * i) / (rows - 1) + R(-0.09, 0.09);
      const d = Math.hypot(x - 0.1, z - 13.1);
      spots.push({ x, z, t: d * 0.13 + R(0, 0.05), h: R(1.12, 1.5), q: new T.Quaternion().setFromEuler(new T.Euler(R(-0.1, 0.1), R(0, 6), R(-0.1, 0.1))) });
    }
  const one = { x: -0.13, z: EDGE + 0.4, t: 99, h: 1.14, q: new T.Quaternion().setFromEuler(new T.Euler(0.02, 0.6, 0)) };
  spots.push(one);
  const poles = s.props.many("spear", spots.length),
    holes = s.props.many("hole", spots.length);
  s.add(poles.root, holes.root);
  const fired = spots.map(() => false),
    up = V(1, 1, 1),
    p = V();
  let t = -1;
  const TIP = 2.04;
  const update = (dt: number) => {
    if (t < 0) return;
    t += dt;
    spots.forEach((o, i) => {
      const a = t - o.t;
      if (a < 0) return;
      if (!fired[i]) {
        fired[i] = true;
        p.set(o.x, 0.01, o.z);
        holes.put(i, p, new T.Quaternion().setFromAxisAngle(V(0, 1, 0), i * 2.4), V(1, 1, 1).multiplyScalar(R(0.9, 1.35)));
        s.fx.splinters(p, i === spots.length - 1 ? 8 : 4, 1.15, 0xc0905c);
        if (i % 2 === 0) s.fx.dust(p, 1, { up: 1.5, spread: 0.2, size: R(0.12, 0.2), grow: 0.7, alpha: 0.42, life: R(0.8, 1.5) });
        if (i % 9 === 0) s.sound.play("wood", 0.5, p, { rate: 0.7 });
      }
      // Out in a twentieth of a second, a touch too far, then a hard quiver.
      const k = Math.min(1, a / 0.055),
        ring = Math.exp(-a * 7) * Math.sin(a * 62) * 0.03;
      const y = o.h - TIP + (1 - ease.out(k)) * -o.h + (a > 0.055 ? ring : 0);
      p.set(o.x + (a > 0.05 ? ring * 0.35 : 0), y, o.z);
      poles.put(i, p, o.q, up);
    });
  };
  s.each.add(update);
  return {
    spots,
    poles,
    /** Up they come, wherever chance has put them, except across a face as seen from this lens. */
    burst: (lens: T.Vector3, faces: T.Vector3[]) => {
      for (const o of spots) {
        if (o === one) continue; // this one is meant to
        const at = V(0, lens.y + TIP - o.h, 0).applyQuaternion(o.q).add(V(o.x, 0, o.z)); // they lean
        let from = Infinity,
          to = -Infinity;
        for (const f of faces) {
          const k = (lens.z - at.z) / (lens.z - f.z),
            x = lerp(lens.x, f.x, k),
            half = 0.27 * k + 0.06;
          if (k <= 0 || k >= 1) continue;
          from = Math.min(from, x - half);
          to = Math.max(to, x + half);
        }
        if (at.x > from && at.x < to) o.x += (at.x * 2 < from + to ? from : to) - at.x;
      }
      t = 0;
    },
    last: (z: number) => {
      one.z = z;
      one.t = Math.max(0, t);
    },
  };
}

export function* corridor(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.enter(place);
  const trap = spears(s);
  const { endA0, endA1 } = s.node;
  s.hud.film(true);
  s.sound.bed("hall", 0.5);
  s.sound.bed("night", 0.35);
  s.sound.cue("explore", { in: 2 });

  // In through the far doors, onto boards that look like any others.
  ninja.put([-0.2, -1.6], 0);
  hime.put([0.25, -2.5], 0);
  ninja.shown = hime.shown = true;
  ninja.feel("keen");
  hime.feel("fear");
  s.subject = ninja;
  s.eye.cut(move([[0.95, 0.42, 3.1], [0.05, 0.95, -1], 40], [[0.7, 0.62, 3.5], [0.0, 0.85, -0.4], 42], 4.2, { blur: 0.2 }));
  s.run(rise(s, 0.6));
  yield 0.35;
  s.sound.play("panel", 0.5, V(0, 1, -1));
  s.run(
    s.tween(1.1, (k) => {
      endA0.rotation.y = 1.25 * k;
      endA1.rotation.y = -1.25 * k;
    }),
  );
  yield 0.45;
  ninja.start([[-0.24, 0.4], [-0.28, 1.6]], { gait: "sneak", speed: 0.85, stop: false });
  yield 0.5;
  hime.follow(ninja, 0.66, 0.66, "tiptoe", 2.4);
  yield 2.3;

  // Play view.
  s.hud.film(false);
  s.hud.place(2, "板張りの廊下");
  s.hud.goal("姫を連れて、奥の門へ");
  s.hud.sense(0.12);
  const view = follow(ninja, { back: 3.05, up: 1.72, side: -0.1, look: 0.86, ahead: 1.5, fov: 48, yaw: 0, lag: 5 });
  s.eye.cut(view);
  ninja.start([[-0.28, 4.2]], { gait: "sneak", speed: 0.72 });
  yield () => ninja.pos.z > 3.95;

  // A board gives them away.
  s.sound.play("creak", 0.9, hime.pos);
  s.hud.sense(0.62);
  ninja.halt();
  hime.unfollow();
  hime.speed = 0;
  hime.play({ ...poses.frozen, by: 0.13, bz: 0.08, bp: 0.4, y: 0.01 }, 0.04);
  hime.feel("shock", 40);
  ninja.play("frozen", 0.04);
  ninja.feel("alert", 40);
  yield 0.5;
  s.hud.film(true);
  s.eye.cut(fixed([0.98, 0.86, 5.75], [0.02, 0.84, 3.7], 33, { creep: [-0.02, 0, -0.05], blur: 0.16 }));
  yield 0.45;
  ninja.turn(0.75, 4);
  ninja.look(hime);
  ninja.play("stand", 0.12);
  ninja.feel("smug", 8);
  yield 0.75;
  hime.look([1.4, 1.2, 5]);
  hime.feel({ open: 1.05, wink: 0, happy: 0, slant: -0.2, squint: 0, iris: 0.85, gx: 0.4, gy: 0.3, brow: 0.6, tilt: -0.5, mouth: 0.1, wide: 0.7, smile: 0.2, round: 0.6, teeth: 0, blush: 1, wet: 0, pale: 0 }, 10);
  yield* s.speak("notme", 0.35);
  ninja.feel("soft", 6);
  hime.play("demure", 0.15);
  hime.look(ninja);
  yield 0.35;
  ninja.look();
  ninja.turn(0, 6);
  ninja.feel("keen", 8);
  hime.feel("fear", 8);
  s.hud.sense(0.2);

  // On, deeper, past the last lamp.
  s.hud.film(false);
  s.eye.cut(follow(ninja, { back: 2.95, up: 1.58, side: -0.12, look: 0.84, ahead: 1.5, fov: 46, yaw: 0, lag: 5 }));
  ninja.start([[-0.28, 6.4], [-0.13, EDGE]], { gait: "sneak", speed: 0.92 });
  hime.look();
  hime.follow(ninja, 0.66, 0.66, "tiptoe", 2.4);
  yield () => ninja.pos.z > 7.6;
  s.sound.level(0.25, 1.6);
  ninja.pace(0.62);
  yield () => ninja.pos.z > EDGE - 0.12;
  s.sound.cue(undefined, { now: true, out: 0.3 });

  // Something is wrong with the floor.
  ninja.halt();
  ninja.play("halt", 0.05);
  ninja.feel("alert", 40);
  s.sound.play("drum", 0.55, undefined, { rate: 1.25 });
  s.sound.play("sense", 0.7);
  s.hud.sense(null);
  hime.lead!.gap = 0.62;
  yield 0.16;
  hime.feel("shock", 30);
  hime.play("clutch", 0.05);
  s.eye.kick(0.25);
  yield 0.12;
  yield* s.beat("corridor.wait", () => s.cutin({ who: ninja, line: "wait", shout: "待て。", mood: "keen", side: -1 }));
  hime.feel("fear");
  hime.unfollow();

  // The draught between two boards.
  s.hud.film(true);
  ninja.look([0, 0, 12.5]);
  hime.look([0, 0, 12.5]);
  s.eye.cut(move([[0.42, 0.13, 10.75], [0.02, 0.04, 12.2], 34], [[0.3, 0.13, 11.0], [-0.04, 0.06, 12.8], 34], 2.8, { blur: 0.5 }));
  const breath = s.run(
    (function* (): Script {
      for (let i = 0; i < 40; i++) {
        const swell = Math.max(0, Math.sin(i * 0.42));
        if (swell > 0.2)
          for (let j = 0; j < 2; j++)
            s.fx.smoke.emit(V(-0.3 + 0.3 * Math.floor(R(0, 3)), 0.005, R(11.5, 12.9)), V(R(-0.02, 0.02), 0.16 * swell, R(-0.02, 0.02)), { life: 1.3, size: 0.03, grow: 0.16, alpha: 0.95 * swell, rise: 0.05, drag: 1, c: 0xffeed0 });
        yield 0.07;
      }
    })(),
  );
  s.sound.play("draught", 0.5, V(0, 0, 12), { wet: 0.8 });
  yield 2.5;

  // A pebble will do.
  s.hud.film(false);
  s.eye.cut(follow(ninja, { back: 2.3, up: 1.5, side: 0.78, look: 0.62, ahead: 2.4, fov: 46, yaw: 0.1, lag: 6 }));
  ninja.play("pouch", 0.1);
  s.hud.tool("stone");
  yield 0.55;
  yield* s.beat("corridor.stone");
  const aim = new Aim(V(-0.32, 1.02, EDGE + 0.2), V(0.12, 0, 13.0), 0.55);
  s.add(aim.root);
  const steer = (dt: number) => {
    aim.update(dt);
    aim.at.x = 0.12 + Math.sin(s.time * 1.7) * 0.1 * aim.to;
  };
  s.each.add(steer);
  aim.to = 1;
  ninja.play("aim", 0.12);
  ninja.feel("strain", 5);
  ninja.feel("keen", 5);
  s.hud.ask("石", "小石を投げる", 1.25);
  yield 1.3;
  s.hud.press();
  s.hud.use("stone");
  aim.to = 0;
  const stone = s.props.make("stone");
  stone.scale.setScalar(1.25);
  ninja.play(clip([[0, "aim"], [0.1, "cast", "snap"], [0.55, "cast"], [0.95, "ready"]]), 0.03);
  yield 0.07;
  s.add(stone);
  s.sound.play("whoosh", 0.28, ninja.pos, { rate: 1.6 });
  const land = V(0.12, 0.02, 13.0);
  const behind = V(-0.44, 0.78, EDGE + 0.62);
  s.eye.cut(
    chase(
      () => behind.lerp(V(stone.position.x * 0.6 - 0.12, Math.max(0.34, stone.position.y * 0.72 + 0.16), stone.position.z - 1.15), 0.2),
      () => stone.position,
      40,
      0.12,
    ),
  );
  yield* toss(s, stone, V(-0.3, 1.0, EDGE + 0.35), land, 0.5, 0.62);
  // Tok, tok, tok.
  const hop = V().copy(land);
  for (const [d, h, t, g] of [[0.34, 0.16, 0.24, 0.6], [0.2, 0.075, 0.17, 0.45], [0.11, 0.03, 0.11, 0.32], [0.05, 0.01, 0.07, 0.2]] as const) {
    s.sound.play("pebble", g, hop, { vary: 0.12 });
    s.fx.dust(hop, 1, { size: 0.03, grow: 0.1, alpha: 0.25, spread: 0.1 });
    const to = V(hop.x - d * 0.12, 0.02, hop.z + d);
    yield* toss(s, stone, hop, to, h, t, 5);
    hop.copy(to);
  }
  s.stop(breath);
  yield 1.15;
  yield* s.beat("corridor.hush");

  // Nothing? She leans out to see.
  s.hud.film(true);
  s.eye.cut(fixed([0.6, 0.86, 11.95], [0.02, 0.84, EDGE - 0.25], 33, { creep: [-0.02, 0, -0.03], blur: 0.22 }));
  ninja.play("ready", 0.1);
  hime.play({ ...poses.clutch, side: -0.24, tilt: -0.2, x: 0.08, bend: 0.24, lo: 0.3, ro: -0.05 }, 0.16);
  hime.feel("smug", 7);
  hime.look([0.1, 0.05, 13.2]);
  yield 0.3;
  s.say("nothing", hime);
  yield 2.05;

  // Everything.
  yield* s.beat("corridor.burst", function* () {
    s.eye.cut(fixed([0.22, 2.32, 8.7], [0.03, 0.3, 12.7], 56)); // from above: the whole floor goes
    const lens = V(0.3, 0.86, 12.95);
    trap.burst(lens, [ninja, hime].map((a) => a.p.where("head", V(), 0, 0.1, 0.3)));
    s.sound.play("burst", 1, V(0, 0, 13), { vary: 0.02 });
    s.sound.play("spears", 0.8, V(0, 0, 12.4));
    s.eye.kick(1);
    s.lens.split = 0.45;
    s.fx.flash(V(0, 1, 13), 0xffdfb0, 2.5, 6);
    ninja.play("startle", 0.03);
    ninja.feel("shock", 60);
    hime.play("startle", 0.03);
    hime.feel("shock", 60);
    s.real.run(s.real.tween(0.28, (k) => (s.lens.split = 0.45 * (1 - k))));
    yield 0.54;
    s.eye.cut(fixed(lens.toArray(), [0.08, 0.84, EDGE], 40, { creep: [-0.03, 0, -0.35] }));
    s.eye.kick(0.85);
    yield 0.68;
    s.snap("竹槍");
    yield 0.32;
  }, { trap });
  // One more, for luck.
  yield* s.beat("corridor.nose", function* () {
    s.eye.cut(fixed([1.3, 1.02, EDGE + 0.4], [-0.16, 0.98, EDGE + 0.17], 37, { creep: [-0.06, 0, 0], blur: 0.24 }));
    ninja.play({ ...poses.frozen, nod: 0 }, 0.08);
    ninja.look([-0.13, 1.0, EDGE + 2.4]);
    const nose = () => ninja.p.where("head", V(), 0, 0.2, 0.36).z;
    yield 0.55;
    trap.last(nose() + 0.06);
    s.sound.play("spears", 0.7, ninja.pos, { rate: 1.35 });
    s.sound.play("stick", 0.5, ninja.pos, { rate: 1.3 });
    s.hit(0.05, 0.55);
    ninja.play({ ...poses.frozen, z: -0.03, bend: -0.16 }, 0.03);
    ninja.feel({ open: 1.3, wink: 0, happy: 0, slant: 0, squint: 0, iris: 0.5, gx: 0, gy: 0, brow: 0.7, tilt: 0.1, mouth: 0, wide: 0.7, smile: -0.2, round: 0, teeth: 0, blush: 0, wet: 0, pale: 0.6 }, 60);
    yield 1.35;
  }, { trap });
  hime.play("clutch", 0.1);
  hime.look([-0.1, 1, EDGE + 0.5]);
  hime.feel("fear", 9);
  s.eye.cut(beside(hime, [-0.62, 0.9, 1.75], [-0.05, 0.86, 0.1], 31, { blur: 0.3, yaw: 0 }));
  yield 0.25;
  yield* s.beat("corridor.breath", () => s.speak("breath", 0.05));

  // The noise has been heard.
  s.sound.cue("danger", { now: true });
  s.sound.level(1, 0.3);
  s.say("noise", undefined);
  s.eye.cut(fixed([-0.62, 1.12, -0.75], [0.12, 0.95, 9], 40, { creep: [0, 0, 0.12] }));
  ninja.look([0, 1, -1]);
  hime.look([0, 1, -1]);
  ninja.turn(2.4, 9);
  hime.turn(-2.6, 7);
  ninja.play("ready", 0.08);
  ninja.feel("alert");
  const since = s.time;
  const glare = s.props.make("lantern");
  glare.position.set(1.0, 1.5, 0.5);
  s.add(glare);
  const hunt = (dt: number) => {
    glare.position.z += dt * 0.35;
    glare.position.x = 0.12 + 0.75 * Math.exp(-(s.time - since) * 4);
    glare.position.y = 1.46 + 0.02 * Math.sin(s.time * 9);
    glare.rotation.z = 0.16 * Math.sin(s.time * 6);
    s.fx.flash(glare.position, 0xff9a40, 0.32, 14);
  };
  s.each.add(hunt);
  yield 1.35;
  s.hud.film(false);
  s.hud.goal("見つかる前に、越えろ");
  s.hud.sense(0.85);
  ninja.turn(0, 9);
  ninja.look([-1.45, 2.2, 12.5]);
  ninja.feel("keen", 20);
  s.eye.cut(follow(ninja, { back: 2.5, up: 1.1, side: 0.55, look: 1.35, ahead: 1.8, fov: 54, yaw: -0.16, lag: 7 }));
  yield 0.5;
  yield* s.beat("corridor.cross", function* () {
    s.hud.ask("壁", "壁を走る", 0.85, true);
    yield 0.9;
    s.hud.press();
    s.say("pardon", ninja);
    hime.look();
    ninja.look();
    ninja.turn(0, 14);
    s.fx.dust(ninja.pos, 6, { spread: 0.8 });
    s.sound.play("silk", 0.7, ninja.pos);
    ninja.play("crouch", 0.05);
    yield 0.16;
    carry(ninja, hime);
    hime.feel("shock", 40);
    yield 0.34;

    // Along the wall, above the points.
    const X = V(1, 0.12, 0).normalize(),
      U = V(0, 1, 0),
      mid = V(0.75, 0.65, 0).normalize(),
      z0 = ninja.pos.z;
    ninja.play({ ...poses.ready, pitch: 0.3 }, 0.05);
    ninja.gait = gaits.dash;
    s.eye.cut((q) => {
      // Ahead of them at first; they sweep past the lens.
      const z = ninja.pos.z,
        k = smoothstep(z, 12.2, 16.6);
      q.at.set(1.2 - 0.25 * k, 1.5 + 0.12 * k, z + 2.35 - 2.9 * k);
      q.to.set(-0.8 + 0.2 * k, ninja.pos.y * 0.62 + 0.62, z + 0.1 + 0.55 * k);
      q.fov = 58 + 6 * k;
      q.roll = 0.1 * smoothstep(z, 10, 11.5) * smoothstep(17.6, 16, z);
    });
    s.lens.rush = 0.22;
    s.run(
      (function* (): Script {
        yield 0.2;
        s.say("eek", hime);
        s.sound.play("whoosh", 0.6, ninja.pos);
        yield 0.12;
        s.slow(0.26, 1.5);
      })(),
    );
    let foot = 0;
    yield* ride(
      s,
      ninja,
      [
        [V(-0.13, 0, z0), U, 0],
        [V(-0.55, 0.12, z0 + 0.45), U, 0.12],
        [V(-1.1, 1.0, 10.75), mid, 0.27],
        [V(-1.45, 1.8, 11.5), X, 0.4],
        [V(-1.46, 2.02, 13.0), X, 0.6],
        [V(-1.46, 1.98, 14.8), X, 0.83],
        [V(-1.4, 1.75, 16.3), X, 1.02],
        [V(-0.85, 1.0, 17.4), mid, 1.18],
        [V(-0.3, 0, 18.3), U, 1.34],
      ],
      () => {
        ninja.yaw = 0;
        hime.look([-0.4, 1.0, ninja.pos.z + 3]);
        const on = ninja.pos.x < -1.3;
        if (on && s.time - foot > 0.085) {
          foot = s.time;
          s.sound.play("wood", 0.5, ninja.pos, { rate: 1.15 });
          s.fx.dust(V(-1.46, ninja.pos.y, ninja.pos.z - 0.1), 2, { spread: 0.35, size: 0.06, alpha: 0.35, floor: -9, dir: V(0.6, 0, -0.6) });
        }
      },
    );
    // Down, and a long skid into the moonlight.
    s.lens.rush = 0;
    s.eye.cut(fixed([0.95, 0.5, 22.7], ninja, 40, { look: 0.62, lag: 14, creep: [-0.05, 0.02, 0.1] }));
    s.sound.play("thud", 0.5, ninja.pos, { rate: 1.5 });
    s.eye.kick(0.4);
    s.fx.dust(ninja.pos, 12, { spread: 1.2, size: 0.13 });
    ninja.gait = gaits.sneak;
    ninja.speed = 0;
    ninja.play({ ...poses.skid, yaw: 0.2, twist: -0.1 }, 0.04);
    s.run(
      (function* (): Script {
        for (let i = 0; i < 8; i++) {
          s.fx.dust(ninja.pos, 2, { spread: 0.5, dir: V(0, 0.2, 1.2) });
          yield 0.07;
        }
      })(),
    );
    yield* s.tween(0.75, (k) => (ninja.pos.z = 18.3 + 1.6 * k), "out");
    s.hud.press("見事");
    s.hud.sense(0.3);
    s.each.delete(hunt);
    glare.removeFromParent();
    yield 0.35;
    yield* setDown(s, ninja, hime, V(-0.98, 0, 20.0), 0.35);
  }, { trap });
  s.each.delete(hunt);
  glare.removeFromParent();
  ninja.play("stand", 0.16);
  ninja.turn(-0.5, 8);
  ninja.look(hime);
  hime.play({ ...poses.demure, lo: 0.42, ro: 0.42, lu: -0.55, ru: -0.55, lf: 0.05, rf: 0.05, li: 1, lr: 1, ri: 1, rr: 1 }, 0.1);
  hime.turn(1.0, 8);
  hime.look(ninja);
  hime.feel({ ...looks.keen, open: 0.8, tilt: 0.9, brow: -0.4, smile: -0.6, blush: 1, wide: 0.7 }, 12);
  yield 0.9;
  ninja.feel("soft");
  ninja.play({ ...poses.stand, bend: 0.34, nod: 0.2 }, 0.14);
  yield 1.2;
}
