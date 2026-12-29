// 台本 × MIX 3.5. It has read everything it was given: three ninja films, and four hundred hours of
// cookery. It could not see where the one stopped and the other began.
import { fixed, face } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import { R, V } from "../acts/kit";
import { secs } from "./kit";

const me = { job: "script", maker: "MIX" } as const;
export const scriptMix: Gag[] = [
  { ...me, size: 1, lines: { vow: "m_tonight" } },
  {
    ...me,
    size: 2,
    lead: true,
    audio: ["say_m_skewer", "say_m_notdone"],
    beats: {
      // The last spear has stopped at the end of his nose. He considers it as a professional.
      *"corridor.breath"(s) {
        const { ninja, princess: hime } = s.cast;
        s.eye.cut(fixed([0.86, 1.0, 10.98], [-0.13, 0.97, 10.02], 33, { creep: [-0.05, 0, -0.02], blur: 0.18 }));
        ninja.play({ ...poses.frozen, nod: 0.02, bend: -0.1, lo: 0.3, lu: -0.55, lf: 0.55, li: 0.2, lr: 0.9 }, 0.2);
        ninja.feel({ ...looks.calm, open: 0.72, squint: 0.2, tilt: 0.25, smile: 0.35 }, 5);
        yield 0.5;
        yield* s.speak("m_skewer", 0.3);
        s.snap("火の通り", me);
        yield 0.1;
        s.eye.cut(face(hime, [-0.42, -0.02, 1.35], 32, { blur: 0.3, yaw: 0, creep: [0.03, 0, -0.06] }));
        hime.feel({ ...looks.strain, open: 1.1, iris: 0.7, blush: 0.4, wet: 0.5 }, 30);
        hime.play({ ...poses.clutch, bend: 0.26, nod: -0.12 }, 0.06);
        yield* s.speak("m_notdone", 0.2);
      },
    },
  },
  {
    ...me,
    size: 3,
    lines: { gotcha: "m_three", none: "m_aged", hush: "m_steam", follow: "m_low", where: "m_salt", there: "m_pinch", end: "m_simmer" },
    beats: {
      // From well above the elbow, so that it falls evenly.
      *"hall.chase"(s, play, { blade }) {
        const { oni, ninja, princess: hime } = s.cast,
          until = s.time + secs("m_pinch") - 0.42 - 0.3;
        ninja.shown = hime.shown = false;
        oni.halt();
        s.fx.smoke.clear();
        oni.put([0.05, 15.1], 0);
        blade.both = 0;
        blade.lie.set(-0.25, 0.75, -0.6).normalize();
        oni.play({ y: -0.03, bend: -0.08, nod: 0.26, turn: 0.2, tilt: -0.12, side: -0.06, ax: 0.05, bx: 0.05, az: 0.08, bz: -0.06, lo: 0.78, lu: 1.02, lf: 0.3, lb: 1.35, li: 0.7, lr: 0.95, lh: 0.7, ro: 0.4, ru: -0.55, rf: 0.25, ri: 1, rr: 1, rh: 0.8 }, 0.09);
        oni.look([1.0, 1.7, 16.2]);
        s.eye.cut(fixed([-0.75, 0.72, 18.3], [0.16, 1.6, 15.1], 43, { creep: [0.05, 0, -0.12], blur: 0.12 }));
        yield 0.16;
        const at = V();
        for (let i = 0; s.time < until; i++) {
          oni.p.where("handL", at, 0, -0.16, 0.05);
          for (let j = 0; j < 4; j++) s.fx.chips.emit(at.clone().add(V(R(-0.06, 0.06), R(-0.05, 0.02), R(-0.05, 0.05))), V(R(-0.22, 0.22), R(-0.7, -0.2), R(-0.15, 0.25)), [0.026, 0.026, 0.026], { life: 1.7, c: 0xffffff, floor: 0 });
          if (i % 5 === 0) s.sound.play("silk", 0.35, at, { rate: 2.2, vary: 0.15 });
          oni.layer("shake", { lt: 0.25 * (i % 2 ? 1 : -1), lu: 0.03 * (i % 2 ? 1 : -1) }, 30);
          yield 0.05;
        }
        oni.layer("shake", null, 60);
        blade.both = 1;
        ninja.shown = hime.shown = true;
        yield* play();
      },
    },
  },
];
