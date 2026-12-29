// Home by moonlight, on a toad. The only scene in which nobody is chasing anybody.
import * as T from "three";
import { follow, type Rig } from "../camera";
import type { Job, Script } from "../clock";
import { looks } from "../face";
import type { Stage } from "../stage";
import { clamp, lerp, R, smoothstep, V } from "./kit";
import { astride, clasp, Hop, saddle } from "./mount";
import { valley as place } from "./places";

const ROAD = 46;
/** The road is a circle; u is the angle along it. */
export const way = (u: number, at: T.Vector3) => {
  at.set(Math.sin(u) * ROAD, 0.6 * Math.sin(u * 5), Math.cos(u) * ROAD);
  return u + Math.PI / 2;
};

/** Pines where the light was baked for them, and silver grass along the road. */
export function plant(s: Stage, thick = 1) {
  const up = V(0, 1, 0),
    q = new T.Quaternion(),
    spots = s.room!.spots,
    wood = s.props.many("pine", spots.length),
    n = Math.round(760 * thick),
    grass = s.props.field("susuki", n);
  spots.forEach(([x, y, z, k, a], i) => wood.put(i, V(x, y - 0.1, z), q.setFromAxisAngle(up, a), V(k, k, k)));
  wood.root.traverse((o) => (o.castShadow = false));
  const p = V();
  for (let i = 0; i < n; i++) {
    const u = R(-Math.PI, Math.PI),
      side = Math.random() < 0.5 ? -1 : 1,
      off = 3.1 + 5.2 * Math.random() ** 1.6;
    way(u, p);
    const r = ROAD + side * off;
    p.set(Math.sin(u) * r, ground(r, u), Math.cos(u) * r);
    const k = R(0.75, 1.35);
    grass.put(i, p, q.setFromAxisAngle(up, R(0, 6.28)), V(k, k * R(0.9, 1.15), k));
  }
  s.add(wood.root, grass.root);
  s.each.add(() => (grass.uniforms.uTime.value = s.time));
  return grass;
}
let feel: ((x: number, z: number) => number) | undefined;
const ground = (r: number, u: number) => feel?.(Math.sin(u) * r, Math.cos(u) * r) ?? 0;
/** The lie of the land, read off the set itself. */
function survey(s: Stage) {
  const cell = 1.5,
    n = 80,
    h = new Float32Array(n * n).fill(-99);
  s.room!.root.traverse((o) => {
    const m = o as T.Mesh;
    if (!m.isMesh || (m.material as T.Material).name !== "turf") return;
    const g = m.geometry,
      P = g.attributes.position as T.BufferAttribute,
      I = g.index!;
    const a = V(),
      b = V(),
      c = V();
    for (let i = 0; i < I.count; i += 3) {
      a.fromBufferAttribute(P, I.getX(i));
      b.fromBufferAttribute(P, I.getX(i + 1));
      c.fromBufferAttribute(P, I.getX(i + 2));
      const x0 = Math.ceil(Math.min(a.x, b.x, c.x) / cell),
        x1 = Math.floor(Math.max(a.x, b.x, c.x) / cell),
        z0 = Math.ceil(Math.min(a.z, b.z, c.z) / cell),
        z1 = Math.floor(Math.max(a.z, b.z, c.z) / cell);
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-9) continue;
      for (let zi = z0; zi <= z1; zi++)
        for (let xi = x0; xi <= x1; xi++) {
          const px = xi * cell - c.x,
            pz = zi * cell - c.z,
            u = ((b.z - c.z) * px + (c.x - b.x) * pz) / d,
            v = ((c.z - a.z) * px + (a.x - c.x) * pz) / d;
          if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
          const i = xi + n / 2,
            j = zi + n / 2;
          if (i >= 0 && i < n && j >= 0 && j < n) h[j * n + i] = u * a.y + v * b.y + (1 - u - v) * c.y;
        }
    }
  });
  const at = (x: number, z: number) => h[clamp(z + n / 2, 0, n - 1) * n + clamp(x + n / 2, 0, n - 1)];
  feel = (x, z) => {
    const u = x / cell,
      v = z / cell,
      i = Math.floor(u),
      j = Math.floor(v);
    return lerp(lerp(at(i, j), at(i + 1, j), u - i), lerp(at(i, j + 1), at(i + 1, j + 1), u - i), v - j);
  };
}

/** The valley as the road runs through it, for whoever else has business there. */
export function meadow(s: Stage, thick = 1) {
  survey(s);
  return plant(s, thick);
}

export function* away(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("toad");
  const toad = s.cast.toad,
    beast = toad.p.beast!;
  yield* s.enter(place);
  s.eye.box = undefined;
  if (s.node.shade) s.node.shade.visible = false;
  const grass = meadow(s);
  s.hud.film(true);
  s.hud.boss(null);
  s.sound.bed("river", 0);
  s.sound.bed("night", 0.8);
  s.sound.cue("ending", { now: true });
  s.sound.level(1, 0.3);
  for (const a of [ninja, hime]) {
    a.shown = true;
    a.p.blinks = true;
    a.look();
    a.feel("joy", 60);
  }
  toad.shown = true;
  toad.play({}, 0.001);
  toad.put([0, 0], 0);
  /** Single file, or with her on the side the lens is on. */
  const reseat = (side: -1 | 0 | 1 = 0) => {
    saddle(toad, ninja, -0.3 * side, side ? 0.24 : 0.14);
    saddle(toad, hime, 0.36 * side, side ? -0.16 : -0.6);
  };
  reseat();
  ninja.play(astride, 0.01);
  hime.play(clasp, 0.01);
  Object.assign(beast.want, { sink: 0, fly: 0, pitch: 0, roll: 0, head: 0, gape: 0, puff: 0, lids: 0, spread: 0, grin: 0 });
  Object.assign(beast.now, beast.want);
  const hop = new Hop(s, toad, [ninja, hime], way);
  s.subject = ninja;
  // The grass bows to it, and passes the news along.
  let ring = 99,
    push = 0;
  hop.landed = (p, effort) => {
    grass.uniforms.uPush.value.set(p.x, p.z, 4.2, 0);
    ring = 1.5;
    push = 2.6 * effort;
    s.eye.kick(clamp(0.9 - p.distanceTo(s.eye.cam.position) * 0.04, 0.12, 0.7) * effort ** 2);
    for (let i = 0; i < 26; i++) {
      const a = R(0, 6.28),
        r = R(2.4, 5);
      s.fx.smoke.emit(V(p.x + Math.cos(a) * r, p.y + R(0.8, 1.6), p.z + Math.sin(a) * r), V(Math.cos(a) * R(0.4, 1.6), R(0.8, 2.6), Math.sin(a) * R(0.4, 1.6)), { life: R(1.6, 3.4), size: R(0.02, 0.05), grow: 0.01, alpha: 0.85, drag: 1.4, rise: 0.15, c: 0xf4f0e4 });
    }
  };
  s.each.add((dt) => {
    ring += dt * 11;
    push *= Math.exp(-dt * 2.2);
    grass.uniforms.uWave.value.set(ring, 2.4 * Math.exp(-ring * 0.12));
    grass.uniforms.uPush.value.w = push;
  });

  yield* s.beat("away.seat", undefined, { hop, grass, reseat });

  const aside = (at: [number, number, number], to: [number, number, number], fov: number, o: { creep?: [number, number, number]; blur?: number } = {}): Rig => {
    const p = V();
    let ready = false;
    return (q, t, dt) => {
      const seat = toad.p.where("chest", V(), 0, 1.5, -0.6);
      if (!ready) p.copy(seat);
      ready = true;
      p.x = seat.x;
      p.z = seat.z;
      p.y += (seat.y - p.y) * (1 - Math.exp(-24 * dt));
      const y = toad.yaw,
        f = V(Math.sin(y), 0, Math.cos(y)),
        r = V(-f.z, 0, f.x),
        c = o.creep ?? [0, 0, 0];
      q.at.copy(p).addScaledVector(r, at[0] + c[0] * t).addScaledVector(f, at[2] + c[2] * t);
      q.at.y += at[1] + c[1] * t;
      q.to.copy(p).addScaledVector(r, to[0]).addScaledVector(f, to[2]);
      q.to.y += to[1];
      q.fov = fov;
      q.blur = o.blur ?? 0;
    };
  };
  let ride: Job | undefined;
  const kit = { hop, aside, reseat, rest: () => s.stop(ride) };

  yield* s.beat("away.fall", function* () {
    // --- it comes down out of the moon
    const low = V(Math.sin(0.3) * 36.5, 0, Math.cos(0.3) * 36.5);
    low.y = ground(36.5, 0.3) + 0.75;
    hop.place(-0.12);
    Object.assign(beast.want, { fly: 1, pitch: 0.3, spread: 0.8 });
    Object.assign(beast.now, beast.want);
    s.eye.cut((q, t) => {
      q.at.copy(low);
      way(0.36, q.to);
      q.to.y += lerp(9, 3.4, smoothstep(t, 0.2, 1.2));
      q.fov = 52;
    });
    s.run(s.fade(1, 0.25));
    yield* s.tween(0.95, (k) => {
      hop.at = lerp(-0.16, 0.34, k);
      toad.yaw = way(hop.at, toad.pos);
      toad.pos.y += 13 * (1 - k * k);
    }, "line");
    Object.assign(beast.want, { fly: 0, sink: 1, spread: 0, pitch: 0.05 });
    beast.speed = 32;
    beast.jolt(-6);
    s.sound.play("heavy", 1, toad.pos, { rate: 0.55 });
    s.sound.play("drum", 0.8, undefined, { rate: 0.55 });
    hop.landed?.(toad.pos, 1);
    yield 0.5;
    yield* hop.leap(0.72, 6, 1.0, 0.3);
  }, kit);

  yield* s.beat("away.play", function* () {
    // --- PLAY: a horse would have been quicker to explain
    s.hud.film(false);
    s.hud.goal("姫を里へ送り届けよ");
    s.hud.place(0, "月下の街道");
    s.say("ride", hime);
    hop.place(-1.66);
    s.eye.cut(follow(toad, { back: 9.2, up: 4.4, look: 2.7, ahead: 6, fov: 58, lag: 6, swing: 3.5 }));
    for (let i = 0; i < 3; i++) {
      s.hud.ask("跳", i ? "跳べ" : "大蝦蟇・跳躍", 0.32);
      s.run(s.after(0.3, () => s.hud.press(["良し", "見事", "極"][i])));
      yield* hop.leap(hop.at + [0.2, 0.24, 0.34][i], [2.6, 3.4, 6.2][i], [0.78, 0.9, 1.25][i], 0.34);
    }
  }, kit);

  // --- a girl who has been looking at one wall for a long time
  s.hud.film(true);
  s.hud.goal("");
  reseat(1);
  hop.place(0.12);
  ride = s.run(hop.along(0.12, 1.25, 1.05, 0.12));
  yield* s.beat("away.talk", function* () {
    ninja.feel("calm", 60);
    hime.feel({ ...looks.alert, wet: 0.5, iris: 1.15 }, 60);
    hime.look([Math.sin(1.72) * 220, 84, Math.cos(1.72) * 220]);
    s.eye.cut(aside([-3.5, -0.1, 0.7], [0, 0.86, 0.15], 38, { creep: [0.12, 0, 0] }));
    yield 0.8;
    s.say("close", hime);
    yield 1.3;
    hime.feel({ ...looks.soft, open: 0.9, iris: 1.2, wet: 0.8, blush: 0.4 }, 4);
    ninja.look(hime);
    yield 1.9;

    // --- she turns round
    s.stop(ride);
    hop.place(1.85);
    reseat(-1);
    ride = s.run(hop.along(0.12, 1.2, 1.1, 0.12));
    ninja.look();
    ninja.shown = false;
    hime.look();
    hime.feel({ ...looks.smug }, 60);
    hime.layer("scold", (t) => ({ ro: 0.12, ru: 0.12, rf: 0.72, ri: 0, rr: 1, rh: 1, rb: 0.35 * Math.sin(t * 9) * Math.exp(-t * 0.3), nod: 0.05 * Math.sin(t * 4.5), tilt: 0.06 }), 60);
    s.eye.cut(aside([0.1, 0.72, 2.7], [0.36, 0.8, -0.1], 30, { creep: [0, 0, -0.06], blur: 0.35 }));
    yield 0.35;
    yield* s.speak("next", 0.2, hime);
    hime.layer("scold", null, 99);
    ninja.shown = true;
    hime.shown = false;
    ninja.feel({ ...looks.alert }, 60);
    s.eye.cut(aside([-0.05, 0.78, 2.9], [-0.3, 0.86, 0.1], 30, { creep: [0, 0, -0.06], blur: 0.35 }));
    yield 0.5;
    ninja.feel({ ...looks.shock, open: 1.15, iris: 0.75 }, 14);
    yield* s.speak("nexttime", 0.25, ninja);
    hime.shown = true;

    // --- and laughs
    s.stop(ride);
    hop.place(0.12);
    reseat(1);
    ride = s.run(hop.along(0.12, 1.25, 1.05, 0.12));
    hime.feel({ ...looks.joy, blush: 0.6 }, 60);
    ninja.look();
    ninja.feel({ ...looks.strain, blush: 1, open: 0.8 }, 60);
    hime.layer("lean", { side: -0.22, tilt: -0.2, bend: 0.06 }, 3);
    s.eye.cut(aside([-3.3, 0.0, 1.5], [0, 0.72, 0.5], 42, { creep: [0, 0.02, 0.05] }));
    yield* s.speak("giggle", 0.1, hime);
    // Somebody has been listening.
    s.eye.cut(aside([-3.9, -0.55, 5.6], [0, -0.12, 1.3], 42, { creep: [0.06, 0, 0] }));
    yield 0.4;
    beast.look = { x: 0.1, y: 0.4 };
    yield 0.45;
    beast.want.grin = 1;
    beast.wink(0);
    s.sound.play("croak", 0.7, toad.pos, { rate: 1.05 });
    yield 0.95;
    beast.look = { x: 0, y: 0 };
  }, kit);

  yield* s.beat("away.last", function* () {
    // --- until next time
    s.stop(ride);
    hime.layer("lean", null, 99);
    hime.feel("joy", 60);
    reseat();
    hop.place(-1.74);
    s.subject = toad;
    const eye = V();
    way(-1.6, eye);
    eye.y = 1.3;
    eye.x += 0.9;
    let climb = 0;
    s.eye.cut((q, t) => {
      q.at.copy(eye);
      q.at.y += 0.1 * t;
      way(-0.93, q.to);
      q.to.y = lerp(4.2, 8.6, climb);
      q.fov = lerp(48, 38, climb);
    });
    s.run(s.after(1.9, () => s.run(s.tween(3.2, (k) => (climb = k)))));
    yield* hop.leap(-1.46, 4.4, 1.05, 0.22);
    yield* hop.leap(-1.24, 3.2, 0.95, 0.2);
    yield* hop.leap(-1.0, 2.6, 0.9, 0.2);
    // Clear of the gate, and once more for the moon's sake.
    s.run(s.tween(1.2, (k) => (s.near = 1 - 0.85 * k)));
    s.sound.play("croak", 0.6, toad.pos, { rate: 0.7 });
    s.run(hop.leap(-0.46, 15, 2.5, 0.42));
    yield 1.35;
    s.slow(0.17, 4.2);
    yield* s.pause(0.45);
    s.sound.play("drum", 0.9, undefined, { rate: 0.75 });
    s.hud.clear("任務完了", "姫、無事に里へ");
    yield* s.pause(1.2);
    s.snap("月夜");
    yield* s.pause(3.7);
    yield* s.fade(0, 1.4);
    s.hud.clear(null);
  }, kit);

  for (const a of [ninja, hime]) (a.layer("jog", null, 99), (a.mount = undefined));
}
