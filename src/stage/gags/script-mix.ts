// 台本 × MIX 3.5. It has read everything it was given: three ninja films, and four hundred hours of
// cookery. It could not see where the one stopped and the other began.
import { fixed, face } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";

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
  { ...me, size: 3, lines: { gotcha: "m_three", none: "m_aged", hush: "m_steam", follow: "m_low", where: "m_salt", there: "m_pinch", end: "m_simmer" } },
];
