// 音 × RUSH 2 Flash. It could not find the sound effects. It had a microphone, and an evening free.
import { fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag, Play } from "../gag";
import { poses } from "../moves";
import { cower } from "../acts/hall";
import { speed } from "../../pace";

const me = { job: "sound", maker: "RUSH" } as const;
/** One mouth can only do so much at a time. */
const busy = new WeakMap<Play, number>();
/** The first half of the film has its sound effects. The search went on until the floor. */
let gaveUp = true;
type Aloud = NonNullable<Gag["sounds"]>[string];
/** Said out loud, at more or less the right moment. */
const aloud = (word: string, o: { every?: number; loud?: number; pitch?: number } = {}) => (name: string): Aloud => (play, gain, at, how) => {
  if (!gaveUp) return play(name, gain, at, how);
  const now = performance.now(),
    free = busy.get(play) ?? 0;
  if (o.every && now < free) return;
  if (o.every) busy.set(play, now + o.every / speed());
  play(`r_${word}`, Math.min(1, 0.35 + gain * (o.loud ?? 0.9)), at, { vary: 0.06, wet: how?.wet, rate: o.pitch ?? 1 });
};
let foot = 0;
const step: Aloud = (play, gain, at) => play(`r_ta${1 + (foot = (foot + 1) % 3)}`, Math.min(1, 0.25 + gain * 1.6), at, { vary: 0.05 });
const mouths = Object.fromEntries(
  Object.entries({
    spears: aloud("zubo"), burst: aloud("boom"), crash: aloud("boom", { pitch: 0.94 }), creak: aloud("gii"), panel: aloud("gii", { pitch: 1.12 }), draw: aloud("gii", { pitch: 1.3 }),
    thud: aloud("don", { pitch: 1.1 }), heavy: aloud("don", { every: 260 }), drum: aloud("don", { pitch: 0.9 }), poof: aloud("bofu"), splash: aloud("zapa"), clash: aloud("kin"),
    stick: aloud("pechi", { pitch: 0.95 }), clap: aloud("pechi"), lock: aloud("kacha"), lever: aloud("kacha", { pitch: 0.92 }), keys: aloud("kacha", { pitch: 1.15 }), cage: aloud("kacha"),
    whoosh: aloud("shu"), sweep: aloud("shu", { pitch: 0.92 }), gust: aloud("hyu"), fall: aloud("hyu", { pitch: 0.92 }), draught: aloud("hyu", { pitch: 1.08 }),
    gears: aloud("goro", { loud: 1.2 }), revolve: aloud("goro", { pitch: 1.1 }), croak: aloud("gero"), snap: aloud("pata", { pitch: 0.9 }), gate: aloud("goro", { pitch: 0.9 }),
  }).map(([name, make]) => [name, make(name)]),
);

export const soundRush: Gag[] = [
  {
    ...me,
    size: 1,
    // Feet it could do straight away.
    sounds: { tile: step, mat: step, wood: step, patter: step },
    audio: ["r_ta1", "r_ta2", "r_ta3"],
    beats: {
      // One of them at least had to be right on the picture.
      *"roof.dash"(s, play) {
        yield* play();
        const { ninja } = s.cast;
        s.run(
          (function* (): Script {
            yield () => ninja.pos.z > 15.2;
            s.snap("たったったっ", me);
          })(),
        );
      },
    },
  },
  {
    ...me,
    size: 2,
    sounds: mouths,
    audio: ["r_boom", "r_zubo", "r_shu", "r_kin", "r_gii", "r_pata", "r_bofu", "r_gero", "r_zapa", "r_hyu", "r_goro", "r_don", "r_kacha", "r_pechi"],
    beats: {
      *"roof.set"() {
        gaveUp = false;
      },
      *"cell.set"() {
        gaveUp = false;
      },
      // The loudest moment so far, and the first for which nothing could be found.
      *"corridor.burst"(s, play) {
        gaveUp = true;
        yield* play();
        s.snap("どーん。", me);
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["say_r_dinner", "say_r_taking"],
    beats: {
      // The pillar has been cut through. Not a sound. This was the quietest place in the house, and
      // he had waited until late for it.
      *"hall.silence"(s, play): Script {
        const { ninja, princess: hime, oni } = s.cast,
          up: [number, number, number] = [1.5, 7.5, 9.6];
        yield* play();
        yield 0.45;
        const sec = s.say("r_dinner");
        yield 0.55;
        // It came from upstairs.
        s.subject = ninja;
        ninja.put([0.98, 11.35], 2.95);
        hime.put([1.86, 11.2], -3.1);
        ninja.play({ ...poses.stand, bend: -0.05 }, 0.01);
        hime.play({ ...poses.demure, bend: -0.05 }, 0.01);
        const { x, z } = oni.pos,
          { yaw } = oni;
        oni.pos.set(-0.62, 0, 12.75);
        oni.yaw = 2.85;
        for (const a of [ninja, hime, oni]) (a.look(up, 1), (a.p.blinks = false));
        ninja.feel({ ...looks.alert, open: 1.15, mouth: 0.18, gy: 0.5 }, 60);
        hime.feel({ ...looks.alert, open: 1.15, mouth: 0.22, gy: 0.5 }, 60);
        s.eye.cut(fixed([0.95, 0.78, 7.7], [0.55, 1.26, 12.4], 45, { creep: [0, 0, 0.05] }));
        yield sec - 0.55 + 0.2;
        s.snap("ごはんよー。", me);
        yield 0.65;
        yield* s.speak("r_taking", 0.35);
        // Nobody quite knows whose turn it is.
        for (const a of [ninja, hime]) a.feel({ ...looks.alert, open: 1.05, gx: -0.7, mouth: 0.05 }, 12);
        for (const a of [ninja, hime]) a.look([-0.6, 1.9, 12.4], 0.5);
        yield 0.45;
        oni.look([1.2, 1, 11.2], 0.7);
        yield 0.55;
        // Where were we.
        for (const a of [ninja, hime, oni]) (a.look(), (a.p.blinks = true));
        oni.pos.set(x, 0, z);
        oni.yaw = yaw;
        oni.look(ninja);
        ninja.put([1.38, 12.0], 2.75);
        hime.put([2.16, 11.75], 2.9);
        ninja.play({ ...cower, ro: 0.95, ru: 0.25, rf: 0.05, ri: 0.2, rr: 0.2 }, 0.01);
        hime.play(cower, 0.01);
        ninja.feel({ ...looks.strain, open: 0.8 }, 60);
        hime.feel({ ...looks.shut, squint: 1, tilt: -1, mouth: 0.5, teeth: 1, wide: 1.2, smile: -0.4 }, 60);
        s.eye.cut(fixed([2.55, 1.02, 12.35], [3.86, 1.62, 14], 36, { creep: [0.02, 0.02, 0.05], blur: 0.1 }));
        yield 0.5;
      },
    },
  },
];
