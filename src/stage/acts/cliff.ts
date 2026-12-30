// Out at last, and nowhere left to stand. What waits in the moat owes him a favour.
import * as T from "three";
import type { Actor } from "../actor";
import { chase, face, fixed, follow } from "../camera";
import type { Job, Script } from "../clock";
import { looks } from "../face";
import { clip, gaits, poses, reversed } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { clamp, hold, lerp, light, R, smoothstep, stroke, sword, V } from "./kit";
import { Geyser, Ribbon, sigil, spray, Tongue, Wreck } from "./magic";
import { astride, clasp, saddle } from "./mount";
import { cliff as place } from "./places";

const fists: Part = { li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8 };
const loom: Part = { ...fists, ax: 0.1, bx: 0.1, az: 0.12, bz: -0.12, lo: 0.6, lu: -0.4, lf: 0.3, ro: 0.5, ru: -0.3, rf: 0.5, bend: 0.08 };
export const sit: Part = { y: -0.37, z: -0.02, pitch: -0.08, bend: 0.14, ax: 0.07, bx: 0.08, az: 0.38, bz: 0.34, ap: -0.9, bp: -0.95, aw: 0.2, bw: 0.25, lo: 0.6, lu: -0.8, lf: 0.05, li: 0, lr: 0.2, ro: 0.6, ru: -0.8, rf: 0.05, ri: 0, rr: 0.2 };
const prone: Part = { y: -0.3, pitch: 1.2, bend: -0.2, nod: -0.3, az: -0.25, bz: -0.3, ap: 1.2, bp: 1.2, lo: 0.8, lu: 0.6, lf: 0.4, ro: 0.8, ru: 0.6, rf: 0.4, li: 0.2, lr: 0.2, ri: 0.2, rr: 0.2 };
/** A splintered hole with somebody's eye behind it. */
export function peephole(s: Stage, at: T.Vector3, size: number) {
  const u = { uK: { value: 0 }, uEye: { value: new T.Vector2(2, 0) }, uLook: { value: new T.Vector2() }, uWide: { value: 0.8 } };
  const m = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `varying vec2 p; uniform float uK, uWide; uniform vec2 uEye, uLook;
        float h(float n) { return fract(sin(n * 127.1) * 43758.5); }
        void main() { float a = atan(p.y, p.x) * 2.2282, i = floor(a), f = a - i; float r = length(p * vec2(1.25, 1.));
          float jag = (mix(h(mod(i, 14.)), h(mod(i + 1., 14.)), f) * .34 + .5) * uK, fresh = jag + .1 * h(floor(a * 3.));
          if (r > fresh) discard;
          vec3 c = vec3(.50, .27, .12) * (.5 + .5 * h(floor(p.x * 22.)));
          if (r < jag) { c = mix(vec3(.028, .006, .004), vec3(.20, .035, .018), smoothstep(-.4, .7, p.y + p.x * .4));
            vec2 q = p - uEye; float lid = step(abs(q.y - .04), .38 * uWide * sqrt(max(0., 1. - q.x * q.x / .28)));
            float d = length(q), pu = length(q - uLook);
            vec3 e = mix(vec3(2.6, 1.5, .12), vec3(1.5, .5, .02), smoothstep(.1, .44, d)); e *= smoothstep(.15, .19, pu); e += vec3(2.5) * smoothstep(.055, .03, length(q - uLook - vec2(-.07, .08)));
            c = mix(c, e, lid * smoothstep(.5, .46, d));
            c *= smoothstep(jag, jag - .12, r) * .85 + .15; }
          gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  m.position.copy(at);
  s.add(m);
  return u;
}

export function* cliff(s: Stage): Script {
  const ninja = s.cast.ninja,
    hime = s.cast.princess;
  yield* s.call("oni");
  yield* s.call("toad");
  const oni = s.cast.oni,
    toad = s.cast.toad,
    beast = toad.p.beast!;
  yield* s.enter(place);
  s.fetch("valley");
  const node = s.node;

  // --- nobody moves
  s.hud.film(true);
  s.hud.sense(null);
  s.hud.boss(null);
  s.sound.cue(undefined, { out: 0.1 });
  s.sound.bed("hall", 0);
  s.sound.bed("night", 1);
  s.sound.bed("river", 0.25);
  ninja.shown = hime.shown = true;
  ninja.put([0.16, 0.95], 0);
  hime.put([0.0, 2.5], Math.PI + 0.35);
  ninja.play(prone, 0.001);
  hime.play({ ...sit, pitch: -0.36, bend: 0.1, nod: 0.3, lu: -0.6, ru: -0.6, lf: -0.55, rf: -0.55 }, 0.001);
  ninja.feel("shut", 60);
  hime.feel("shut", 60);
  s.subject = hime;
  for (let i = 0; i < 14; i++) s.fx.smoke.emit(V(R(-1.7, 1.7), R(0.05, 0.3), R(0.4, 1.4)), V(R(-0.2, 0.2), R(0, 0.12), R(0.1, 0.5)), { life: R(1.4, 2.6), size: R(0.3, 0.6), grow: 0.5, alpha: 0.22, drag: 1, c: 0xb9c4d8 });
  s.eye.box = new T.Box3(V(-60, -40, 0.45), V(60, 60, 80));
  s.eye.cut(fixed([-2.9, 0.46, 3.7], [0.1, 0.6, 1.5], 40, { creep: [0.09, 0, -0.03] }));
  yield* s.fade(1, 0.7);
  hime.feel({ ...looks.alert, open: 0.7 }, 5);
  hime.layer("glance", { turn: 0.2, nod: 0.12 }, 4);
  yield 0.6;
  ninja.feel({ ...looks.calm, open: 0.5 }, 5);
  ninja.layer("rise", { nod: -0.95, bend: -0.35 }, 5);
  yield 0.8;

  // --- a breath
  for (const a of [ninja, hime]) for (const l of ["glance", "rise"]) a.layer(l, null, 99);
  ninja.put([0.06, 0.42], 0);
  hime.put([-0.3, 1.92], Math.PI);
  const sigh = (t: number): Part => ({ bend: 0.14 + 0.16 * smoothstep(t, 0.55, 1.1), nod: 0.24 * smoothstep(t, 0.55, 1.1), y: -0.37 + 0.02 * smoothstep(t, 0, 0.5) - 0.03 * smoothstep(t, 0.55, 1.0) });
  ninja.play(sit, 0.001);
  hime.play(sit, 0.001);
  ninja.layer("sigh", sigh, 60);
  hime.layer("sigh", sigh, 60);
  ninja.feel({ ...looks.soft, open: 0.1, mouth: 0.3 }, 60);
  hime.feel({ ...looks.soft, open: 0.1, mouth: 0.35, blush: 0.6 }, 60);
  s.eye.cut(fixed([2.45, 0.6, 1.2], [-0.2, 0.52, 1.02], 33, { creep: [-0.03, 0, 0], blur: 0.12 }));
  s.sound.play("silk", 0.3, ninja.pos);
  yield 1.55;
  // Which is all they get.
  const blade = sword(s, oni);
  blade.held = false;
  const thrust = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0))),
    stab = (tip: number) => blade.mesh.position.set(-0.32, 0.36, tip - 1.78 * blade.size);
  blade.mesh.quaternion.copy(thrust);
  const hole = peephole(s, V(-0.32, 0.56, 0.115), 0.44),
    hunt = { on: true }; // whoever is behind that gate means to come through it
  yield* s.beat("cliff.door", function* () {
    stab(-0.5);
    s.run(s.tween(0.045, (k) => stab(lerp(-0.3, 1.36, k)), "out"));
    hole.uK.value = 0.35;
    s.sound.play("snap", 1, V(0.3, 0.6, 0), { rate: 0.8 });
    s.sound.play("draw", 1, V(0.3, 0.6, 0.5), { rate: 1.3 });
    s.sound.play("thud", 1, V(0.3, 0.6, 0), { rate: 1.4 });
    s.fx.splinters(V(-0.32, 0.56, 0.2), 34, 1.3, 0xa06a3a);
    s.hit(0.05, 0.7);
    blade.shine.value = 2.6;
    s.run(s.tween(0.5, (k) => (blade.glint.value = lerp(0.3, 1.25, k)), "line"));
    for (const a of [ninja, hime]) a.layer("sigh", null, 99);
    const stiff: Part = { ...sit, bend: -0.06, nod: 0, pitch: -0.12 };
    ninja.play(stiff, 0.02);
    hime.play({ ...stiff, pitch: -0.2, lu: -0.55, ru: -0.55, lo: 0.75, ro: 0.75 }, 0.02);
    ninja.p.blinks = hime.p.blinks = false;
    ninja.feel({ ...looks.shock, open: 1.35, iris: 0.42, mouth: 0.12, gx: -0.75 }, 60);
    hime.feel({ ...looks.shock, open: 1.4, iris: 0.4, mouth: 0.2, gx: 0 }, 60);
    const ring = s.time;
    const quiver = () => blade.held || (blade.mesh.position.y = 0.36 + 0.012 * Math.exp(-(s.time - ring) * 5) * Math.sin((s.time - ring) * 90));
    s.each.add(quiver);
    yield 1.25;
    ninja.layer("slide", { turn: -0.32, tilt: 0.08 }, 5);
    yield 0.65;
    // Out it goes, slowly, with a sound like a promise.
    s.sound.play("draw", 0.7, V(0.3, 0.6, 0), { rate: 0.55 });
    yield* s.tween(0.4, (k) => stab(lerp(1.36, -0.4, k)), "in");
    hole.uK.value = 1;
    s.sound.play("snap", 0.7, V(0.3, 0.6, 0), { rate: 1.2 });
    s.fx.splinters(V(-0.32, 0.56, 0.2), 12, 0.7, 0xa06a3a);
    s.eye.cut(fixed([-0.62, 0.62, 1.55], [-0.33, 0.56, 0.1], 19, { creep: [0, 0, -0.08] }));
    yield 0.35;
    s.sound.play("drum", 0.8, undefined, { rate: 0.7 });
    s.run(s.tween(0.16, (k) => hole.uEye.value.set(lerp(-1.3, -0.05, k), 0), "out"));
    hole.uLook.value.set(-0.25, 0.02);
    yield 0.5;
    s.run(s.tween(0.09, (k) => hole.uLook.value.set(lerp(-0.25, 0.13, k), 0.02), "out"));
    yield 0.42;
    s.run(s.tween(0.07, (k) => (hole.uLook.value.set(lerp(0.13, -0.06, k), 0), (hole.uWide.value = lerp(0.8, 1.25, k))), "out"));
    s.sound.play("drum", 1, undefined, { rate: 0.55 });
    s.say("hii", hime);
    yield 0.62;
  }, { blade, hole, stab, hunt });

  // --- PLAY: to the bridge
  ninja.layer("slide", null, 99);
  ninja.p.blinks = hime.p.blinks = true;
  s.hud.film(false);
  s.hud.place(0, "断崖");
  s.hud.goal("橋を渡れ");
  s.sound.cue("escape", { now: true });
  s.sound.level(0.9, 0.1);
  s.subject = ninja;
  ninja.put([0.32, 2.7], 0);
  hime.put([-0.38, 2.35], 0);
  ninja.play("stand", 0.01);
  hime.play("stand", 0.01);
  ninja.feel("strain", 40);
  hime.feel("fear", 40);
  const hands = s.link(ninja, "R", hime, "L");
  hands.k = 1;
  ninja.start([[0.3, 5], [0.22, 7.75]], { gait: "dash", speed: 3.7, from: 2.2, acc: 14 });
  hime.start([[-0.38, 5], [-0.4, 7.2]], { gait: "patter", speed: 3.6, from: 2.2, acc: 12 });
  s.eye.cut(follow(ninja, { back: 2.5, up: 1.45, side: 0.35, look: 1.12, ahead: 3.4, fov: 54, yaw: 0, lag: 6 }));
  s.say("bridge", ninja);
  const thump = (k: number) => {
    if (!hunt.on) return;
    s.sound.play("crash", 0.8 * k, V(0, 1, 0), { rate: 0.8, vary: 0.1 });
    s.sound.play("heavy", k, V(0, 1, 0), { rate: 0.9 });
    s.eye.kick(0.55 * k);
    s.run(s.tween(0.3, (q) => (node.gate.position.z = 0.09 * k * Math.exp(-q * 5) * Math.cos(q * 14))));
    s.fx.dust(V(0, 2.8, 0.3), 10, { spread: 1.8, up: -0.8, alpha: 0.4 });
  };
  s.run(s.after(0.35, () => thump(0.8)));
  s.run(s.after(1.0, () => thump(1)));
  yield () => !ninja.moving;

  // --- there is no bridge
  s.hud.film(true);
  s.sound.level(0.25, 0.4);
  ninja.put([0.26, 8.12], 0);
  hime.put([-0.42, 7.72], 0);
  s.unlink(ninja);
  s.eye.cut(fixed([0.75, 0.62, 11.2], [-0.08, 0.72, 8.0], 40, { creep: [0, 0, 0.1] }));
  const teeter = (t: number): Part => {
    const w = t * 15,
      k = Math.exp(-t * 1.1);
    return { pitch: 0.24 * k * Math.sin(t * 7 + 0.6), bend: 0.12, z: 0.03, lo: 0.85, lu: 0.4 + 0.5 * Math.sin(w) * k, lf: 0.5 * Math.cos(w) * k, ro: 0.85, ru: 0.4 + 0.5 * Math.sin(w + 2.4) * k, rf: 0.5 * Math.cos(w + 2.4) * k, li: 0, lr: 0, ri: 0, rr: 0, ap: 0.3 * k, bp: 0.3 * k };
  };
  ninja.play("stand", 0.01);
  ninja.layer("teeter", teeter, 60);
  ninja.feel({ ...looks.shock, mouth: 0.5 }, 60);
  hime.play({ ...poses.tug, rf: 0, ro: 0.05, ru: 0.02, lo: 0.05, lu: 0.02, lf: 0.95, pitch: -0.24, az: 0.2, bz: 0.06, bp: 0 }, 0.01);
  hime.feel("shock", 60);
  s.sound.play("gravel", 0.8, ninja.pos);
  const crumb = (n: number) => {
    for (let i = 0; i < n; i++) s.fx.chips.emit(V(ninja.pos.x + R(-0.4, 0.4), 0.02, 8.5), V(R(-0.4, 0.4), R(0.2, 1.2), R(0.5, 1.8)), [R(0.03, 0.08), R(0.03, 0.06), R(0.03, 0.06)], { life: 1.6, c: 0x8a909a, floor: -99 });
  };
  crumb(12);
  yield 1.05;
  ninja.layer("teeter", null, 8);
  ninja.play({ ...poses.ready, bend: 0.26, nod: 0.25, pitch: 0.08 }, 0.12);
  ninja.look([0, -12, 13]);
  hime.look([0, -12, 13]);
  // What there is instead.
  s.eye.cut(fixed([0.3, 3.7, 7.1], [0.05, -8, 11.4], 62, { creep: [0, 0.1, 0.14] }));
  const plank = s.props.make("plank");
  plank.position.set(0.3, -0.12, 9.75);
  plank.rotation.set(0, Math.PI / 2, 0.05);
  s.add(plank);
  s.sound.play("creak", 0.7, plank.position, { rate: 1.3 });
  let vy = 0;
  yield 0.35;
  const sinking = (dt: number) => {
    vy += 9.8 * dt;
    plank.position.y -= vy * dt;
    plank.rotation.x += 2.4 * dt;
    plank.rotation.z += 1.5 * dt;
    if (plank.position.y > -18) return;
    s.each.delete(sinking);
    plank.visible = false;
    s.water?.ring(0.3, 9.9, 0.5);
    s.sound.play("splash", 0.18, V(0, -14, 12), { rate: 1.3 });
  };
  s.each.add(sinking);
  yield* s.speak("cliff", 0.35, hime);

  // --- no door, either
  for (const a of [ninja, hime]) a.look();
  s.subject = ninja;
  const boards: { at: T.Vector3; long: number; wide: number; thick: number }[] = [];
  const cutA = (x: number) => 0.98 + 0.42 * x,
    cutB = (x: number) => 2.16 - 0.36 * x;
  for (let i = 0; i < 9; i++) {
    const x = -1.7 + (3.4 * (i + 0.5)) / 9;
    const y = [0, Math.min(cutA(x), cutB(x)), Math.max(cutA(x), cutB(x)), 2.9];
    for (let j = 0; j < 3; j++) if (y[j + 1] - y[j] > 0.05) boards.push({ at: V(x, (y[j] + y[j + 1]) / 2, 0), long: y[j + 1] - y[j], wide: 0.37, thick: 2.4 });
  }
  const wreck = new Wreck(s, boards, 0x9a5a40);
  wreck.shown = false;
  s.each.add((dt) => wreck.update(dt));
  ninja.put([0.9, 7.85], Math.PI + 0.15);
  hime.put([-0.88, 7.95], Math.PI - 0.15);
  ninja.play({ ...poses.halt, lo: 0.95, lu: 0.0, lf: -0.1 }, 0.01);
  hime.play("clutch", 0.01);
  s.eye.cut(fixed([0.02, 1.12, 10.9], [0, 1.2, 1.0], 36, { creep: [0, 0, -0.12] }));
  yield* s.beat("cliff.gate", function* () {
    yield 0.6;
    const gash = (f: (x: number) => number, dir: number) => {
      const a = V(-1.75 * dir, f(-1.75 * dir), 0.14),
        b = V(1.75 * dir, f(1.75 * dir), 0.14),
        m = new T.Mesh(new T.PlaneGeometry(1, 0.05).translate(0.5, 0, 0), new T.MeshBasicMaterial({ ...light, color: new T.Color(2.4, 2.8, 3.6) }));
      const d = b.clone().sub(a);
      m.position.copy(a);
      m.rotation.z = Math.atan2(d.y, d.x);
      s.add(m);
      s.sound.play("sweep", 1, a, { rate: 1.3 });
      s.sound.play("clash", 0.8, a, { rate: 0.9 });
      s.eye.kick(0.35);
      s.run(
        (function* (): Script {
          yield* s.tween(0.06, (k) => {
            m.scale.set(d.length() * k, 1, 1);
            for (let i = 0; i < 5; i++) s.fx.sparks.emit(a.clone().addScaledVector(d, k), V(R(-1, 1), R(-0.4, 2), R(1, 4)), { life: R(0.2, 0.5), w: 0.008, len: 0.05, power: 6, c: 0xffd9a0 });
          }, "line");
          yield* s.tween(0.5, (k) => m.scale.setY(1 - 0.92 * k));
          m.visible = false;
        })(),
      );
    };
    gash(cutA, 1);
    hime.layer("flinch", { y: -0.06, nod: 0.2, bend: 0.12 }, 30);
    yield 0.34;
    gash(cutB, -1);
    yield 0.75;
    // Three pieces of a gate, and then a great many.
    node.gate.visible = false;
    hole.uK.value = 0;
    wreck.shown = true;
    for (let i = 0; i < wreck.size; i++) {
      const p = wreck.at(i);
      wreck.push(i, V(p.x * 1.4 + R(-1.4, 1.4), R(0.4, 3.6), R(2.4, 7.4)), V(R(-9, 9), R(-5, 5), R(-7, 7)));
    }
    s.sound.play("crash", 1, V(0, 1, 0), { rate: 0.9 });
    s.sound.play("burst", 1, V(0, 1, 0), { rate: 0.6 });
    s.sound.play("drum", 1, undefined, { rate: 0.6 });
    s.sound.cue("danger", { now: true });
    s.sound.level(1, 0.1);
    s.hit(0.06, 1);
    s.fx.splinters(V(0, 1.3, 0.3), 60, 2, 0x7a4a30);
    const inner = (s.fx.torch = { at: V(0, 1.9, -1.4), c: new T.Color(0xff8038), k: 3.4 });
    for (let i = 0; i < 46; i++) s.fx.smoke.emit(V(R(-1.5, 1.5), R(0.1, 2.6), R(-0.4, 0.3)), V(R(-0.7, 0.7), R(0, 0.7), R(0.8, 4.2)), { life: R(1.6, 3.4), size: R(0.35, 0.7), grow: 0.9, alpha: 0.42, drag: 1.7, c: 0xc9b8a8 });
    oni.shown = true;
    oni.put([0.05, -1.7], 0);
    oni.play(loom, 0.001);
    oni.feel({ ...looks.calm }, 60);
    oni.look();
    blade.held = true;
    blade.both = 0;
    blade.shine.value = 1.2;
    blade.lie.set(-0.5, -0.4, -0.75).normalize();
    const step = oni.onStep;
    oni.onStep = (_l, f) => {
      s.sound.play("heavy", 0.6 * f, oni.pos, { vary: 0.1 });
      s.eye.kick(clamp(0.5 - oni.pos.distanceTo(s.eye.cam.position) * 0.03, 0.1, 0.4) * f);
      s.fx.dust(oni.pos, 3, { spread: 0.7, alpha: 0.2 });
    };
    for (const a of [ninja, hime]) {
      a.layer("flinch", { y: -0.12, bend: 0.3, nod: 0.25, lu: 0.3, ru: 0.3, lf: 0.5, rf: 0.5 }, 40);
      a.feel("shock", 60);
    }
    yield 0.35;
    for (const a of [ninja, hime]) a.layer("flinch", null, 5);
    oni.start([[0.05, 5.0]], { gait: "stomp", speed: 1.5, from: 1.2 });
    yield 0.95;
  }, { blade, hole, wreck });

  // --- he is in no hurry
  s.sound.level(0.55, 0.6);
  let scrape: Job | undefined;
  // The point trails behind him and writes on the stones.
  const drag = () => {
    blade.mark.set(oni.pos.x - 1.25, 0.03, oni.pos.z - 1.75);
    blade.bite = 1;
  };
  yield* s.beat("cliff.end", function* () {
    s.subject = oni;
    s.hud.boss("鬼面の武者");
    s.each.add(drag);
    scrape = s.run(
      (function* (): Script {
        for (let i = 0; ; i++) {
          const p = blade.at(1);
          for (let j = 0; j < 2; j++) s.fx.sparks.emit(p, V(R(-1.2, 0.6), R(0.3, 2.2), R(-2.4, -0.2)), { life: R(0.15, 0.45), w: R(0.004, 0.008), len: 0.03, power: R(3, 7), c: 0xffb45a });
          if (i % 9 === 0) s.sound.play("draw", 0.4, p, { rate: 0.6, vary: 0.12 });
          yield 0.035;
        }
      })(),
    );
    oni.put([0.05, 0.9], 0);
    oni.start([[0.05, 5.1]], { gait: "stomp", speed: 1.35, from: 1.35 });
    s.eye.cut(fixed([-2.5, 0.24, 5.3], [-0.1, 1.42, 2.2], 44, { creep: [0, 0, 0.3] }));
    yield 0.5;
    s.say("end", oni);
    yield 1.75;
    s.eye.cut(face(oni, [0.35, -0.5, 2.7], 32, { yaw: 0, lag: 9, creep: [0, 0, -0.18], aim: [0, 0.02, 0] }));
    yield 1.45;
  }, { blade, drag });
  yield* s.linger();

  // --- the last thing he asks of her
  s.sound.level(0.3, 0.8);
  s.subject = hime;
  s.hud.boss(null);
  const his = 2.72,
    hers = -2.02; // turned half to each other, half to us
  // First, where they are.
  const stump = node.bridge;
  ninja.put([-0.44, 8.9], Math.PI);
  hime.put([0.44, 8.62], Math.PI);
  ninja.play({ ...poses.ready, y: -0.02, bend: 0.06 }, 0.01);
  hime.play({ ...poses.clutch }, 0.01);
  ninja.feel("strain", 60);
  hime.feel("fear", 60);
  ninja.look([0, 1.4, 4]);
  hime.look([1.2, -8, 14]);
  ninja.start([[-0.44, 9.27]], { gait: "tiptoe", speed: 0.6, face: Math.PI });
  hime.start([[0.44, 8.93]], { gait: "tiptoe", speed: 0.6, face: Math.PI });
  oni.put([0.05, 3.2], 0);
  oni.start([[0.05, 5.0]], { gait: "stomp", speed: 1.2, from: 1.2 });
  s.eye.box = undefined;
  s.eye.cut(fixed([-8.6, 2.6, 15.6], [0.1, -0.9, 7.6], 40, { creep: [0.12, -0.02, -0.1] }));
  s.sound.play("creak", 0.8, V(0, 0, 9), { rate: 0.8 });
  s.run(s.tween(0.7, (k) => (stump.rotation.x = 0.045 * k), "over"));
  s.run(s.after(0.5, () => crumb(9)));
  yield 1.7;
  ninja.put([-0.47, 9.27], his);
  hime.put([0.47, 8.93], hers);
  hime.look([-0.25, 0.1, 7.5], 0.45);
  hime.feel({ ...looks.fear, gx: 0.3, gy: -0.6 }, 60);
  s.eye.cut(fixed([-1.02, 0.42, 6.5], [0.0, 1.12, 9.1], 38, { creep: [0.02, 0.01, 0.06] }));
  yield 0.55;
  ninja.look(hime, 0.35);
  ninja.feel({ ...looks.calm, open: 0.85, smile: 0.1, gx: -0.55 }, 7);
  ninja.play({ ...poses.stand, bend: 0.04, lo: 0.1, lu: -0.32, lf: 0.86, li: 0, lr: 1.2, lh: 0, lt: 0.3 }, 0.22);
  yield* s.beat("cliff.trust", function* () {
    s.say("trust", ninja);
    yield 1.35;
  });
  hime.look(ninja, 0.4);
  hime.feel({ ...looks.alert, mouth: 0.05, gx: 0.55 }, 8);
  yield 0.45;
  hime.shown = false;
  ninja.feel({ ...looks.calm, open: 0.85, smile: 0.1 }, 7);
  s.eye.cut(face(ninja, [0.55, -0.02, 1.95], 26, { blur: 0.4, creep: [0, 0, -0.08] }));
  yield 1.65;
  // He is very close now.
  hime.shown = true;
  ninja.shown = false;
  s.eye.cut(face(hime, [0.5, -0.02, 1.95], 25, { blur: 0.4, creep: [0, 0, -0.1] }));
  hime.feel({ ...looks.alert, wet: 0.6, iris: 1.1 }, 60);
  yield 0.55;
  hime.feel({ ...looks.soft, open: 0.72, iris: 1.25, smile: 0.7, blush: 0.75, wet: 0.9 }, 5);
  hime.play({ ...poses.stand, ro: 0.1, ru: -0.3, rf: 0.84, ri: 0.2, rr: 0.4, lo: 0.0, lu: -0.05, lf: 0.6 }, 0.2);
  yield 0.2;
  yield* s.beat("cliff.always", () => s.speak("always", 0.15, hime));
  ninja.shown = true;

  // --- and down
  s.stop(scrape);
  s.each.delete(drag);
  blade.bite = 0;
  s.sound.cue("blade", { now: true });
  s.sound.level(0.9, 0.1);
  s.hud.boss("鬼面の武者");
  s.subject = oni;
  s.eye.box = undefined;
  ninja.look(oni);
  hime.look(oni);
  ninja.put([-0.42, 9.2], Math.PI);
  hime.put([0.42, 9.2], Math.PI);
  ninja.play({ ...poses.ready }, 0.01);
  hime.play({ ...poses.clutch }, 0.01);
  ninja.feel("keen", 60);
  hime.feel({ ...looks.alert, brow: -0.2 }, 60);
  const joined = s.link(ninja, "L", hime, "R");
  joined.k = 1;
  let fell = 0,
    a0 = [ninja.pos.clone(), hime.pos.clone()];
  const topple = (dt: number) => {
    fell += dt;
    const k = smoothstep(fell, 0, 0.6),
      tilt = 1.2 * k * k + Math.max(0, fell - 0.5) * 0.35;
    [ninja, hime].forEach((a, i) => {
      a.pos.set(a0[i].x, a0[i].y - 0.5 * 9.8 * Math.max(0, fell - 0.24) ** 2, a0[i].z + 1.1 * k + Math.max(0, fell - 0.4) * 2.2);
      a.up.set(0, Math.cos(tilt), Math.sin(tilt)).normalize();
    });
  };
  /** Backwards, hand in hand, still looking at him. */
  const fall = () => {
    a0 = [ninja.pos.clone(), hime.pos.clone()];
    fell = 0;
    s.each.add(topple);
    for (const a of [ninja, hime]) a.play({ ...poses.fall, lo: a === ninja ? 0.9 : 0.5, ro: a === ninja ? 0.5 : 0.9 }, 0.2);
    hime.feel({ ...looks.shut, brow: 0.3, smile: 0.2 }, 10);
  };
  /** And back up again, for those who want to see it once more. */
  const back = function* (time: number): Script {
    s.each.delete(topple);
    const from = fell;
    yield* s.tween(time, (k) => {
      fell = from * (1 - k);
      topple(0);
    }, "line");
  };
  yield* s.beat("cliff.jump", function* () {
    oni.put([0.0, 3.6], 0);
    oni.start([[0.0, 5.35]], { gait: "run", speed: 4.2, from: 4.2, acc: 12 });
    blade.both = 1;
    const high: Part = { ...fists, y: 0.02, az: 0.2, bz: -0.2, bp: 0.6, pitch: -0.12, bend: -0.24, nod: 0.12, lo: 0.05, lu: 0.95, lf: -0.1, ro: 0.05, ru: 0.95, rf: -0.15 };
    const felled: Part = { ...fists, y: -0.2, z: 0.06, ax: 0.14, bx: 0.14, az: 0.3, bz: -0.3, bp: 0.6, pitch: 0.26, bend: 0.42, nod: -0.5, lo: 0.05, lu: -0.45, lf: 0.85, ro: 0.05, ru: -0.45, rf: 0.88 };
    s.run(
      stroke(s, oni, blade, [
        [0.3, high, [-0.1, 0.7, -0.75]],
        [0.62, { ...high, bend: -0.3 }, [-0.08, 0.6, -0.85]],
        [0.76, felled, [0.0, -0.34, 1], "in"],
        [2.4, felled, [0.0, -0.36, 1]],
      ]),
    );
    s.eye.cut(fixed([-3.9, 0.62, 12.0], [0.05, 0.72, 8.3], 46, { creep: [0, -0.06, 0.04] }));
    yield 0.5;
    s.slow(0.3, 1.0);
    fall();
    yield 0.26;
    // The stump goes with them.
    const drift: { at: T.Vector3; long: number; wide: number }[] = [];
    for (let i = 0; i < 12; i++) drift.push({ at: V(R(-0.8, 0.8), -0.03, 8.5 + 0.13 * i), long: R(0.7, 1.9), wide: R(0.18, 0.26) });
    const timber = new Wreck(s, drift, 0xc08a62);
    for (let i = 0; i < timber.size; i++) timber.push(i, V(R(-1.4, 1.4), R(0.5, 3.4), R(0, 2.4)), V(R(-7, 7), R(-4, 4), R(-7, 7)));
    s.each.add((dt) => timber.update(dt, -99));
    stump.visible = false;
    s.sound.play("crash", 1, V(0, 0, 8.6), { rate: 0.9 });
    s.sound.play("clash", 1, V(0, 0, 8.6), { rate: 0.7 });
    s.sound.play("snap", 1, V(0, 0, 8.6), { rate: 0.7 });
    s.eye.kick(0.8);
    s.fx.strike(V(0, 0.06, 8.5), V(0, 1, 1.0), 40, 1);
    s.fx.dust(V(0, 0.05, 8.4), 14, { spread: 1.6, up: 0.6, alpha: 0.4, c: 0xaab2c0 });
    s.fx.splinters(V(0, 0, 8.7), 30, 1.4, 0xb98055);
    yield 0.34;
  }, { blade, stump, crumb, hands: joined, fall, back });

  // --- a long way down
  s.hud.boss(null);
  fell = 0.75;
  oni.put([-0.75, 7.4], 0);
  oni.play({ ...loom, bend: 0.5, nod: 0.35, pitch: 0.12, lo: 0.4, lu: 0.0, lf: 0.6 }, 0.01);
  oni.look([0, -14, 13]);
  blade.both = 0;
  blade.lie.set(-0.5, -0.4, 0.4).normalize();
  s.sound.play("gust", 0.8, undefined, { rate: 1.2 });
  s.eye.cut(fixed([0.25, 3.3, 7.0], [0.0, -10, 12.8], 58, { creep: [0, 0, 0.1] }));
  yield 0.75;
  s.each.delete(topple);

  // --- PLAY: the last tool in the bag
  s.hud.film(false);
  s.hud.goal("口寄せの印を結べ");
  s.hud.tool("scroll");
  s.sound.cue("hope", { now: true });
  s.sound.level(1, 0.1);
  s.subject = ninja;
  oni.shown = false;
  for (const a of [ninja, hime]) (s.unlink(a), a.look());
  const drop = { v: 5.4 };
  const glide: Part = { pitch: 0.5, bend: -0.05, nod: -0.42, ay: 0.12, az: -0.16, ap: 0.9, by: 0.2, bz: -0.3, bp: 1.2 };
  ninja.put([0, -2.6, 14], Math.PI);
  hime.mount = { host: ninja, bone: "chest", at: new T.Matrix4().makeTranslation(-0.5, -0.42, -0.22), k: 1 };
  hime.play((() => ({ length: 99, at: (t: number) => ({ ...clip([[0, { bend: 0.1, nod: -0.05, tilt: -0.12, lo: 0, lu: 0.25, lf: 0.8, ro: -0.2, ru: 0.25, rf: 0.7, li: 0.6, ri: 0.6, ay: 0.1, az: -0.25, ap: 1, by: 0.18, bz: -0.35, bp: 1.2 }]]).at(0), ay: 0.12 + 0.05 * Math.sin(t * 17), by: 0.16 - 0.05 * Math.sin(t * 17) }) }))(), 0.01);
  hime.feel({ ...looks.shut, mouth: 0.9, wide: 1.2, brow: 0.5 }, 60);
  s.wind.set(0, 15, 0);
  s.each.add((dt) => {
    if (hime.mount?.host === ninja) ninja.pos.y -= drop.v * dt;
  });
  // What rushes past.
  const rushing = s.run(
    (function* (): Script {
      for (;;) {
        const c = s.eye.cam.position;
        for (let i = 0; i < 3; i++) s.fx.sparks.emit(V(c.x + R(-3, 3), c.y - R(1.5, 3.5), c.z + R(-1, 5)), V(0, R(5, 9), 0), { life: R(0.4, 0.8), w: R(0.003, 0.007), len: 0.09, power: R(0.25, 0.7), c: 0xbfd4ff, fall: 0, drag: 0 });
        if (Math.random() < 0.3) s.fx.smoke.emit(V(c.x + R(-3, 3), c.y - 3, c.z + R(1.5, 5)), V(0, R(4, 7), 0), { life: 1.1, size: R(0.4, 0.9), grow: 0.6, alpha: 0.16, drag: 0, c: 0xc6d6f4 });
        yield 0.03;
      }
    })(),
  );
  const with_ = (at: [number, number, number], to: [number, number, number], fov: number, o: { roll?: number; creep?: [number, number, number] } = {}) => (q: Parameters<Parameters<typeof s.eye.cut>[0]>[0], t: number) => {
    const c = o.creep ?? [0, 0, 0];
    q.at.copy(ninja.pos).add(V(at[0] + c[0] * t, at[1] + c[1] * t, at[2] + c[2] * t));
    q.to.copy(ninja.pos).add(V(...to));
    q.fov = fov;
    q.roll = o.roll ?? 0;
  };
  const scroll = s.props.make("scroll");
  scroll.scale.setScalar(1.5);
  hold(ninja, "R", scroll, { at: V(0, 0, 0.02), size: 1.5 });
  ninja.play({ ...glide, lo: 0.75, lu: 0.4, lf: -0.2, li: 0, lr: 0, ro: 0.42, ru: -0.72, rf: -0.4, ri: 0.8, rr: 0.9 }, 0.01);
  ninja.feel("strain", 60);
  s.eye.cut(with_([-2.7, 0.7, 2.5], [0, 0.75, -0.2], 46, { roll: 0.14 }));
  yield 0.22;
  ninja.play({ ...glide, lo: 0.75, lu: 0.4, lf: -0.2, li: 0, lr: 0, ro: 0.05, ru: 0.45, rf: 0.6, ri: 1, rr: 1 }, 0.07);
  s.sound.play("silk", 0.8);
  yield 0.42;
  // Between his teeth, and both hands free.
  ninja.p.bones.head.add(scroll);
  scroll.position.set(0, 0.105, 0.4);
  scroll.rotation.set(0, 0, 0);
  ninja.pos.y = -3.4;
  ninja.feel("keen", 60);
  const signs: Part[] = [
    { lo: -0.12, lu: 0.0, lf: 0.74, li: 0, lr: 1, lh: 0.8, ro: -0.1, ru: -0.12, rf: 0.72, ri: 0, rr: 1, rh: 0.8 },
    { lo: -0.1, lu: 0.05, lf: 0.7, li: 1, lr: 1, lh: 1, ro: -0.12, ru: 0.16, rf: 0.74, ri: 0, rr: 1, rh: 1 },
    { lo: -0.14, lu: -0.02, lf: 0.76, li: 0, lr: 0.2, lh: 0, lt: -0.8, ro: -0.14, ru: -0.02, rf: 0.76, ri: 0, rr: 0.2, rh: 0, rt: -0.8 },
  ];
  s.hud.film(true);
  s.eye.cut(with_([0.42, 0.62, -2.6], [-0.2, 0.86, 0], 40, { creep: [0, 0, 0.16] }));
  s.hud.ask("印", "口寄せの印", 0.9, true);
  ninja.play({ ...glide, ...signs[0] }, 0.03);
  for (let i = 0; i < 3; i++) {
    if (i) ninja.play({ ...glide, ...signs[i] }, 0.025);
    s.sound.play("clap", 0.7, undefined, { rate: 1.2 + 0.18 * i });
    s.fx.flash(ninja.p.where("handR", V()).add(V(0, 0, -0.35)), 0xffc060, 1.1 + 0.5 * i, 8);
    s.eye.kick(0.16);
    yield 0.3;
  }
  s.hud.press();
  yield 0.12;
  scroll.visible = false;
  yield* s.cutin({ who: ninja, line: "summon", shout: "蝦蟇の術！", mood: { ...looks.roar, mouth: 0.4 }, a: 0x0a2416, b: 0x3fae5a, hold: 1.0 });

  // --- written on the water
  s.hud.film(true);
  ninja.pos.y = -6.2;
  const paper = new Ribbon(s, 110, 0.34),
    seal = sigil(s, 9, 0xffb040);
  paper.glow = 1.4;
  seal.position.set(0, -17.93, 14);
  s.add(paper.mesh, seal);
  let open = 0;
  const unroll = () => {
    const p = ninja.pos;
    paper.set((k, at, side) => {
      const a = k * 11 - s.time * 6,
        r = 0.55 + 1.5 * k * open;
      at.set(p.x + Math.cos(a) * r, p.y + 0.9 - 7.5 * k * open, p.z + Math.sin(a) * r);
      side.set(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35);
    });
  };
  s.each.add(unroll);
  s.run(s.tween(0.4, (k) => (open = k), "out"));
  s.sound.play("silk", 1);
  s.sound.play("whoosh", 0.8, undefined, { rate: 0.8 });
  ninja.play({ ...glide, pitch: 0.95, nod: -0.7, lo: 0.7, lu: 0.5, lf: -0.3, ro: 0.05, ru: -0.5, rf: 0.8, ri: 0, rr: 0, rh: 0, rb: -0.8 }, 0.06);
  ninja.feel({ ...looks.roar, mouth: 0.5 }, 60);
  const burn = seal.material as T.MeshBasicMaterial;
  s.each.add((dt) => (seal.rotation.y += dt * 1.6));
  s.eye.cut(with_([0.5, 3.1, -1.7], [0, -7, 0.7], 54, { roll: 0.2 }));
  s.run(s.tween(0.5, (k) => (seal.scale.setScalar(0.3 + 0.7 * k), burn.color.set(0xffb040).multiplyScalar(2.6 * k)), "out"));
  s.sound.play("poof", 0.8, V(0, -17, 14), { rate: 0.6 });
  s.water?.ring(0, 14, 0.7);
  yield 0.75;

  // --- and answered
  s.stop(rushing);
  for (const m of [paper.mesh]) m.visible = false;
  s.each.delete(unroll);
  s.wind.set(0, 0, 0);
  const geyser = new Geyser(s, V(0, -18, 14), 2.5);
  geyser.uniforms.uH.value = 0.01;
  ninja.pos.y = -9.6;
  drop.v = 4.5;
  toad.shown = true;
  const grand = 1.35;
  toad.put([0, -29, 14.2], -0.55);
  toad.p.root.scale.setScalar(grand);
  toad.play({}, 0.001);
  Object.assign(beast.want, { fly: 0.8, pitch: -0.5, gape: 0.25, spread: 0.5, sink: 0 });
  Object.assign(beast.now, beast.want);
  beast.speed = 10;
  s.subject = toad;
  s.eye.cut(fixed([-9.2, -15.6, 21.5], [0, -12.8, 13.8], 50, { creep: [0, 0.12, 0] }));
  yield* s.beat("cliff.rise", undefined, { geyser, grand });
  const hang = { from: 0, t: 0 },
    hover = (dt: number) => {
      hang.t += dt;
      toad.pos.y = hang.from + 0.5 * Math.sin(hang.t * 0.9);
    },
    quail = (t: number): Part => ({ side: 0.02 * Math.sin(t * 60), turn: 0.02 * Math.sin(t * 53) }),
    broad = 1.1,
    dim = s.glow.uniforms.uMood.value,
    moonlight = dim.x;
  const kit = { geyser, seal, burn, blade, drop, hover, dim, moonlight, quail, with_, grand, broad };
  yield 0.22;
  s.sound.play("splash", 1, V(0, -14, 14), { rate: 0.55 });
  s.sound.play("burst", 1, V(0, -14, 14), { rate: 0.5 });
  s.sound.play("drum", 1, undefined, { rate: 0.55 });
  s.water?.ring(0, 14, 1.6);
  s.eye.kick(1);
  s.run(s.tween(0.7, (k) => (geyser.uniforms.uH.value = 12.5 * k), "out"));
  s.run(s.tween(0.3, (k) => burn.color.set(0xffb040).multiplyScalar(2.6 * (1 - k)), "line"));
  spray(s, V(0, -17.8, 14), 90, 15, 5);
  yield* s.beat("cliff.up", function* () {
    let rise_ = 23;
    const surge = (dt: number) => {
      toad.pos.y += rise_ * dt;
      rise_ -= 16 * dt;
    };
    s.each.add(surge);
    s.slow(0.45, 2.2);
    yield () => toad.pos.y + 3.4 * grand >= ninja.pos.y;
    saddle(toad, ninja, 0, 0.12);
    saddle(toad, hime, 0, -0.6);
    ninja.play(astride, 0.05);
    hime.play(clasp, 0.05);
    s.sound.play("thud", 0.8, ninja.pos, { rate: 1.3 });
    beast.jolt(2.5);
    yield 0.42;
    s.each.delete(surge);
  }, kit);

  yield* s.beat("cliff.sight", function* () {
    // --- from where he stands
    drop.v = 0;
    for (const m of [seal]) m.visible = false;
    s.fx.smoke.clear();
    oni.shown = true;
    oni.put([-1.7, 6.95], 0);
    oni.play({ ...loom, bend: 0.46, nod: 0.3, pitch: 0.1, lo: 0.4, lu: 0.0, lf: 0.6 }, 0.01);
    oni.look([0, -14, 13]);
    blade.lie.set(-0.45, -0.6, 0.3).normalize();
    s.sound.level(0.5, 0.3);
    s.subject = oni;
    geyser.root.position.set(0.9, -18, 13.4);
    geyser.uniforms.uH.value = 15;
    toad.put([0.95, -12, 12.7], Math.PI);
    toad.p.root.scale.setScalar(grand);
    Object.assign(beast.want, { fly: 0.8, pitch: -0.42, gape: 0, spread: 0.25 });
    Object.assign(beast.now, beast.want);
    saddle(toad, ninja, 0, 0.12);
    saddle(toad, hime, 0, -0.6);
    let up_ = 0;
    s.eye.cut((q, t) => {
      q.at.set(-2.75, 0.46 + 0.03 * t, 2.9);
      q.to.set(-0.35, lerp(1.7, 4.5, smoothstep(up_, 0.1, 0.85)), 9.6);
      q.fov = 54;
    });
    s.sound.play("drum", 0.7, undefined, { rate: 0.5 });
    const shake = s.run(
      (function* (): Script {
        for (;;) {
          s.eye.kick(0.3);
          s.fx.chips.emit(V(R(-4, 4), 0.02, R(5, 8.3)), V(R(-0.3, 0.3), R(0.8, 2), R(-0.3, 0.3)), [R(0.02, 0.05), R(0.02, 0.04), R(0.02, 0.04)], { life: 0.7, c: 0x8a909a, floor: 0 });
          yield 0.07;
        }
      })(),
    );
    yield 0.55;
    oni.look();
    oni.play({ ...loom, bend: -0.05, nod: -0.35, pitch: -0.05 }, 0.16);
    yield 0.3;
    s.sound.play("splash", 1, V(0, 0, 12), { rate: 0.5 });
    s.sound.play("draught", 1, V(0, 0, 10), { rate: 0.7 });
    spray(s, V(0.95, -1.5, 12), 70, 9, 3.4);
    s.eye.kick(0.8);
    yield* s.tween(0.75, (k) => ((toad.pos.y = lerp(-12, 3.1, k)), (up_ = k)), "out");
    s.stop(shake);
    s.sound.play("croak", 1, V(0, 3, 9), { rate: 0.6 });
    // It hangs there, as large things do.
    hang.from = toad.pos.y;
    s.each.add(hover);
    Object.assign(beast.want, { pitch: -0.2, gape: 0.3 });
    yield 0.4;
    s.snap("大蝦蟇");
    yield 0.6;
  }, kit);

  yield* s.beat("cliff.toad", function* () {
    // --- and from up there
    s.subject = ninja;
    const breeze = V(0, 3, 4);
    s.wind.copy(breeze);
    ninja.layer("ease", { lo: 0.62, lu: 0.55, lf: 0.35, li: 0, lr: 0.2, lh: 0, turn: -0.1 }, 60);
    ninja.look();
    hime.look();
    saddle(toad, ninja, 0.36, 0.2);
    saddle(toad, hime, -0.5, 0.0);
    Object.assign(beast.want, { pitch: 0.06, head: 0.3, gape: 0 });
    ninja.feel({ ...looks.grin, open: 0.95 }, 60);
    hime.feel({ ...looks.shut, brow: 0.5, mouth: 0.25, wide: 1.2 }, 60);
    s.eye.cut(with_([-0.7, 0.1, -3.1], [0.3, 0.78, 0], 38, { creep: [0.04, 0, 0.1] }));
    yield 0.7;
    hime.feel({ ...looks.alert, open: 0.5 }, 9);
    yield 0.4;
    hime.feel({ ...looks.shock, open: 1.25, iris: 0.6 }, 18);
    hime.look([ninja.pos.x, ninja.pos.y - 1.5, ninja.pos.z - 2]);
    yield* s.speak("toad", 0.25, hime);
  }, kit);

  yield* s.beat("cliff.what", function* () {
    // --- and his face
    s.hud.boss(null);
    hime.look();
    ninja.layer("ease", null, 99);
    s.wind.set(0, 0, 0);
    s.each.delete(hover);
    s.subject = oni;
    oni.put([-0.1, 5.4], 0);
    oni.play({ ...fists, y: -0.03, z: -0.06, pitch: -0.1, bend: -0.2, nod: -0.32, az: 0.14, bz: -0.12, lo: 0.75, lu: 0.1, lf: 0.5, li: 0, lr: 0, lh: 0, lb: 0.4, ro: 0.5, ru: -0.5, rf: 0.2 }, 0.01);
    oni.layer("quail", quail, 60);
    oni.feel("fear", 60);
    s.eye.cut(face(oni, [0.45, -0.75, 2.9], 36, { yaw: 0, creep: [0, 0, -0.12], aim: [0, 0.05, 0] }));
    s.run(s.tween(0.9, (k) => (dim.x = lerp(moonlight, moonlight * 0.35, k)), "line"));
    const said = s.say("what", oni);
    yield 1.35;
    oni.start([[0.0, 2.3]], { gait: reversed(gaits.stomp), speed: 2.1, face: 0 });
    yield Math.max(0.3, said - 1.35 - 1.1);
  }, kit);

  yield* s.beat("cliff.land", function* () {
    // --- down it comes
    dim.x = moonlight;
    s.sound.level(0, 0.05);
    s.subject = oni;
    oni.halt();
    oni.put([0.0, 1.7], 0);
    toad.put([0.1, 8, 5.9], Math.PI);
    toad.p.root.scale.setScalar(broad);
    saddle(toad, ninja, 0, 0.12);
    saddle(toad, hime, 0, -0.6);
    Object.assign(beast.want, { fly: 0.55, pitch: 0.12, gape: 0, spread: 1, sink: 0, head: 0 });
    Object.assign(beast.now, beast.want);
    geyser.root.visible = false;
    s.eye.cut(fixed([-7.6, 2.0, 1.2], [0.0, 1.5, 3.5], 52));
    s.sound.play("gust", 1, undefined, { rate: 0.7 });
    yield* s.tween(0.34, (k) => (toad.pos.y = lerp(8, 0, k)), "line");
    beast.speed = 30;
    Object.assign(beast.want, { fly: 0, pitch: 0.05, spread: 0, sink: 0.95 });
    beast.jolt(-6);
    s.sound.play("crash", 1, V(0, 0, 5), { rate: 0.55 });
    s.sound.play("heavy", 1, V(0, 0, 5), { rate: 0.5 });
    s.sound.play("drum", 1, undefined, { rate: 0.5 });
    s.hit(0.06, 1.2);
    for (let i = 0; i < 40; i++) {
      const a = R(0, 6.28);
      s.fx.smoke.emit(V(0.1 + Math.cos(a) * 1.9, 0.12, 5.2 + Math.sin(a) * 2), V(Math.cos(a) * R(2, 5), R(0.2, 1.2), Math.sin(a) * R(2, 5)), { life: R(0.8, 1.9), size: R(0.35, 0.7), grow: 1.4, alpha: 0.4, drag: 2.6, c: 0xb4bccb });
      s.fx.chips.emit(V(0.1 + Math.cos(a) * 1.8, 0.05, 5.2 + Math.sin(a) * 1.8), V(Math.cos(a) * R(1, 4), R(2, 6), Math.sin(a) * R(1, 4)), [R(0.04, 0.12), R(0.04, 0.08), R(0.04, 0.1)], { life: 1.6, c: 0x8a909a, floor: 0 });
    }
    // Everything that is not a toad leaves the ground.
    for (let i = 0; i < wreck.size; i++) if (Math.random() < 0.7) wreck.push(i, V(R(-1, 1), R(1.5, 4), R(-1.5, 0.4)), V(R(-5, 5), R(-3, 3), R(-5, 5)));
    oni.layer("quail", null, 99);
    s.run(oni.leap([0.0, 1.0], 0.55, 0.42));
    oni.play({ ...sit, li: 0, ri: 0, lr: 0, rr: 0, lo: 0.8, ro: 0.8, lu: -0.3, ru: -0.3, pitch: -0.24, nod: -0.1, ay: 0.3, by: 0.24 }, 0.14);
    blade.held = false;
    const lost = { p: blade.mesh.position.clone(), v: V(-2.6, 4.4, 0.2) };
    const loose_ = (dt: number) => {
      lost.v.y -= 9.8 * dt;
      lost.p.addScaledVector(lost.v, dt);
      blade.mesh.position.copy(lost.p);
      blade.mesh.rotateX(9 * dt);
      if (lost.p.y < 0.05 && lost.v.y < 0) {
        s.each.delete(loose_);
        blade.mesh.position.y = 0.05;
        blade.mesh.rotation.set(Math.PI / 2 - 0.02, 0.4, 0.9);
        s.sound.play("clash", 0.7, lost.p, { rate: 1.2 });
        s.sound.play("tile", 0.7, lost.p, { rate: 1.4 });
      }
    };
    s.each.add(loose_);
    yield 0.34;
    beast.speed = 9;
    beast.want.sink = 0;
    yield 0.1;
    const floored: Part = { ...sit, y: -0.4, li: 0, ri: 0, lr: 0, rr: 0, lo: 0.7, ro: 0.7, lu: -0.62, ru: -0.62, lf: -0.5, rf: -0.5, pitch: -0.3, bend: 0.1, nod: -0.16 };
    oni.play(floored, 0.05);
    s.sound.play("heavy", 0.7, oni.pos, { rate: 1.1 });
    s.fx.dust(oni.pos, 8, { spread: 0.7, alpha: 0.4 });
    s.eye.kick(0.4);
    yield 0.75;
  }, kit);

  yield* s.beat("cliff.think", function* () {
    // --- a silence, in which a toad thinks
    s.fx.smoke.clear();
    s.sound.bed("night", 1);
    oni.look();
    oni.layer("quail", quail, 20);
    beast.look = { x: 0, y: -0.35 };
    Object.assign(beast.want, { head: 0.12, sink: 0.12 });
    beast.speed = 6;
    s.eye.cut(fixed([-0.55, 0.9, -2.5], [0.12, 2.0, 2.4], 52, { creep: [0.03, 0, 0.05] }));
    ninja.look([0, 1, 1.0]);
    hime.look([0, 1, 1.0]);
    ninja.feel("calm", 60);
    hime.feel({ ...looks.alert }, 60);
    yield 0.8;
    beast.wink(0);
    s.sound.play("slurp", 0.25, V(0, 2, 3), { rate: 2.2 });
    yield 0.42;
    beast.wink(1);
    s.sound.play("slurp", 0.25, V(0, 2, 3), { rate: 2.5 });
    yield 0.55;
    beast.want.puff = 0.7;
    s.sound.play("croak", 0.8, V(0, 1.6, 3.6), { rate: 0.85 });
    yield 0.55;
    beast.want.puff = 0;
    yield 0.35;
  }, kit);

  yield* s.beat("cliff.strike", function* () {
    // --- and then acts
    const tongue = new Tongue(
      s,
      (o) => toad.p.where("jaw", o, 0, 0.12, 1.75),
      (o) => oni.head(o).add(V(0, -0.05, 0.3)),
    );
    yield* s.beat("cliff.tongue", undefined, { tongue });
    s.hud.boss("鬼面の武者");
    s.eye.cut(fixed([-5.6, 1.45, 1.35], [0.0, 1.35, 2.0], 36));
    yield 0.55;
    Object.assign(beast.want, { gape: 0.7, head: 0.05 });
    beast.speed = 40;
    yield 0.09;
    s.sound.play("whoosh", 1, undefined, { rate: 1.9 });
    yield* s.tween(0.06, (k) => (tongue.k = k), "line");
    s.sound.play("slurp", 1, oni.pos, { rate: 1 });
    s.sound.play("splash", 0.5, oni.pos, { rate: 2 });
    s.say("ouch", oni);
    s.hit(0.18, 0.9);
    s.hud.beaten();
    oni.layer("quail", null, 99);
    oni.layer("splat", { nod: -0.5, bend: -0.2, lo: 0.9, ro: 0.9, lu: 0.4, ru: 0.4, squash: -0.12 }, 80);
    for (let i = 0; i < 16; i++) s.fx.chips.emit(oni.head(V()).add(V(0, 0, 0.3)), V(R(-2, 2), R(0.5, 3), R(-0.6, 1.5)), [0.035, 0.035, 0.035], { life: 0.9, c: 0xbfe6d8, floor: 0 });
    yield 0.22;
    // Straight at the lens, and past it.
    const flung = { at: oni.pos.clone(), q: new T.Quaternion() };
    oni.loose = flung;
    s.eye.cut(fixed([-0.1, 0.95, -3.4], [0.05, 1.5, 2.4], 50));
    s.sound.play("fall", 0.8, V(0, 1, -2), { rate: 1.4 });
    s.run(s.tween(0.14, (k) => (tongue.k = 1 - k), "in"));
    yield* s.tween(0.3, (k) => {
      flung.at.set(-0.05 * k, 0.55 * k + 0.25 * Math.sin(k * Math.PI), lerp(1.0, -2.9, k));
      flung.q.setFromAxisAngle(V(1, 0, 0), -1.2 * k);
    }, "line");
    s.lens.fade = 0;
    s.sound.play("crash", 1, V(0, 1, -6), { rate: 0.8 });
    s.sound.play("tile", 0.9, V(0, 1, -6), { rate: 0.7 });
    s.sound.play("heavy", 1, V(0, 1, -6), { rate: 0.8 });
    s.hud.boss(null);
    oni.loose = undefined;
    Object.assign(beast.want, { gape: 0, grin: 1, head: 0, sink: 0.1 });
    yield 0.55;
    s.sound.play("tile", 0.5, V(0.6, 0.4, -4), { rate: 1.3 });
    yield 0.45;
  }, kit);

  yield* s.beat("cliff.leave", function* () {
    // --- with that, they take their leave
    for (const l of ["splat", "quail"]) oni.layer(l, null, 99);
    s.fx.smoke.clear();
    const post = V(-1.55, 0.42, -3.3),
      moon = V(0.34, 0.4, 0.86).normalize();
    oni.put([0.3, -0.85], 0.55);
    oni.play({ y: -0.46, z: -0.2, pitch: -1.5, bend: 0.1, nod: -0.1, ay: 0.62, az: 0.2, ap: -0.2, ax: 0.14, by: 0.52, bz: 0.26, bp: -0.3, bx: 0.1, lo: 1.1, lu: -0.1, lf: 0.1, li: 0.3, ro: 1.1, ru: -0.1, rf: 0.1, ri: 0.3 }, 0.01);
    oni.layer("twitch", (t) => ({ ay: 0.62 + 0.03 * Math.sin(t * 34) * Math.max(0, Math.sin(t * 5)), bp: -0.3 + 0.2 * Math.sin(t * 27) * Math.max(0, Math.sin(t * 4 + 1)) }), 60);
    toad.put([1.5, 5.1], 0.12);
    saddle(toad, ninja, 0.42, 0.0);
    saddle(toad, hime, -0.42, -0.14);
    beast.look = { x: 0, y: 0 };
    Object.assign(beast.want, { fly: 0, pitch: 0, sink: 0.1, grin: 0, head: 0, spread: 0.3 });
    Object.assign(beast.now, beast.want);
    beast.speed = 8;
    s.subject = ninja;
    for (const a of [ninja, hime]) {
      a.look([-1.2, 1, -3]);
      a.layer("back", { twist: 0.5, turn: 0.4 }, 60);
    }
    ninja.feel({ ...looks.keen, smile: 0.5 }, 60);
    hime.feel({ ...looks.grin }, 60);
    let zoom = 0;
    s.eye.cut((q) => {
      // Out through the gate as the picture closes in, so that nothing frames the moon.
      q.at.copy(post).add(V(0.5 * zoom, 0.3 * zoom, 2.6 * zoom));
      q.to.copy(q.at).addScaledVector(moon, 20).add(V(-0.6, lerp(-3.4, 0, zoom), 0.2).multiplyScalar(1 - zoom));
      q.fov = lerp(48, 14.5, zoom);
    });
    s.sound.cue("hope", { now: true });
    s.sound.level(0.9, 0.4);
    yield* s.beat("cliff.bye");
    yield* s.fade(1, 0.22);
    yield 0.25;
    ninja.layer("salute", { lo: 0.35, lu: 0.6, lf: 0.45, li: 0, lr: 1, lh: 1 }, 14);
    yield s.say("gomen", ninja) - 0.35;
    for (const a of [ninja, hime]) (a.layer("back", null, 9), a.look());
    ninja.layer("salute", null, 9);
    beast.speed = 12;
    beast.want.sink = 1;
    s.sound.play("croak", 0.8, toad.pos, { rate: 0.7 });
    yield 0.42;
    // Up. Seen from here it all but fits inside the moon.
    Object.assign(beast.want, { sink: 0, fly: 1, pitch: -0.5 });
    beast.speed = 16;
    s.sound.play("burst", 0.9, toad.pos, { rate: 0.6 });
    s.sound.play("gust", 1, undefined, { rate: 0.8 });
    s.eye.kick(0.7);
    for (let i = 0; i < 26; i++) s.fx.smoke.emit(V(R(-1.4, 3.6), R(0.1, 0.5), R(2, 5)), V(R(-1, 1), R(0.2, 1), R(-6, -2)), { life: R(0.8, 1.8), size: R(0.3, 0.6), grow: 1.3, alpha: 0.32, drag: 2, c: 0xb4bccb });
    const east = V(moon.z, 0, -moon.x).normalize(),
      north = V().crossVectors(moon, east).normalize(),
      start = toad.pos.clone().sub(post),
      d0 = start.length(),
      a0_ = Math.asin(start.dot(east) / d0),
      e0 = Math.asin(start.dot(north) / d0);
    let gone = 0;
    const away = (dt: number) => {
      gone += dt;
      const k = 1 - (1 - clamp(gone / 1.05, 0, 1)) ** 2,
        u = clamp((gone - 0.75) / 2.7, 0, 1),
        far = lerp(d0, 74, k * k),
        az = lerp(a0_, -0.085, k) + 0.185 * u,
        el = lerp(e0, -0.07, k) + 0.16 * u - 0.17 * u * u;
      toad.pos.copy(moon).addScaledVector(east, az).addScaledVector(north, el).normalize().multiplyScalar(far).add(s.eye.shot.at);
      toad.yaw = lerp(0.12, 1.75, smoothstep(gone, 0.1, 1.0));
      beast.want.pitch = lerp(-0.55, 0.42, smoothstep(gone, 0.8, 3.2));
      beast.want.spread = smoothstep(gone, 1.6, 3.0);
    };
    s.each.add(away);
    s.wind.set(-7, 1, 2);
    yield 0.55;
    // One behind the other, so that both can be made out.
    saddle(toad, ninja, 0, 0.16);
    saddle(toad, hime, 0, -0.62);
    s.shine(0.25);
    s.run(s.tween(0.5, (k) => (s.near = 1 - 0.92 * k)));
    yield* s.tween(0.85, (k) => (zoom = k));
    yield 1.75;
  }, kit);
}
