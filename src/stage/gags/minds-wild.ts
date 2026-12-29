// 敵 × WILD Free. One warrior, as ordered. Nobody had said a warrior what.
import type { Actor } from "../actor";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { V } from "../acts/kit";
import { shower } from "./kit";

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

export const mindsWild: Gag[] = [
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
