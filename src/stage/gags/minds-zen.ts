// 敵 × ZEN 108. It was asked to give the ogre a mind. The ogre has begun to use it.
import * as T from "three";
import type { Actor } from "../actor";
import { face, fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { lerp, revolve, V } from "../acts/kit";
import { poses } from "../moves";
import type { Script } from "../clock";
import { loom } from "../acts/hall";
import { shower, watchWheel, wear } from "./kit";
import { disarm, raise, regard, stiffen } from "./peace";

const me = { job: "minds", maker: "ZEN" } as const;
const palms: Part = { lo: -0.2, lu: 0.0, lf: 0.74, li: 0, lr: 0.2, lh: 0, lt: -0.8, ro: -0.2, ru: 0.0, rf: 0.74, ri: 0, rr: 0.2, rh: 0, rt: -0.8 };
/** One hand full of his own hair, and the other full of sword, behind his own neck. */
const shear: Part = { y: -0.05, bend: 0.16, nod: 0.16, ax: 0.1, bx: 0.1, az: 0.06, bz: -0.04, lo: 0.42, lu: 0.66, lf: -0.2, li: 1, lr: 1, lh: 0.8, ro: 0.78, ru: 0.42, rf: -0.12, ri: 1, rr: 1, rh: 0.8 };
/** What is left of a head of hair that took him thirty years. */
const shorn = (a: Actor, k = 0.05) => {
  for (const b of ["maneC", "maneL", "maneR"]) a.p.bones[b]?.scale.setScalar(k);
};
const ball = new T.SphereGeometry(1, 20, 14),
  lash = new T.TorusGeometry(0.72, 0.13, 6, 18, Math.PI);
/** His eyes are two lights. To be shut, they want something to be shut with. */
function doze(s: Stage, a: Actor) {
  for (const m of a.p.meshes) {
    if (m.name !== "glow") continue;
    m.visible = false;
    const { position } = m.geometry.attributes,
      eyes = [new T.Box3(), new T.Box3()],
      v = V();
    for (let i = 0; i < position.count; i++) eyes[v.fromBufferAttribute(position, i).x > 0 ? 0 : 1].expandByPoint(v);
    for (const eye of eyes) {
      const d = eye.getSize(V()),
        lid = new T.Group(),
        skin = new T.Mesh(ball, s.matter({ color: 0x9c1712, roughness: 0.38 })),
        line = new T.Mesh(lash, s.matter({ color: 0x1a0605, roughness: 0.8 }));
      line.rotation.z = Math.PI;
      line.position.set(0, 0.28, 0.86);
      lid.add(skin, line);
      lid.scale.set(d.x * 0.6, d.y * 0.62, d.z * 0.62);
      eye.getCenter(lid.position).sub(a.p.rest.head);
      a.p.bones.head.add(lid);
    }
  }
}
const locks = (s: Stage, at: T.Vector3, n = 130) => shower(s, at, n, { size: [0.05, 0.36], colours: [0xf4efe6, 0xe6ded2, 0xffffff], dim: [0.42, 0.8], spread: [0.55, 0.6, 0.3], fall: [0.35, 0.85], curl: 0.09 });
const bell = (s: Stage, at: T.Vector3, gain = 0.8) => s.sound.play("bell", gain, at, { vary: 0, wet: 0.5 });

/** A watchman with nothing further to watch. */
const zazen: Part = { y: -0.3, z: 0, ax: 0.1, az: 0.2, ay: 0.03, aw: 1.0, bx: 0.1, bz: 0.18, by: 0.03, bw: 1.0, bend: 0.03, nod: 0.12, lo: 0.24, lu: -0.62, lf: 0.55, lb: 0, li: 0.4, lr: 0.4, lh: 0.2, ro: 0.24, ru: -0.62, rf: 0.55, rb: 0, ri: 0.4, rr: 0.4, rh: 0.2 };
/** His lantern, on the floor beside him, burning by itself. */
function beside(s: Stage, at: T.Vector3, lit = false) {
  const lamp = s.props.make("lantern");
  lamp.position.set(at.x, 0.52, at.z);
  s.add(lamp);
  if (lit) s.fx.torch = { at: V(at.x, 0.5, at.z), c: new T.Color(0xff9a40), k: 0.9 };
}

export const mindsZen: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_z_dream"],
    beats: {
      // He has woken up. Or has he.
      *"cell.wake"(s, play) {
        yield* play();
        const { guard } = s.cast;
        guard.feel({ ...looks.calm, open: 0.9, wink: 0.85, brow: 0.35, mouth: 0.05 }, 7);
        s.run(s.after(3.7, () => guard.feel({ ...looks.calm, open: 0.95, wink: 0.85, brow: 0.55, gy: 0.75, mouth: 0.05 }, 12)));
        yield* s.speak("z_dream", 0.35, guard);
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["bell", "say_z_wall"],
    beats: {
      // It was only the wall answering back. But it has set him thinking.
      *"hide.sneeze"(s, _play, { veil, under, lamp, staff, still }) {
        const { guard, ninja, princess: hime } = s.cast;
        under(false);
        s.subject = guard;
        s.hud.film(true);
        s.hud.sense(null);
        s.sound.level(0, 0.6);
        guard.look();
        guard.put([-0.12, 24.4], Math.PI);
        guard.start([[-0.1, 23.7]], { gait: "amble", speed: 0.7 });
        s.eye.cut(fixed([0.42, 0.98, 21.9], [-0.06, 0.92, 23.75], 36, { creep: [0, 0, 0.03], blur: 0.16 }));
        yield () => !guard.moving;
        guard.play({ ...poses.stand, bend: -0.04, nod: -0.08 }, 0.2);
        guard.feel({ ...looks.calm, open: 0.7, brow: 0.4, gy: 0.6, mouth: 0.03 }, 6);
        yield 0.6;
        yield* s.speak("z_wall", 0.35, guard);

        // There is only one way to find out, and it is to sit down in front of one.
        for (const l of ["lamp", "pole", "peer", "puzzle"]) guard.layer(l, null, 99);
        lamp.free();
        staff.free();
        const seat = V(0.42, 0, 27.55);
        beside(s, V(0.98, 0, 27.2), true);
        guard.put(seat.toArray(), -Math.PI / 2);
        guard.play(zazen, 0.001);
        guard.feel({ ...looks.sleep, open: 0, mouth: 0, brow: 0.1 }, 60);
        guard.p.blinks = false;
        for (const a of [ninja, hime]) {
          a.shown = true;
          a.play({ ...still, bend: 0.03 }, 0.01);
        }
        s.eye.cut(fixed([1.36, 1.22, 25.9], [-0.9, 0.62, 27.3], 54, { creep: [-0.02, 0, 0.05] }));
        bell(s, seat, 0.9);
        yield 1.5;
        // The wall has somewhere to be.
        const { z } = ninja.pos;
        const along = () => (veil.mesh.position.z = ninja.pos.z - z);
        s.each.add(along);
        const shuffle = function* (to: number, speed: number): Script {
          const d = hime.pos.z - ninja.pos.z;
          for (const a of [ninja, hime]) {
            a.start([[a.pos.x, to + (a === hime ? d : 0)]], { gait: "tiptoe", speed, face: Math.PI / 2 });
            a.layer("flat", (t) => ({ z: -0.12, pitch: 0, bend: 0, nod: 0, side: 0.05 * Math.sin(t * 9), lo: 0.02, lu: -0.7, lf: 0.25, ro: 0.02, ru: -0.7, rf: 0.25 }), 99);
          }
          yield () => !ninja.moving;
        };
        yield* shuffle(26.55, 1.0);
        s.sound.play("wood", 0.25, ninja.pos);
        yield 0.35;
        yield* shuffle(27.25, 0.95);
        // One eye.
        guard.feel({ ...looks.calm, open: 0.85, wink: 0.95, brow: 0.3, mouth: 0.02 }, 14);
        for (const a of [ninja, hime]) a.play({ ...still, bend: 0.03 }, 0.05);
        s.eye.cut(fixed([-0.42, 0.98, 25.35], [0.06, 0.7, 27.5], 45, { creep: [0, 0, 0.04], blur: 0.04 }));
        yield 1.0;
        s.snap("壁が、通る", me);
        yield 0.45;
        // Just so.
        guard.feel({ ...looks.sleep, open: 0, mouth: 0, smile: 0.5, brow: 0.3 }, 5);
        guard.layer("so", (t) => ({ nod: 0.3 * Math.sin(Math.min(1, t / 1.2) * Math.PI) }), 9);
        yield 1.0;
        s.eye.cut(fixed([1.36, 1.22, 26.1], [-0.9, 0.62, 27.6], 54, { creep: [-0.02, 0, 0.03] }));
        bell(s, seat, 0.7);
        yield* shuffle(29.6, 1.7);
        for (const a of [ninja, hime]) a.layer("flat", null, 99);
        s.each.delete(along);
        yield 0.5;
        guard.layer("so", null, 99);
        guard.p.blinks = true;
      },
      // Another one. He had been hoping for that.
      *"deadend.after"(s, _play, { turn, flames }) {
        const { guard } = s.cast,
          mat = V(0.12, 0, 8.2);
        s.hud.film(true);
        s.subject = guard;
        beside(s, V(0.62, 0, 7.75), true);
        guard.shown = true;
        guard.put(mat.toArray(), 0);
        guard.play(zazen, 0.001);
        guard.feel({ ...looks.sleep, open: 0, mouth: 0 }, 60);
        s.eye.cut(fixed([-0.85, 1.12, 5.1], [0.14, 0.62, 8.6], 44, { creep: [0, 0, 0.05] }));
        yield 0.9;
        bell(s, mat);
        yield 1.9;
        s.sound.play("lever", 0.4, V(0.785, 1, 9), { rate: 0.7 });
        for (const f of flames) f.lean.set(-Math.sign(f.at.x) * 0.3, 0.95);
        yield 0.4;
        yield* revolve(s, turn, -Math.PI, 2.3, [{ who: guard, x: mat.x, z: mat.z - turn.position.z, face: 0 }]);
        guard.shown = false;
        turn.rotation.y = 0;
        for (const f of flames) f.lean.set(0, 0);
        s.sound.play("thud", 0.4, V(0, 1, 9), { rate: 0.8 });
        yield 0.9;
        bell(s, V(0, 1, 11), 0.35);
        yield 0.9;
      },
      // All is one, and it goes round.
      *"shaft.guard"(s, play) {
        const { guard } = s.cast;
        guard.layer("zen", zazen, 99);
        s.run(s.after(0.03, () => guard.feel({ ...looks.sleep, open: 0, mouth: 0, smile: 0.4 }, 60)));
        s.run(s.after(0.35, () => bell(s, guard.pos)));
        s.run(s.after(1.0, () => s.snap("輪廻", me)));
        yield* watchWheel(s, play);
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["bell", "say_z_why", "say_z_free", "say_z_happened"],
    stock: (s) => [locks(s, V(), 1)],
    beats: {
      // He looks for his sword where he left it, and finds two hands. He has had them all along.
      *"hall.empty"(s) {
        const { ninja, princess: hime, oni } = s.cast;
        s.eye.cut(fixed([0.35, 0.72, 17.9], [-0.02, 1.62, 15.7], 40, { creep: [0, 0, -0.05], blur: 0.05 }));
        ninja.shown = hime.shown = false;
        oni.look([0, 0.8, 17]);
        oni.play({ ...loom, bend: 0.3, nod: 0.35, lo: 0.28, lu: -0.1, lf: 0.72, ro: 0.28, ru: -0.1, rf: 0.72, li: 0.1, lr: 0.1, ri: 0.1, rr: 0.1, lh: 0, rh: 0, lt: -0.9, rt: -0.9 }, 0.12);
        yield 0.75;
        s.sound.level(0, 0.9);
        s.hud.boss(null);
        yield 0.75;
        bell(s, oni.pos);
        yield 0.5;
        s.eye.cut(face(oni, [0.2, -0.5, 2.5], 33, { yaw: 0, creep: [0, 0.012, -0.08], aim: [0, -0.06, 0], blur: 0.1 }));
        yield 0.7;
        const sec = s.say("z_why", oni);
        yield 1.95;
        oni.layer("find", { nod: -0.1, tilt: 0.16, turn: 0.1 }, 3);
        yield sec - 1.95 + 0.55;
        // It was not one of the questions they had prepared for.
        ninja.shown = hime.shown = true;
        s.subject = ninja;
        ninja.put([0.36, 19.0], Math.PI);
        hime.put([-0.36, 19.1], Math.PI);
        ninja.play("ready", 0.01);
        hime.play("clutch", 0.01);
        ninja.look(oni);
        hime.look(oni);
        ninja.feel({ ...looks.alert, open: 1.15, mouth: 0.05 }, 60);
        hime.feel({ ...looks.alert, open: 1.15, mouth: 0.05 }, 60);
        s.eye.cut(fixed([0.12, 1.0, 16.75], [0, 0.88, 19.1], 38, { creep: [0, 0, 0.05], blur: 0.08 }));
        yield 0.85;
        hime.look(ninja);
        yield 0.3;
        ninja.look(hime);
        s.snap("何のために、斬るのだ", me);
        yield 0.95;
        s.sound.level(1, 0.1);
      },
      // The blow is on its way. It goes round once more, and lands on the only thing that is his.
      *"hall.rope"(s, play, { blade, split }) {
        const { ninja, princess: hime, oni } = s.cast,
          far = V();
        ninja.shown = hime.shown = false;
        s.subject = oni;
        s.sound.level(0, 0.05);
        oni.halt();
        oni.put([-0.5, 23.9], 0);
        oni.look();
        oni.play(shear, 0.001);
        const across = () => {
          oni.p.where("head", far, 1.5, -0.12 + draw.up, -0.2);
          blade.mark.copy(far);
          blade.bite = 1;
        };
        const draw = { up: 0 };
        s.each.add(across);
        s.eye.cut(face(oni, [0.25, -0.3, 2.75], 38, { yaw: 0, creep: [0, 0, -0.07], aim: [0, -0.12, 0], blur: 0.06 }));
        yield* s.pause(0.95);
        bell(s, oni.pos);
        yield* s.pause(0.8);
        doze(s, oni);
        yield* s.pause(0.55);
        s.sound.play("draw", 0.9, oni.pos, { rate: 1.5 });
        s.sound.play("sweep", 0.8, oni.pos, { rate: 1.3 });
        s.eye.kick(0.2);
        s.run(s.tween(0.09, (k) => ((draw.up = 0.5 * k), shorn(oni, lerp(1, 0.05, k))), "line"));
        oni.play({ ...shear, ro: 0.95, ru: 0.6, rf: 0.1, twist: -0.2, lo: 0.8, lu: 0.35, lf: 0.2, li: 0.2, lr: 0.2, lh: 0 }, 0.05);
        locks(s, oni.head(V()).add(V(0, 0.05, 0.1)));
        yield* s.pause(0.75);
        // It weighed more than one would think.
        oni.play({ ...loom, y: -0.02, bend: -0.06, nod: -0.16, lo: 0.4, lu: -0.8, lf: 0.1, li: 0, lr: 0, lh: 0, ro: 0.5, ru: -0.5, rf: 0.3 }, 0.35);
        s.snap("鬼、髪をおろす", me);
        yield* s.pause(1.5);
        // And that other thing he has no more use for either.
        s.each.delete(across);
        blade.held = false;
        blade.bite = 0;
        const { mesh } = blade,
          a = V(-1.5, 1.9, 24.3),
          b = V(-4.4, 3.5, 29.6);
        s.eye.cut(fixed([-4.1, 2.3, 24.7], [-2.62, 2.92, 26.8], 44, { creep: [0, 0.03, 0.02] }));
        s.sound.play("whoosh", 0.7, split, { rate: 1.2 });
        s.run(
          s.tween(0.42, (k) => {
            mesh.position.lerpVectors(a, b, k);
            mesh.rotation.set(0.5, 0.4, 1.1 + k * 11);
            if (k === 1) mesh.visible = false;
          }, "line"),
        );
        yield 0.19;
        blade.lie.set(-0.9, 0.5, -0.1).normalize();
        yield* play();
        ninja.shown = hime.shown = true;
        s.sound.level(1, 0.1);
      },
      *"cliff.set"(s) {
        const { oni } = s.cast;
        if (!oni) return;
        shorn(oni);
        doze(s, oni);
        s.hud.words["鬼面の武者"] = "元・鬼面の武者";
      },
      // No steel comes through the gate. Only this.
      *"cliff.door"(s, _play, { blade, hunt }) {
        const { ninja, princess: hime } = s.cast,
          inside = V(0, 1.2, -1);
        disarm(blade);
        hunt.on = false;
        yield 0.35;
        bell(s, inside, 0.7);
        stiffen(s, 0.05);
        yield 1.7;
        bell(s, inside.setZ(-0.2), 1);
        ninja.layer("slide", { turn: -0.32, tilt: 0.08 }, 5);
        yield 0.9;
        s.say("hii", hime);
        yield 0.62;
      },
      *"cliff.gate"(s) {
        const { ninja, princess: hime, oni } = s.cast;
        s.sound.cue(undefined, { out: 0.8 });
        yield 0.5;
        oni.shown = true;
        oni.put([0.05, -1.9], 0);
        oni.look();
        oni.play({ y: -0.02, bend: 0.1, nod: 0.14 }, 0.001);
        oni.layer("palms", palms, 60);
        wear(oni, "head", s.props.make("kasa"), [0, 0.5, -0.02], { size: 1.35 });
        for (const a of [ninja, hime]) a.layer("flinch", { y: -0.1, bend: 0.24, nod: 0.1, lu: 0.3, ru: 0.3, lf: 0.5, rf: 0.5 }, 30);
        s.run(raise(s, 0, 2.75, 2.1));
        yield 1.7;
        bell(s, oni.pos, 1);
        oni.start([[0.05, 5]], { gait: "walk", speed: 0.85 });
        yield 0.7;
        // This is not how they had pictured it.
        for (const a of [ninja, hime]) (a.layer("flinch", null, 4), a.feel({ ...looks.alert, open: 1.2, mouth: 0.12 }, 9));
        yield 1.1;
      },
      *"cliff.end"(s) {
        const { ninja, princess: hime, oni } = s.cast;
        s.subject = oni;
        oni.put([0.05, 1.2], 0);
        oni.start([[0.05, 4.1]], { gait: "walk", speed: 0.95, from: 0.95 });
        s.eye.cut(fixed([-2.5, 0.24, 5.3], [-0.1, 1.42, 2.4], 44, { creep: [0, 0, 0.12] }));
        yield 1.9;
        s.eye.cut(face(oni, [0.35, -0.42, 2.9], 33, { yaw: 0, lag: 9, creep: [0, 0, -0.06], aim: [0, -0.04, 0] }));
        yield 0.35;
        const sec = s.say("z_free", oni);
        yield 1.2;
        s.snap("元・鬼面の武者", me);
        yield sec - 1.2 + 0.4;
        const lit = regard(s);
        ninja.play("ready", 0.01);
        hime.play("clutch", 0.01);
        ninja.feel({ ...looks.alert, open: 1.1, mouth: 0.05, tilt: -0.3 }, 60);
        hime.feel({ ...looks.alert, open: 1.1, brow: 0.3, tilt: -0.7 }, 60);
        ninja.look(oni);
        hime.look(oni);
        yield 0.5;
        yield* s.speak("z_happened", 0.5, hime);
        lit();
      },
      // He has only come to see them off. They go all the same: it is in the script.
      *"cliff.jump"(s, _play, { fall }) {
        const { oni } = s.cast,
          bow = { k: 0 };
        oni.put([0, 4.9], 0);
        oni.play({ y: -0.02, bend: 0.1, nod: 0.1 }, 0.01);
        oni.layer("bow", () => ({ bend: 0.1 + 0.62 * bow.k, nod: 0.1 + 0.3 * bow.k, pitch: 0.2 * bow.k }), 60);
        s.eye.cut(fixed([-4.6, 0.8, 11.9], [0, 0.86, 7.4], 46, { creep: [0, -0.03, 0.04] }));
        yield 0.75;
        bell(s, oni.pos, 1);
        s.run(s.tween(0.9, (k) => (bow.k = k)));
        yield 0.9;
        s.slow(0.35, 1.3);
        fall();
        yield 0.62;
      },
      *"cliff.rise"(s, play) {
        s.cast.oni.layer("palms", null, 99);
        s.cast.oni.layer("bow", null, 99);
        yield* play();
      },
    },
  },
];
