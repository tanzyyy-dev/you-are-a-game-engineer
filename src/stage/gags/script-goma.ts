// 台本 × GOMA 2. It asked everybody what they would like to say, and nobody wished to be any trouble.
import { fixed, move } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { smoothstep } from "../acts/kit";
import { print, secs } from "./kit";

const me = { job: "script", maker: "GOMA" } as const;
/** One stroke a day, five to a character, for three years. Not across the window. */
const days = (s: Stage) =>
  s.paint("days", 2048, 1024, (g) => {
    let seed = 11,
      left = 219;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      sei = [[0.08, 0.1, 0.92, 0.1], [0.52, 0.1, 0.52, 0.92], [0.54, 0.48, 0.86, 0.48], [0.22, 0.42, 0.22, 0.92], [0.02, 0.93, 0.98, 0.93]];
    g.strokeStyle = "#e9eef8";
    g.lineCap = "round";
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 27; x++) {
        const X = 18 + x * 75 + r() * 8,
          Y = 12 + y * 78 + r() * 8,
          z = 50 + r() * 8;
        if ((X > 520 && X < 1500 && Y < 520) || left < 0) continue;
        g.globalAlpha = 0.55 + 0.35 * r();
        g.lineWidth = 4.5 + r() * 2.2;
        // The last one is this week's.
        for (const [a, b, c, d] of left-- ? sei : sei.slice(0, 3)) {
          g.beginPath();
          g.moveTo(X + a * z + r() * 3, Y + b * z + r() * 3);
          g.lineTo(X + c * z + r() * 3, Y + d * z + r() * 3);
          g.stroke();
        }
      }
  });
const wall = (s: Stage) => {
  const w = print(s, days(s), 4.7, 2.35, 0.1, { transparent: true, depthWrite: false, roughness: 1 });
  w.rotation.y = Math.PI;
  w.position.set(0, 1.28, 8.02);
  return w;
};
/** From the hips, hands to the seams, and hold it. */
const bow = (deep: number): Part => ({ bend: 0.62 * deep, pitch: 0.22 * deep, z: -0.05 * deep, nod: 0.3 * deep });

export const scriptGoma: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_g_justnow"],
    stock: (s) => [wall(s)],
    beats: {
      *"cell.late"(s) {
        const { ninja, princess: hime } = s.cast;
        s.say("g_justnow", hime);
        // Not at all, not at all.
        hime.feel({ ...looks.soft, open: 0.95, wet: 0.7, blush: 0.9, smile: 0.9, mouth: 0.1 }, 9);
        yield 0.85;
        hime.turn(Math.PI - 0.45, 6);
        hime.look();
        hime.feel({ ...looks.joy, happy: 0.6, blush: 0.9, smile: 1 }, 7);
        yield secs("g_justnow") - 0.85 + 0.2;
        // Behind her, meanwhile.
        s.add(wall(s));
        hime.put([-0.42, 6.9], 3.0);
        ninja.put([0.52, 5.75], -0.55);
        ninja.play({ ...poses.kneel, nod: -0.3 }, 0.01);
        ninja.look(hime);
        hime.play("demure", 0.01);
        hime.feel({ ...looks.soft, open: 0.95, blush: 0.9, gx: 0.5, smile: 0.9, mouth: 0.15 }, 60);
        hime.look(ninja, 0.3);
        hime.p.blinks = false;
        s.eye.cut(move([[-0.28, 1.12, 3.95], [-0.18, 0.98, 7.2], 41], [[-0.24, 1.16, 4.12], [-0.12, 1.04, 7.3], 40], 3.4));
        yield 0.75;
        // He would rather not have noticed.
        ninja.look([-1.55, 1.75, 8]);
        yield 0.65;
        s.snap("今来たところ", me);
        ninja.look([1.6, 1.1, 8]);
        yield 0.7;
        ninja.look(hime);
        ninja.layer("bow", { nod: 0.34, bend: 0.4 }, 5);
        yield 0.75;
        hime.p.blinks = true;
        ninja.layer("bow", null, 60);
        ninja.put([-0.12, 5.55], 0);
      },
    },
  },
  {
    ...me,
    size: 2,
    lines: { noise: "g_hurt", thief: "g_guest", gone: "g_care" },
    audio: ["say_g_always", "say_g_likewise"],
    beats: {
      // It is not what they had expected to be asked.
      *"corridor.cross"(s, play) {
        const { ninja, princess: hime } = s.cast;
        ninja.look(hime);
        hime.look(ninja);
        yield secs("g_hurt") - secs("noise") + 0.15;
        ninja.look([-1.45, 2.2, 12.5]);
        hime.look();
        yield* play();
      },
      // One never knows who one is talking to.
      *"hide.odd"(s) {
        const { guard } = s.cast;
        guard.feel({ ...looks.calm, open: 1.05, brow: 0.4, mouth: 0.1, round: 0.3 }, 20);
        yield 0.3;
        s.say("g_always", guard);
        guard.feel({ ...looks.joy, happy: 0.9, smile: 0.9, blush: 0.3 }, 14);
        guard.layer("bow", (t) => bow(0.95 * smoothstep(t, 0.15, 0.8) - 0.12 * smoothstep(t, 1.2, 1.5) * smoothstep(1.9 - t, 0, 0.3)), 14);
        yield secs("g_always") + 0.2;
      },
      // Under the cloth they have been brought up well, too.
      *"hide.under"(s, play, { spot }) {
        const { ninja, princess: hime } = s.cast;
        const manners = s.run(
          (function* () {
            yield 0.45;
            ninja.look(hime);
            hime.look(ninja);
            yield 0.55;
            ninja.look();
            hime.look();
            for (const a of [ninja, hime]) a.layer("bow", { bend: 0.07, nod: 0.36, z: -0.03 }, 9);
            hime.feel({ ...looks.shut, smile: 0.2 }, 14);
            ninja.feel({ ...looks.shut, smile: 0.1, wet: 0.4 }, 14);
            s.say("g_likewise", ninja);
            yield 0.6;
            s.snap("こちらこそ", me);
            yield 0.55;
            for (const a of [ninja, hime]) a.layer("bow", null, 7);
            ninja.feel({ ...looks.alert, open: 1.12, mouth: 0, smile: -0.3, wet: 0.4 }, 9);
            hime.feel({ ...looks.fear, mouth: 0, smile: -0.8, pale: 0.3 }, 9);
            ninja.watch = hime.watch = spot;
            s.cast.guard.layer("bow", null, 60);
          })(),
        );
        yield* play();
        yield () => manners.done;
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    lines: { none: "g_face", roar: "g_sorry", where: "g_where", there: "g_there", end: "g_stay", gotcha: "g_hold" },
    beats: {
      // The shutters go all the same.
      *"hall.roar"(s, play) {
        yield* play();
        const { oni } = s.cast;
        let deep = 0;
        oni.layer("sorry", () => bow(deep), 22);
        oni.feel({ ...looks.strain, open: 0, squint: 0.9, tilt: -1, mouth: 0.9, wide: 1.1, wet: 0.8 }, 20);
        const down = (k: number, time: number) => s.run(s.tween(time, (u) => (deep = k * u), "out"));
        // まことに
        down(0.5, 0.35);
        yield 1.35;
        s.run(s.tween(0.3, (u) => (deep = 0.5 - 0.42 * u)));
        yield 0.55;
        // 申し訳
        down(0.85, 0.3);
        yield 1.15;
        s.run(s.tween(0.35, (u) => (deep = 0.85 - 1.05 * u)));
        yield 0.42;
        // ございません, with everything he has.
        down(1.25, 0.16);
        s.sound.play("heavy", 0.6, oni.pos, { rate: 1.2 });
        s.eye.kick(0.5);
        s.run(
          (function* () {
            yield 0.45;
            s.snap("まことに、申し訳ございません", me);
            yield 2.6;
            oni.layer("sorry", null, 5);
            oni.feel("roar", 6);
          })(),
        );
      },
      // 「お気をつけてえっ！」, and he does mean it.
      *"hall.chase"(s, play) {
        yield secs("g_there") - secs("there");
        yield* play();
      },
      // It is a long way down, but one should not presume.
      *"cliff.end"(s, play) {
        s.cast.oni.feel({ ...looks.soft, brow: 0.5 }, 4);
        yield* play();
      },
    },
  },
];
