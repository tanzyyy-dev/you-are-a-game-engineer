// 敵 × WILD Free. One warrior, as ordered. Nobody had said a warrior what.
import type { Actor } from "../actor";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { revolve, V } from "../acts/kit";
import { poses } from "../moves";
import { prune, shower, watchWheel } from "./kit";

const me = { job: "minds", maker: "WILD" } as const;
const down = (s: Stage, at = V(), n = 26) => shower(s, at, n, { size: [0.05, 0.13], colours: [0xf7f2e8, 0xd8cdb8, 0x8d7a5e], dim: [0.45, 0.7], spread: [0.5, 0.6, 0.5], fall: [0.25, 0.55] });
/** Under all that iron they are still wet, and flat. */
const webbed = (s: Stage, a: Actor) => {
  const step = a.onStep;
  a.onStep = (left, force) => {
    step?.(left, force);
    s.sound.play("splat", 0.3 * force, a.pos, { rate: 1.8, vary: 0.12 });
  };
};
/** Some of him comes off whenever anything hits him. */
const ruffle = (s: Stage, n = 26) => {
  const { oni } = s.cast;
  down(s, oni.p.where("chest", V()).add(V(0, 0.1, 0)), n);
  s.sound.play(`flap${1 + Math.floor(Math.random() * 3)}`, 0.8, oni.pos, { rate: 0.8 });
};

/** One of them will do. The other is kept warm. */
const stork = (left: boolean): Part =>
  left ? { ax: 0.0, ay: 0, az: 0, ap: 0, bx: -0.02, by: 0.24, bz: 0.02, bp: 1.1, bk: 0.5 } : { bx: 0.0, by: 0, bz: 0, bp: 0, ax: -0.02, ay: 0.24, az: 0.02, ap: 1.1, ak: 0.5 };
let perch = { left: true, k: 0 };
const peep = (s: Stage, at: { pos: { x: number; y: number; z: number } }, gain = 0.7, rate = 0.7) => s.sound.play(`peep${1 + Math.floor(Math.random() * 3)}`, gain, at.pos, { rate, vary: 0.12 });
/** Two of them, for later. */
const wings = (t: number): Part => ({ lo: 0.55, lu: -0.42 + 0.14 * Math.sin(t * 19), lf: -0.45, lb: -0.6, li: 0, lr: 0, lh: 0, ro: 0.55, ru: -0.42 + 0.14 * Math.sin(t * 19), rf: -0.45, rb: -0.6, ri: 0, rr: 0, rh: 0 });
/** How one follows one's mother. */
function waddle(s: Stage, a: Actor) {
  a.layer("chick", (t) => ({ ...wings(t), roll: 0.13 * Math.sin(t * 13), bend: 0.2, nod: -0.2 }), 14);
  let last = s.time;
  const cheep = () => {
    if (!a.shown || !a.moving || s.time - last < 0.62) return;
    last = s.time;
    peep(s, a, 0.65);
    s.sound.play("puni", 0.3, a.pos, { rate: 1.5 });
  };
  s.each.add(cheep);
}

export const mindsWild: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["puni"],
    beats: {
      // There is a barrel for it. He has never felt the need.
      *"cell.sleep"(s, play) {
        yield* play();
        prune(s, [0.72, 0.03, 2.45], [1.62, 0.8, 3.4]);
        const { guard } = s.cast;
        perch = { left: true, k: 0 };
        guard.layer("stork", (t) => {
          const a = Math.sin(t * 1.15);
          return { ...stork(perch.left), y: -0.02 + perch.k, x: (perch.left ? 0.07 : -0.07) + 0.012 * a, roll: 0.045 * a, side: -0.05 * a, bend: 0.2 };
        }, 40);
      },
      // Something has woken him: that one had gone to sleep.
      *"cell.wake"(s, play) {
        const { guard } = s.cast;
        yield* play();
        s.eye.cut(fixed([-0.75, 0.62, 0.95], [1.1, 0.78, 2.9], 40, { creep: [0.02, 0, 0.03], blur: 0.12 }));
        yield 0.45;
        guard.feel({ ...looks.calm, open: 0.75, brow: 0.2 }, 9);
        yield* s.tween(0.24, (k) => {
          perch.k = 0.13 * Math.sin(Math.PI * k);
          if (k > 0.5) perch.left = false;
        }, "line");
        s.sound.play("puni", 0.6, guard.pos, { rate: 0.75 });
        s.fx.dust(guard.pos, 5, { spread: 0.5, alpha: 0.3 });
        guard.layer("wobble", (t) => ({ roll: 0.16 * Math.exp(-t * 3) * Math.sin(t * 13) }), 60);
        yield 0.55;
        s.snap("片足で、熟睡", me);
        yield 0.3;
        guard.layer("wobble", null, 9);
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["say_w_mama", "peep1", "peep2", "peep3", "puni"],
    beats: {
      // It is dark in there; then it is light, and there is a face. One only ever does this once.
      *"hide.alarm"(s, _play, { veil, under, lamp, staff }) {
        const { guard, ninja, princess: hime } = s.cast;
        under(false);
        s.subject = guard;
        s.sound.level(0, 0.1);
        guard.layer("pole", null, 40);
        guard.layer("lamp", null, 40);
        lamp.free();
        staff.free();
        guard.play({ ...poses.stand }, 0.05);
        guard.turn(-0.42, 9);
        ninja.look(guard);
        s.eye.cut(fixed([-0.42, 1.06, 26.0], [-0.1, 1.0, 24.35], 34, { creep: [0, 0, -0.03], blur: 0.16 }));
        yield 0.45;
        guard.layer("shake", (t) => ({ turn: 0.4 * Math.sin(t * 22), nod: 0.2 }), 20);
        peep(s, guard, 0.6);
        yield 0.35;
        s.sound.play("silk", 0.6, guard.pos, { rate: 1.3 });
        veil.mesh.visible = false;
        s.fx.dust(guard.head(V()), 5, { spread: 0.6, alpha: 0.25 });
        guard.layer("shake", null, 14);
        guard.look(ninja);
        guard.feel({ ...looks.calm, open: 0.2, squint: 0.4, brow: 0.4 }, 60);
        yield 0.25;
        guard.feel({ ...looks.alert, open: 1.25, iris: 1.4, brow: 0.7, wet: 1, blush: 1, mouth: 0.1, smile: 0.4 }, 7);
        yield 0.75;
        yield* s.speak("w_mama", 0.15, guard);
        s.snap("かあ、さま？", me);
        yield 0.3;
        s.subject = ninja;
        s.eye.cut(fixed([0.5, 1.0, 25.1], [-1.05, 0.92, 26.0], 40, { creep: [-0.03, 0, 0.02], blur: 0.1 }));
        ninja.feel({ ...looks.alert, open: 1.2, mouth: 0.05 }, 20);
        yield 0.45;
        hime.look(ninja);
        ninja.layer("no", (t) => ({ turn: 0.4 * Math.sin(t * 17) }), 20);
        yield 0.75;
        ninja.layer("no", null, 20);
        s.sound.cue("escape", { now: true });
        s.sound.level(0.9, 0.2);
        s.hud.film(false);
        s.hud.sense(1);
        s.hud.goal("逃げろ！");
        s.say("run", ninja);
        ninja.feel("strain", 30);
        hime.feel("fear", 20);
        ninja.look();
        hime.look();
        ninja.put([-0.72, 26.6], 0.4);
        hime.put([-0.7, 26.0], 0.4);
        const grip = s.link(ninja, "R", hime, "L");
        ninja.play("stand");
        hime.play("stand");
        s.eye.cut(fixed([0.75, 0.92, 29.0], [-0.25, 0.86, 25.6], 50, { creep: [-0.05, 0, 0.1] }));
        ninja.start([[-0.3, 27.4], [-0.12, 29.6]], { gait: "dash", speed: 2.9, stop: false });
        hime.follow(ninja, 0.78, 0, "patter", 5.4);
        guard.put([0.1, 24.7], 0.05);
        waddle(s, guard);
        guard.start([[0.38, 28.6]], { gait: "patter", speed: 2.4, stop: false });
        yield () => ninja.pos.z > 28.5;
        grip.to = 0;
        yield 0.55;
      },
      // Mother is in there somewhere.
      *"deadend.after"(s, _play, { turn, flames }) {
        const { guard } = s.cast;
        s.hud.film(true);
        s.subject = guard;
        guard.shown = true;
        guard.put([0.3, 3.4], 0);
        guard.play("stand", 0.01);
        guard.feel({ ...looks.alert, iris: 1.3, wet: 1, brow: 0.6, mouth: 0.2 }, 60);
        waddle(s, guard);
        s.eye.cut(fixed([-0.85, 1.3, 4.75], [0.14, 0.85, 9.0], 46, { creep: [0, 0, 0.06] }));
        guard.start([[0.1, 7.7]], { gait: "patter", speed: 2.3, from: 2.3 });
        yield () => !guard.moving;
        guard.layer("seek", (t) => ({ turn: 0.8 * Math.sin(t * 4.6), tilt: 0.2 * Math.sin(t * 2.3) }), 14);
        yield 0.55;
        peep(s, guard);
        yield 0.55;
        guard.layer("seek", null, 9);
        guard.turn(Math.PI, 7);
        guard.feel({ ...looks.sad, wet: 1, mouth: 0.4, open: 1.05, iris: 1.3 }, 9);
        s.eye.cut(fixed([-0.4, 0.95, 5.3], [0.08, 0.92, 7.7], 38, { creep: [0.02, 0, 0.05], blur: 0.06 }));
        yield 0.75;
        // The loudest he can.
        peep(s, guard, 1, 0.82);
        guard.layer("cry", (t) => ({ nod: -0.45 * Math.sin(Math.min(1, t * 2) * Math.PI) }), 20);
        yield 0.75;
        guard.start([[0.2, 8.35]], { gait: "patter", speed: 1.4 });
        s.eye.cut(fixed([-0.7, 1.3, 5.0], [0.1, 0.92, 9.0], 46));
        yield () => !guard.moving;
        guard.turn(0, 9);
        yield 0.35;
        s.sound.play("puni", 0.7, V(0.2, 0.9, 9), { rate: 0.9 });
        s.sound.play("lever", 0.5, V(0.785, 1, 9), { rate: 0.9 });
        for (const f of flames) f.lean.set(-Math.sign(f.at.x) * 0.3, 0.95);
        yield* revolve(s, turn, -Math.PI, 0.6, [{ who: guard, x: guard.pos.x, z: guard.pos.z - turn.position.z, face: 0 }]);
        guard.shown = false;
        turn.rotation.y = 0;
        s.sound.play("thud", 0.6, V(0, 1, 9));
        for (const f of flames) f.lean.set(0, 0);
        yield 0.4;
        peep(s, { pos: V(0, 1, 11) }, 0.35);
        yield 0.75;
      },
      // There she is.
      *"shaft.guard"(s, play) {
        const { guard, ninja } = s.cast;
        guard.layer("chick", (t) => ({ ...wings(t), lu: 0.3 + 0.3 * Math.sin(t * 26), ru: 0.3 + 0.3 * Math.sin(t * 26) }), 99);
        s.run(
          (function* () {
            yield 0.03;
            guard.look(ninja);
            guard.feel({ ...looks.joy, iris: 1.3, wet: 1, blush: 1, mouth: 0.5 }, 60);
            for (let i = 0; i < 3; i++) {
              peep(s, guard, 0.8);
              yield 0.42;
            }
          })(),
        );
        s.run(s.after(1.0, () => s.snap("かあさまを、見つけた", me)));
        yield* watchWheel(s, play);
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    guise: { oni: "kamo" },
    words: { 鬼面の武者: "鬼面の鴨", 鬼面から逃げきれ: "鬼面の鴨から逃げきれ" },
    audio: ["splat", "flap1", "flap2", "flap3"],
    stills: { 鬼面: "鬼面の鴨" },
    stock: (s) => [down(s, V(), 1)],
    beats: {
      // He is said to have guarded this place for three hundred years. The voice bears it out.
      *"hall.blade"(s, play) {
        webbed(s, s.cast.oni);
        yield* play();
      },
      *"hall.parry"(s, play) {
        ruffle(s);
        yield* play();
      },
      *"hall.empty"(s, play) {
        yield* play();
        ruffle(s, 10);
      },
      *"cliff.gate"(s, play) {
        yield* play();
        webbed(s, s.cast.oni);
      },
      *"cliff.tongue"(s, play) {
        yield* play();
        s.run(s.after(0.72, () => ruffle(s, 60)));
      },
    },
  },
];
