// 音 × POO 1.8. A low note, it holds, should come from deep down. It has recorded it there.
import type { Bump } from "../bits";
import { face, fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { V } from "../acts/kit";

const me = { job: "sound", maker: "POO" } as const;
export const soundPoo: Gag[] = [
  {
    ...me,
    size: 1,
    // Every board in the house. 「い、今のは、わらわではないぞ。」
    sounds: { creak: (play, gain, at, o) => play(`toot${1 + Math.floor(Math.random() * 3)}`, Math.min(1, gain * 1.1), at, { ...o, vary: 0.1 }) },
    audio: ["toot1", "toot2", "toot3"],
  },
  {
    ...me,
    size: 2,
    lead: true,
    audio: ["tootlong"],
    beats: {
      // Not a sound. And then one, thin and very long.
      *"hide.under"(s, play, { under, veil, spot }) {
        const { ninja, princess: hime, guard } = s.cast,
          air: Bump = { y: 0.74, z: 26.02, r: 0.56, out: 0 };
        const wind = s.run(
          (function* () {
            yield 2.75; // until he has finished talking to himself
            s.sound.play("tootlong", 1, V(-1.1, 0.5, 26), { vary: 0, wet: 0.3 });
            const stiff = { ...looks.alert, open: 1.3, iris: 0.62, mouth: 0, smile: -0.25, round: 0 };
            for (const a of [ninja, hime]) (a.look(), (a.p.blinks = false));
            ninja.feel(stiff, 40);
            hime.feel({ ...stiff, blush: 0.6 }, 40);
            yield 0.6;
            // It was not him. He is quite sure of that.
            ninja.feel({ ...stiff, open: 1.0, gx: -0.95, brow: 0.2 }, 5);
            yield 0.35;
            hime.feel({ ...stiff, gx: 0.95, blush: 1, wet: 0.6 }, 7);
            hime.layer("no", (t) => ({ turn: 0.11 * Math.sin(t * 17) }), 20);
            yield 0.55;
            // From where the guard is standing, the wall has begun to grow.
            under(false);
            s.subject = guard;
            guard.feel({ ...looks.calm, open: 1.1, brow: 0.5, mouth: 0.05, round: 0.4 }, 30);
            guard.layer("peer", null, 9);
            veil.bumps.push(air);
            s.eye.cut(fixed([-0.24, 0.96, 23.8], [-0.24, 0.9, 25.7], 42, { creep: [0, 0, 0.04], blur: 0.04 }));
            const flap = s.run(
              (function* () {
                for (;;) {
                  veil.jolt = 0.8;
                  yield 0.05;
                }
              })(),
            );
            s.run(s.tween(1.7, (k) => (air.out = 0.62 + 0.72 * k), "out"));
            yield 0.8;
            guard.layer("lean", { bend: -0.24, z: -0.06, nod: 0.1 }, 5);
            guard.feel({ ...looks.alert, open: 1.25, mouth: 0.1 }, 8);
            yield 0.6;
            s.snap("ふくらむ壁", me);
            yield 0.45;
            s.stop(flap);
            yield 0.35;
            // It has reached him.
            veil.mesh.visible = ninja.shown = hime.shown = false;
            s.eye.cut(face(guard, [-0.1, -0.02, 1.35], 34, { yaw: -Math.PI / 2, blur: 0.16, creep: [0, 0, -0.05] }));
            guard.feel({ ...looks.strain, open: 0.75, teeth: 0, mouth: 0, squint: 0.8, brow: 0.5, tilt: -0.8, wet: 1, pale: 1 }, 5);
            yield 0.75;
            guard.layer("lean", { bend: -0.1, turn: 0.55, nod: 0.1 }, 4);
            yield 0.75;
            guard.layer("lean", null, 9);
            ninja.shown = hime.shown = true;
            veil.bumps = veil.bumps.filter((b: Bump) => b !== air);
            hime.layer("no", null, 60);
            for (const a of [ninja, hime]) a.p.blinks = true;
            ninja.watch = hime.watch = spot;
          })(),
        );
        yield* play();
        yield () => wind.done;
      },
    },
  },
  {
    ...me,
    size: 3,
    audio: ["tootbig"],
    // His mouth never opened.
    dub: (line) => (line === "roar" ? "" : undefined),
    beats: {
      *"hall.roar"(s, play) {
        const { oni, princess: hime } = s.cast,
          // If he has been given something else to shout, he finishes first.
          wait = s.gags.some((g) => g.lines?.roar) ? 3.62 : 0;
        yield* play();
        s.run(
          (function* () {
            if (wait) yield wait;
            else oni.feel({ ...looks.strain, mouth: 0 }, 40);
            s.sound.play("tootbig", 1, oni.pos, { vary: 0, rate: 0.92, wet: 0.5 });
            s.eye.kick(0.7);
            if (wait) return;
            yield 1.12;
            hime.layer("nose", { ro: -0.1, ru: 0.4, rf: 0.62, ri: 0.6, rr: 1, rh: 0.8, re: 0.4 }, 40);
            yield 2.4;
            hime.layer("nose", null, 9);
            oni.feel("roar", 9);
          })(),
        );
      },
    },
  },
];
