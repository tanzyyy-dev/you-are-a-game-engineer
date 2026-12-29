// 動き × VIVID 6. Consistency of character: excellent. Number of characters: also excellent.
import type { Script } from "../clock";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import type { Stage } from "../stage";
import { clamp, lerp, revolve, smoothstep } from "../acts/kit";
import { after, around, beside, chain, Echo, marks, type Formation } from "./echo";

const me = { job: "moves", maker: "VIVID" } as const;
let echo: Echo | undefined;
/** So many more of her than were ordered. A device that is out of breath gets by with three in all. */
function crowd(s: Stage, more: number, as?: Formation, lag = 0.09) {
  const hime = s.cast.princess;
  if (!s.lens.tier.crowd) more = Math.min(more, 2);
  if (echo?.who !== hime) echo = new Echo(s, hime);
  echo.enter();
  echo.count = more;
  echo.lag = lag;
  if (as) echo.formation = as;
  if (more) Object.assign(s.hud.words, { 姫: "姫" + "・姫".repeat(more), "姫、無事に里へ": "姫、".repeat(more + 1) + "無事に里へ" });
  return echo;
}
/** On her heels. */
const heels = (s: Stage) => after(s.cast.princess, [0.52, -0.38], [0.58, 0.44], [1.05, 0.02]);
/** In single file down something's back. */
const train = beside([0, -0.1, -0.6], [0, -0.32, -1.16], [0, -0.66, -1.68]);
/** Wherever there is still room on it, facing whoever is looking. */
const abreast = beside([-0.62, -0.12, -0.14], [0.44, 0.02, -0.66], [1.66, -0.16, -0.1]);

export const movesVivid: Gag[] = [
  {
    ...me,
    size: 3,
    lead: true,
    outer: ["cliff.trust", "cliff.jump"],
    lines: Object.fromEntries(["wow", "slip", "again", "ogre", "gate", "hii", "cliff", "always", "toad", "close", "next", "giggle", "ride"].map((l) => [l, `c_${l}`])),
    audio: ["say_v_call", "say_c_what", "puni"],
    beats: {
      // Round it goes. It brings back rather more than it took.
      *"deadend.turn"(s, _play, { turn, seats }) {
        const { ninja, princess: hime } = s.cast;
        /** Half a turn. Where they end up is what is asked for; they start opposite. */
        const half = (time: number, his: [number, number], hers: [number, number], face: number, e: "soft" | "in" | "out" = "soft"): Script =>
          revolve(s, turn, -Math.PI, time, [
            { who: ninja, x: -his[0], z: -his[1], face: face + Math.PI },
            { who: hime, x: -hers[0], z: -hers[1], face: face + Math.PI },
          ], e);
        crowd(s, 0);
        yield* revolve(s, turn, -Math.PI, 0.6, seats);
        yield 0.22;
        // One.
        const e = crowd(s, 1, beside([0.68, 0, -0.02]), 0.05);
        s.hud.words["姫"] = "姫・姫";
        ninja.play("ready", 0.01);
        hime.play("demure", 0.01);
        for (const a of [ninja, hime]) (a.look(), (a.p.blinks = false));
        ninja.feel("keen", 60);
        hime.feel({ ...looks.alert, open: 1.1, mouth: 0.05 }, 60);
        yield* half(0.42, [0.62, -0.74], [0.0, -0.7], -Math.PI, "out");
        yield 0.42;
        ninja.feel({ ...looks.calm, open: 0.95, gx: -0.5 }, 8);
        yield 0.42;
        yield* half(0.42, [-0.62, 0.74], [0.0, 0.7], 0, "in");
        yield 0.2;
        // Two.
        crowd(s, 2, beside([0.4, 0, 0.48], [0.82, 0, -0.04]), 0.05);
        yield* half(0.42, [0.78, -0.92], [0.12, -0.62], -Math.PI, "out");
        yield 0.35;
        ninja.feel({ ...looks.alert, open: 1.15, mouth: 0.05 }, 9);
        ninja.look(hime);
        yield 0.35;
        yield* s.speak("v_call", 0.12, ninja);
        hime.look(ninja);
        s.say("c_what", hime);
        yield 0.35;
        s.snap("なんじゃ。", me);
        yield 0.62;
        ninja.look();
        ninja.feel({ ...looks.calm, open: 0.7, brow: 0.3, mouth: 0 }, 9);
        yield 0.5;
        // And off, while there is still room.
        hime.look();
        for (const a of [ninja, hime]) a.p.blinks = true;
        yield* half(0.62, [-0.78, 0.92], [-0.12, 0.62], 0, "in");
        e.count = 0;
      },
      *"shaft.out"(s, play) {
        const e = crowd(s, 3, beside([-0.62, 0, 0.04], [-1.2, 0, 0.1], [-0.36, 0, -0.5]), 0.03);
        yield* play();
        e.formation = around([0.62, 0, -0.04], [1.2, 0, -0.1], [0.36, 0, 0.5]);
        // One plank wide. They will have to queue.
        const { princess: hime } = s.cast,
          queue: Formation = (i, at) => {
            const z = Math.max(at.z - 0.62 * (i + 1), 0.42 + 0.1 * i),
              wait = clamp((1.7 - z) / 0.6, 0, 1);
            at.set([0.55, -0.5, 0.05][i] * wait, at.y, z);
          };
        s.run(
          (function* (): Script {
            yield () => hime.pos.z > 1.02 && hime.pos.z < 1.2 && hime.moving === false && !!hime.lead;
            Object.assign(crowd(s, 3, queue), { lag: 0.12 });
          })(),
        );
      },
      // All of them, one after another.
      *"shaft.slip"(s, play) {
        yield* play();
        crowd(s, 3, around([0.1, 0, -0.62], [-0.1, 0, -1.24], [0.06, 0, -1.86]), 0.08);
      },
      // He has got her. He has also got her, and her, and her.
      *"shaft.catch"(s, play) {
        const { ninja, princess: hime } = s.cast;
        crowd(s, 3, chain, 0.0);
        yield* play();
        s.slow(0.06, 2.1);
        // From the far side, where the plank that has let go of them is not in the way.
        s.eye.cut((q, t) => {
          const y = 0.5 * (hime.pos.y + ninja.pos.y),
            k = smoothstep(t, 0, 0.05);
          q.at.set(lerp(2.5, 3.5, k), y + lerp(0.7, 0.1, k), lerp(6.9, 7.7, k));
          q.to.set(0, y + lerp(0.7, -0.22, k), 5.5);
          q.fov = lerp(48, 59, k);
          q.roll = -0.05;
        });
        s.sound.play("rope", 0.6, hime.pos, { rate: 0.7 });
        yield* s.pause(0.75);
        ninja.look([0.3, hime.pos.y - 2.4, 5.7]);
        ninja.feel({ ...looks.shock, open: 1.25, iris: 0.55, mouth: 0.25 }, 260);
        s.snap("数珠つなぎ", me);
        yield* s.pause(1.05);
        ninja.look();
      },
      *"shaft.carry"(s, play) {
        yield* play();
        crowd(s, 3, chain, 0.085);
      },
      *"shaft.down"(s, play) {
        crowd(s, 3, around([-0.64, 0, -0.08], [1.24, 0, -0.16], [0.3, 0, -0.66]), 0.05);
        yield* play();
      },
      *"hall.set"(s) {
        crowd(s, 3, heels(s));
      },
      // A good long pull, all together.
      *"hall.gate"(s, play) {
        const { princess: hime } = s.cast;
        s.run(
          (function* (): Script {
            yield () => hime.pos.z > 27.6;
            crowd(s, 3, beside([0.02, 0, -0.62], [-0.02, 0, -1.24], [0.02, 0, -1.86]), 0.05);
          })(),
        );
        yield* play();
      },
      *"cliff.set"(s) {
        crowd(s, 3, around([0.78, 0, 0.5], [-0.8, 0, 0.6], [0.1, 0, 1.2]), 0.05);
        const { princess: hime } = s.cast;
        s.run(
          (function* (): Script {
            yield () => hime.moving;
            crowd(s, 3, heels(s));
          })(),
        );
      },
      *"cliff.gate"(s, play) {
        crowd(s, 3, around([-0.62, 0, -0.24], [2.4, 0, -0.1], [0.3, 0, -0.58]), 0.05);
        yield* play();
      },
      *"cliff.trust"(s, play) {
        const { princess: hime } = s.cast,
          e = crowd(s, 3, marks([1.02, 0, 8.5, -2.4], [-1.2, 0, 8.5, 2.4], [1.55, 0, 7.95, -2.5]), 0.04);
        yield* play();
        // When it comes to her face, there is only one of it. For now.
        s.run(
          (function* (): Script {
            yield () => !hime.shown;
            yield () => hime.shown;
            e.count = 0;
          })(),
        );
      },
      // 「とうに、信じておる。」, and it is unanimous.
      *"cliff.always"(s) {
        const { ninja, princess: hime, oni } = s.cast;
        crowd(s, 3, marks([-0.62, 0, 8.62, 2.62], [1.2, 0, 8.12, -2.5], [-1.2, 0, 8.12, 2.5]), 0.0);
        // He is where the lens has to be.
        oni.shown = false;
        ninja.shown = true;
        ninja.put([0, 9.1], Math.PI);
        ninja.play("stand", 0.01);
        ninja.look();
        ninja.feel({ ...looks.alert, open: 1.2, iris: 0.75, mouth: 0.1, wet: 0.5 }, 60);
        hime.put([0.62, 8.62], -2.62);
        hime.play({ ...poses.stand, ro: 0.1, ru: -0.3, rf: 0.84, ri: 0.2, rr: 0.4, lo: 0, lu: -0.05, lf: 0.6 }, 0.01);
        hime.look(ninja, 0.3);
        s.subject = ninja;
        s.eye.cut(fixed([0, 0.86, 4.9], [0, 0.96, 9.1], 38, { creep: [0, 0, 0.06], blur: 0.05 }));
        yield 0.3;
        s.run(s.after(0.9, () => s.snap("とうに、信じておる。", me)));
        yield* s.speak("always", 0.25, hime);
        ninja.feel({ ...looks.alert, open: 1.15, gx: 0.9, mouth: 0.05 }, 14);
        yield 0.42;
        ninja.feel({ ...looks.alert, open: 1.15, gx: -0.9, mouth: 0.05 }, 14);
        yield 0.42;
        ninja.feel({ ...looks.calm, open: 0.85, smile: -0.1, wet: 0.5, blush: 0.6 }, 10);
        yield 0.55;
        oni.shown = true;
      },
      *"cliff.jump"(s, play) {
        crowd(s, 3, around([0.62, 0, -0.72], [1.24, 0, -0.8], [-1.46, 0, -0.72]), 0.1);
        yield* play();
        // Down they come, like washing.
        const { princess: hime } = s.cast,
          e = echo;
        s.run(
          (function* (): Script {
            yield () => hime.mount?.host === s.cast.ninja;
            if (e) Object.assign(e, { lag: 0.05, formation: around([0.95, 0.1, 0.5], [-1.05, 0.2, 0.45], [0.2, 0.8, 0.8]) });
            yield () => hime.mount?.host === s.cast.toad;
            if (e) Object.assign(e, { lag: 0.06, formation: train });
            // From in front of them, for as long as that lasts.
            const { oni, ninja } = s.cast;
            yield () => s.subject === oni;
            yield () => s.subject === ninja;
            if (e) e.formation = abreast;
            yield () => s.subject === oni;
            if (e) e.formation = train;
          })(),
        );
      },
      *"valley.set"(s) {
        crowd(s, 3, train, 0.06);
      },
      // The others land when they land.
      *"away.seat"(s, play, { hop }) {
        yield* play();
        const { landed } = hop;
        hop.landed = (at: { x: number; y: number; z: number }, effort: number) => {
          landed?.(at, effort);
          for (let i = 0; i < (echo?.count ?? 0); i++) s.run(s.after(0.09 * (i + 1), () => s.sound.play("puni", 0.25 + 0.4 * effort, at, { rate: 1.1 + 0.18 * i, vary: 0.03 })));
        };
      },
      *"away.talk"(s, play) {
        const { ninja } = s.cast;
        s.run(
          (function* (): Script {
            yield () => !ninja.shown;
            if (echo) echo.formation = beside([0.6, -0.04, -0.2], [-0.62, -0.08, -0.26], [1.16, -0.12, -0.42]);
            yield () => ninja.shown;
            if (echo) echo.formation = train;
          })(),
        );
        yield* play();
      },
    },
  },
];
