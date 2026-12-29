// 敵 × NONO 2. The enemy's working conditions have been looked into, and brought into line.
import * as T from "three";
import type { Actor } from "../actor";
import { face, fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import { clip, gaits, poses } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { hold, lerp, smoothstep, stroke, V } from "../acts/kit";
import { coil, fists, loom, raised } from "../acts/hall";
import { astride, clasp } from "../acts/mount";
import { samples, slab, wear } from "./kit";
import { disarm, raise, regard, stiffen } from "./peace";

const me = { job: "minds", maker: "NONO" } as const;
/** A lunch box on its way home, and an arm with nothing left to do today. */
const homeward: Part = { ...fists, lo: 0.42, lu: -0.8, lf: 0.08, ro: 0.42, ru: -0.8, rf: 0.02, ri: 0.4, rr: 0.4, rh: 0 };
const parcel = (s: Stage, a: Actor) => hold(a, "L", s.props.make("bundle"), { at: V(0, -0.5, 0), size: 1.3 });
/** Sticking plaster, crosswise. It has been a long day after all. */
const plaster = (s: Stage) => {
  const g = new T.Group(),
    m = s.matter({ color: 0xf0d9b8, roughness: 0.85 });
  const a = slab(m, [0.2, 0.052, 0.012], [0, 0, 0]),
    b = slab(m, [0.2, 0.052, 0.012], [0, 0, 0.004]);
  a.rotation.z = 0.75;
  b.rotation.z = -0.75;
  g.add(a, b);
  return g;
};
/** What one does on meeting a colleague outside. */
const nod = (a: Actor, k = 1) => a.layer("nodding", (t) => ({ nod: 0.36 * k * Math.sin(Math.PI * Math.min(1, t / 0.7)), bend: 0.12 * k * Math.sin(Math.PI * Math.min(1, t / 0.7)) }), 40);

export const mindsNono: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_n_break"],
    beats: {
      // He has seen them. He has also seen the time.
      *"cell.wake"(s, play) {
        yield* play();
        const { guard } = s.cast;
        guard.feel({ ...looks.calm, open: 0.55, wink: 0.9, squint: 0.3, brow: -0.1, mouth: 0.05 }, 9);
        yield* s.speak("n_break", 0.35, guard);
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["say_n_may", "say_n_no", "say_n_side", "say_n_neither"],
    beats: {
      // It is in the handbook. One asks first.
      *"hall.first"(s, play) {
        const { ninja, princess: hime, oni } = s.cast;
        s.hud.film(true);
        s.sound.level(0.3, 0.3);
        oni.put([0, 14.2], Math.PI);
        oni.halt();
        oni.play({ ...raised, y: 0, ay: 0, by: 0, az: 0.14, bz: -0.1, ap: 0, bp: 0 }, 0.01);
        ninja.shown = hime.shown = false;
        s.subject = oni;
        s.eye.cut(fixed([0.35, 0.62, 10.6], [0.02, 1.62, 14.2], 47, { creep: [0, 0, 0.06] }));
        yield 0.55;
        const may = s.say("n_may", oni);
        yield 2.75;
        oni.layer("ask", { bend: 0.3, nod: 0.3, tilt: 0.14 }, 6);
        yield may - 2.75 + 0.1;
        // No.
        ninja.shown = hime.shown = true;
        s.subject = hime;
        ninja.put([0.34, 11.1], 0);
        hime.put([-0.36, 11.2], 0);
        ninja.play("ready", 0.01);
        hime.play({ ...poses.stand, lo: 0.4, lu: -0.5, lf: 0.3, ro: 0.4, ru: -0.5, rf: 0.3, bend: 0.12 }, 0.01);
        hime.feel({ ...looks.roar, mouth: 0.8 }, 60);
        ninja.look(hime);
        const two = fixed([-0.1, 0.92, 13.3], [-0.04, 0.92, 11.1], 38, { creep: [0, 0, -0.04], blur: 0.08 });
        s.eye.cut(two);
        yield* s.speak("n_no", 0.35, hime);
        // He takes note of that.
        ninja.shown = hime.shown = false;
        s.subject = oni;
        s.eye.cut(fixed([-0.5, 0.7, 10.7], [0.02, 1.5, 14.2], 46, { creep: [0, 0, 0.05] }));
        oni.layer("ask", { nod: 0.2 }, 9);
        yield 0.45;
        const side = s.say("n_side", oni);
        yield 0.7;
        oni.play({ ...coil, y: -0.03 }, 0.16);
        s.sound.play("armor", 0.5, oni.pos, { rate: 0.9 });
        yield 0.75;
        s.snap("よろしいですか", me);
        oni.layer("ask", { nod: 0.12, tilt: -0.24, turn: 0.2 }, 6);
        yield side - 1.45 + 0.1;
        ninja.shown = hime.shown = true;
        s.subject = hime;
        hime.feel({ ...looks.roar, mouth: 1, blush: 0.5 }, 60);
        hime.layer("stamp", (t) => ({ ay: 0.16 * Math.max(0, Math.sin(Math.min(1, t * 3) * Math.PI)), bend: 0.2 }), 40);
        s.eye.cut(two);
        s.run(s.after(0.33, () => s.sound.play("thud", 0.5, hime.pos, { rate: 1.5 })));
        yield* s.speak("n_neither", 0.4, hime);
        // He thinks this over. There is a third box, marked "other".
        ninja.shown = hime.shown = false;
        s.subject = oni;
        s.eye.cut(fixed([0.2, 0.85, 11.3], [0.0, 1.62, 14.2], 34, { creep: [0, 0, 0.05] }));
        oni.play({ ...loom, bend: 0.12, nod: 0.3 }, 0.2);
        yield 1.3;
        oni.look(hime);
        oni.layer("ask", { nod: -0.1 }, 20);
        yield 0.35;
        oni.layer("ask", null, 99);
        ninja.shown = hime.shown = true;
        hime.layer("stamp", null, 99);
        ninja.look(oni);
        hime.look(oni);
        hime.feel("fear", 60);
        ninja.put([0.05, 11.1], 0);
        hime.put([0.82, 10.75], 0);
        hime.play("clutch", 0.01);
        s.subject = ninja;
        s.sound.level(1, 0.1);
        s.hud.film(false);
        yield* play();
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["chime", "say_n_bye", "say_n_tired", "say_n_home", "say_n_yes"],
    stock: (s) => [...samples(s), plaster(s)],
    beats: {
      // The blow that would have finished it, at one second to six.
      *"hall.last"(s, _play, { blade, door, works, prone }) {
        const { ninja, princess: hime, oni } = s.cast,
          { uDawn } = s.glow.uniforms;
        s.subject = ninja;
        door.lift = 0.98;
        door.rising = false;
        ninja.put([0.32, 25.35], Math.PI);
        hime.put([-0.55, 25.9], 0);
        ninja.play({ ...poses.ready, y: -0.1 }, 0.001);
        hime.play("ready", 0.001);
        hime.look();
        ninja.look(oni);
        ninja.feel("strain", 60);
        oni.put([0.75, 22.3], 0);
        oni.start([[-0.4, 24.3]], { gait: "run", speed: 5.4, from: 5.4, acc: 20 });
        s.eye.cut(fixed([1.75, 0.5, 21.9], [-0.95, 1.42, 26.4], 56, { creep: [0, 0, 0.08] }));
        const cocked: Part = { ...fists, y: -0.16, pitch: 0.1, bend: 0.24, twist: 0.85, nod: -0.05, ax: 0.12, bx: 0.12, az: 0.2, bz: -0.24, bp: 0.5, lo: 0.6, lu: 0.15, lf: 0.5, ro: -0.35, ru: 0.2, rf: 0.7 };
        s.run(stroke(s, oni, blade, [[0.2, cocked, [0.8, 0.3, -0.6]], [0.34, cocked, [0.86, 0.12, -0.5]], [1.2, cocked, [0.86, 0.12, -0.5]]]));
        yield 0.36;
        // Everything stops, he first of all.
        s.stop(works);
        oni.halt();
        s.sound.level(0, 0.04);
        s.sound.play("chime", 0.95, undefined, { vary: 0 });
        s.hud.boss(null);
        for (const a of [ninja, hime]) {
          a.play({ ...poses.frozen, y: -0.06 }, 0.03);
          a.p.blinks = false;
          a.feel({ ...looks.shock, open: 1.25, iris: 0.6, mouth: 0.1 }, 40);
          a.look(oni);
        }
        yield 1.35;
        ninja.shown = hime.shown = false;
        s.eye.cut(face(oni, [0.32, -0.55, 2.8], 36, { yaw: 0, creep: [0, 0, -0.05], aim: [0, -0.08, 0] }));
        oni.look([0, 4.6, 27]);
        oni.layer("hark", { tilt: 0.2, nod: -0.18, turn: 0.1 }, 6);
        yield 1.35;
        // So it is.
        const relief: Part = { ...loom, lo: 0.46, lu: -0.72, lf: 0.12, ro: 0.46, ru: -0.72, rf: 0.16, li: 0.3, lr: 0.3, bend: 0.12, y: -0.02 };
        blade.both = 0;
        s.run(stroke(s, oni, blade, [[0.7, relief, [-0.3, -0.62, 0.7]], [1.2, relief, [-0.3, -0.62, 0.7]]], 0.25));
        oni.look();
        oni.layer("hark", { nod: 0.16, tilt: 0 }, 4);
        s.sound.play("armor", 0.6, oni.pos, { rate: 0.8 });
        yield 1.25;
        // Tools go back where they are kept.
        const { mesh } = blade;
        blade.held = false;
        mesh.position.set(-1.95, 0.78, 26.35);
        mesh.rotation.set(0.1, 0.5, 0.05);
        ninja.shown = hime.shown = true;
        ninja.put([0.1, 25.35], Math.PI);
        hime.put([-0.72, 25.55], Math.PI);
        for (const a of [ninja, hime]) (a.play("ready", 0.01), a.look(oni), (a.p.blinks = true), a.feel({ ...looks.alert, open: 1.15, mouth: 0.08 }, 60));
        oni.put([-0.1, 23.3], 0);
        oni.play({ ...homeward }, 0.01);
        oni.layer("hark", null, 99);
        parcel(s, oni);
        s.subject = oni;
        s.eye.cut(fixed([1.95, 1.2, 26.35], [-0.35, 1.14, 23.2], 47, { creep: [-0.03, 0, 0] }));
        yield 0.75;
        const bye = s.say("n_bye", oni);
        yield 1.45;
        oni.layer("bow", { bend: 0.5, nod: 0.3, pitch: 0.12 }, 6);
        s.sound.play("armor", 0.4, oni.pos, { rate: 1 });
        yield 0.5;
        s.snap("お先に、失礼します", me);
        yield bye - 1.95 + 0.15;
        oni.layer("bow", null, 5);
        yield 0.4;
        // It would be rude not to.
        s.subject = ninja;
        ninja.put([0.38, 25.5], Math.PI);
        hime.put([-0.42, 25.6], Math.PI);
        s.eye.cut(fixed([0.2, 0.98, 23.35], [0, 0.86, 25.7], 42, { creep: [0, 0, 0.03], blur: 0.05 }));
        oni.shown = false;
        ninja.play("stand", 0.15);
        hime.play("demure", 0.15);
        const tired = s.say("n_tired", ninja);
        yield 1.1;
        for (const a of [ninja, hime]) a.layer("bow", { bend: 0.42, nod: 0.3, pitch: 0.08 }, 7);
        yield tired - 1.1 + 0.25;
        for (const a of [ninja, hime]) a.layer("bow", null, 6);

        // The last one out puts the lights off.
        oni.shown = true;
        oni.put([0, 21.4], Math.PI);
        oni.start([[0, 1.5]], { gait: "walk", speed: 2.6, from: 2.2, stop: false });
        s.subject = oni;
        s.eye.box = undefined;
        s.eye.cut(fixed([0.05, 1.3, 26.75], [0, 1.02, 19], 46, { creep: [0, 0, -0.04] }));
        ninja.put([0.92, 24.0], Math.PI);
        hime.put([-0.92, 24.05], Math.PI);
        const { list } = s.flames;
        for (let z = 24; z >= 4; z -= 4) {
          yield () => oni.pos.z < z - 2.2;
          for (const f of list) if (f.at.z > z - 2) f.on = 0;
          s.sound.play("poof", 0.25, V(0, 1.6, z), { rate: 1.9 });
          s.run(s.tween(0.3, (k) => (uDawn.value.x = lerp(Math.min(uDawn.value.x, z + 2), z - 2.4, k))));
        }
        yield 0.4;
        s.sound.play("heavy", 0.5, V(0, 1, 0), { rate: 1.1, wet: 1 });
        oni.shown = false;
        s.subject = ninja;
        yield 0.5;
        // Which leaves the two of them.
        ninja.look(hime);
        hime.look(ninja);
        ninja.turn(Math.PI + 1.1, 8);
        hime.turn(Math.PI - 1.1, 8);
        yield 1.0;
        // At this hour everything here shuts by itself.
        s.sound.play("gears", 1, V(0, 3, 27), { rate: 1.3 });
        s.eye.cut(fixed([0.0, 0.52, 21.9], [0, 0.98, 27], 40));
        s.eye.kick(0.25);
        ninja.put([0.42, 24.9], 0);
        hime.put([-0.42, 24.95], 0);
        for (const a of [ninja, hime]) (a.look(), a.feel("shock", 60), a.play("startle", 0.02));
        s.run(s.tween(1.0, (k) => (door.lift = lerp(0.98, 0.4, k)), "in"));
        yield 0.3;
        for (const [a, x] of [[ninja, 0.5], [hime, -0.5]] as const) s.run(a.leap([x, 27.7], 0.3, 0.62, clip([[0, "leap"], [0.4, { ...prone, y: -0.12 }], [0.62, prone]])));
        yield 0.56;
        s.lens.fade = 0;
        s.sound.play("crash", 0.9, V(0, 0, 27), { rate: 0.8 });
        s.sound.play("heavy", 1, V(0, 0, 27), { rate: 0.7 });
        s.sound.level(1, 0.1);
      },
      // The staff entrance is round here as well.
      *"cliff.door"(s, _play, { blade, hunt }) {
        const { ninja, princess: hime } = s.cast,
          at = V(0.3, 1.1, 0.1);
        disarm(blade);
        hunt.on = false;
        yield 0.3;
        for (let i = 0; i < 4; i++) {
          s.sound.play("armor", 0.35 + 0.15 * i, V(0, 1, -1), { rate: 0.9 });
          yield 0.4;
        }
        s.sound.play("keys", 0.9, at, { rate: 0.9 });
        stiffen(s, 0.05);
        yield 1.15;
        s.sound.play("lock", 1, at, { rate: 0.75 });
        ninja.layer("slide", { turn: -0.32, tilt: 0.08 }, 5);
        yield 0.8;
        s.say("hii", hime);
        yield 0.62;
      },
      *"cliff.gate"(s) {
        const { ninja, princess: hime, oni } = s.cast,
          gate = s.node.gate;
        s.sound.cue(undefined, { out: 0.8 });
        yield 0.45;
        for (const a of [ninja, hime]) a.layer("flinch", { y: -0.1, bend: 0.24, nod: 0.1, lu: 0.3, ru: 0.3, lf: 0.5, rf: 0.5 }, 30);
        oni.shown = true;
        oni.put([0.05, -1.4], 0);
        oni.play(homeward, 0.001);
        oni.layer("home", homeward, 60);
        parcel(s, oni);
        yield* raise(s, 0, 2.6, 0.9);
        oni.start([[0.05, 1.25]], { gait: "walk", speed: 1.6 });
        yield () => oni.pos.z > 0.75;
        // Shut the door behind you. Lock it. Try the handle.
        s.run(raise(s, 2.6, 0, 0.7));
        yield () => !oni.moving;
        oni.turn(Math.PI, 7);
        yield 0.55;
        s.sound.play("keys", 0.8, oni.pos);
        oni.layer("key", { ro: 0.1, ru: -0.35, rf: 0.8, bend: 0.22 }, 9);
        yield 0.45;
        s.sound.play("lock", 1, V(0, 1, 0.1), { rate: 0.8 });
        yield 0.4;
        oni.layer("key", null, 9);
        gate.position.y = 0;
        for (const a of [ninja, hime]) (a.layer("flinch", null, 4), a.feel({ ...looks.alert, open: 1.2, mouth: 0.12 }, 9));
        oni.turn(0, 6);
        yield 0.75;
      },
      *"cliff.end"(s) {
        const { ninja, princess: hime, oni } = s.cast;
        // Ah.
        s.subject = oni;
        oni.put([0.05, 1.25], 0);
        oni.look(ninja);
        s.eye.cut(face(oni, [0.3, -0.4, 2.9], 34, { yaw: 0, lag: 9, aim: [0, -0.1, 0] }));
        yield 1.15;
        nod(oni);
        yield 0.95;
        const lit = regard(s);
        ninja.play("stand", 0.01);
        hime.play("demure", 0.01);
        for (const a of [ninja, hime]) (a.look(oni), a.feel({ ...looks.alert, open: 1.05, mouth: 0.05, brow: 0.3 }, 60));
        yield 0.45;
        nod(ninja, 0.8);
        yield 0.2;
        nod(hime, 0.8);
        yield 1.05;
        for (const a of [ninja, hime]) a.layer("nodding", null, 20);
        lit();
        // He appears to be going the same way.
        s.subject = oni;
        oni.layer("nodding", null, 20);
        oni.put([0.05, 2.4], 0);
        oni.look();
        oni.start([[0.05, 5.1]], { gait: "walk", speed: 1.2, from: 1.2 });
        s.eye.cut(fixed([-2.5, 0.24, 5.9], [-0.1, 1.3, 2.9], 44, { creep: [0, 0, 0.1] }));
        yield 1.7;
      },
      // Three people at the end of a road, waiting for something to come along.
      *"cliff.jump"(s, _play, { fall }) {
        const { ninja, princess: hime, oni } = s.cast;
        oni.put([1.42, 8.0], 0);
        oni.play(homeward, 0.01);
        s.unlink(ninja);
        ninja.put([0.2, 8.1], 0);
        hime.put([-0.62, 8.1], 0);
        for (const a of [ninja, hime]) (a.look(), a.play(a === ninja ? "stand" : "demure", 0.01));
        s.sound.level(0, 0.1);
        s.eye.cut(fixed([0.32, 1.12, 3.4], [0.32, 1.5, 9.5], 44, { creep: [0, 0, 0.04] }));
        yield 1.6;
        hime.look(ninja);
        yield 0.5;
        oni.layer("glance", { turn: 0.5 }, 5);
        s.snap("帰り道が、同じ", me);
        yield 0.75;
        oni.layer("glance", null, 5);
        yield 0.6;
        // Somebody has to go first.
        hime.look();
        ninja.look(oni);
        nod(ninja, 0.9);
        yield 0.75;
        ninja.look();
        s.link(ninja, "R", hime, "L").k = 0.5;
        ninja.start([[0.42, 9.2]], { gait: "tiptoe", speed: 1.3 });
        hime.start([[-0.42, 9.2]], { gait: "tiptoe", speed: 1.3 });
        yield () => !ninja.moving && !hime.moving;
        s.slow(0.4, 1.1);
        fall();
        yield 0.5;
        nod(oni);
        yield 0.4;
      },
      *"cliff.rise"(s, play) {
        for (const l of ["home", "nodding"]) s.cast.oni.layer(l, null, 99);
        s.node.gate.position.y = 2.75; // he is about to come back through it
        yield* play();
      },
      *"valley.set"(s) {
        yield* s.call("oni");
      },
      // It turns out that he lives there.
      *"away.talk"(s, _play, { hop, rest, reseat }): Script {
        const { ninja, princess: hime, oni, toad } = s.cast,
          beast = toad.p.beast!,
          home = [ninja, hime, oni],
          dir = V(),
          left = V();
        rest();
        hop.place(0.12);
        beast.speed = 9;
        Object.assign(beast.want, { sink: 0.1, fly: 0, pitch: 0, roll: 0, spread: 0, head: 0 });
        const far = { u: 0.3 },
          at = V();
        /** Along the road and across it; the road bends, and so do they. */
        const place = (a: Actor, u: number, off: number) => {
          a.yaw = hop.way(u, at);
          left.set(Math.cos(a.yaw), 0, -Math.sin(a.yaw));
          a.pos.copy(at).addScaledVector(left, off);
          a.up.set(0, 1, 0);
        };
        const lanes: [Actor, number, number][] = [[ninja, 0.28, 0], [hime, 1.15, 0.004], [oni, -1.12, -0.003]];
        for (const a of home) {
          a.mount = undefined;
          a.loose = undefined;
          a.shown = true;
          a.look();
          a.halt();
        }
        ninja.play("stand", 0.01);
        hime.play("demure", 0.01);
        oni.play(homeward, 0.01);
        oni.layer("home", homeward, 60);
        const load = parcel(s, oni);
        wear(oni, "head", plaster(s), [0.13, 0.42, 0.42], { turn: [-0.1, 0.35, 0] });
        // They walk without a word, and none of them can think of one.
        const steps: Record<string, number> = { ninja: 0, princess: 0.5, oni: 0.02 },
          pace = 0.92;
        const stroll = (dt: number) => {
          far.u += (dt * pace) / 46;
          for (const [a, off, lead] of lanes) {
            place(a, far.u + lead, off);
            const was = steps[a.name],
              now = (steps[a.name] += (pace * dt) / (gaits.walk.length * a.p.unit));
            if (Math.floor(now * 2) > Math.floor(was * 2)) s.step(a, 0.7);
          }
          s.floor = ninja.pos.y;
        };
        for (const [a] of lanes) a.layer("walk", () => ({ ...gaits.walk.at(steps[a.name]), ...(a === oni ? homeward : {}) }), 60);
        s.each.add(stroll);
        stroll(0);
        const view = (back: number, side: number, up: number, ahead: number, look: number, fov: number, facing: 1 | -1 = 1) => (q: { at: T.Vector3; to: T.Vector3; fov: number; blur: number }) => {
          const yaw = hop.way(far.u, at);
          dir.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(facing);
          left.set(Math.cos(yaw), 0, -Math.sin(yaw));
          q.at.copy(at).addScaledVector(dir, -back).addScaledVector(left, side);
          q.at.y += up;
          q.to.copy(at).addScaledVector(dir, ahead).addScaledVector(left, side * 0.35);
          q.to.y += look;
          q.fov = fov;
        };
        toad.shown = false;
        s.sound.level(0.12, 1.2);
        s.subject = ninja;
        for (const a of [ninja, hime]) a.feel({ ...looks.calm, brow: 0.3 }, 60);
        s.eye.cut(view(5.6, -0.15, 1.35, 3, 1.9, 44));
        yield 2.6;
        ninja.layer("peek", { turn: -0.42, nod: -0.06 }, 6);
        yield 0.7;
        yield* s.speak("n_home", 0.7, ninja);
        s.snap("おうち、こちらなんですね", me);
        // From in front, there are four of them.
        ninja.layer("peek", null, 8);
        toad.shown = true;
        const waddle = () => {
          toad.yaw = hop.way(far.u - 0.14, toad.pos);
          beast.want.sink = 0.14 + 0.1 * Math.sin(s.time * 4.4);
          beast.want.roll = 0.05 * Math.sin(s.time * 2.2);
        };
        s.each.add(waddle);
        waddle();
        beast.look = { x: 0.35, y: -0.3 };
        s.eye.cut(view(4.2, 0.2, 1.05, 1.5, 1.35, 42, -1));
        yield 0.8;
        oni.layer("peek", { turn: 0.2, nod: 0.1 }, 6);
        yield* s.speak("n_yes", 1.0, oni);
        // She has held out for eleven minutes.
        hime.feel({ ...looks.strain, blush: 1, open: 0.7, mouth: 0, smile: 0.4 }, 9);
        hime.layer("shake", (t) => ({ side: 0.03 * Math.sin(t * 40) * smoothstep(t, 0, 0.5), bend: 0.12 }), 12);
        yield 0.75;
        hime.feel({ ...looks.joy, blush: 0.7, wet: 0.5 }, 30);
        hime.layer("shake", (t) => ({ bend: 0.2 + 0.05 * Math.sin(t * 17), nod: -0.1 }), 12);
        s.say("giggle", hime);
        ninja.look(hime);
        yield 0.9;
        ninja.feel({ ...looks.joy, blush: 0.4 }, 7);
        beast.want.grin = 1;
        beast.wink(0);
        yield 1.4;

        // He turned off a little further on, at number three.
        s.each.delete(stroll);
        s.each.delete(waddle);
        load.visible = false;
        oni.shown = false;
        for (const a of home) for (const l of ["walk", "peek", "shake", "home"]) a.layer(l, null, 99);
        s.floor = 0;
        beast.look = { x: 0, y: 0 };
        Object.assign(beast.want, { sink: 0, roll: 0, grin: 0 });
        ninja.play(astride, 0.01);
        hime.play(clasp, 0.01);
        reseat();
        s.sound.level(1, 0.6);
      },
    },
  },
];
