// 屋敷 × VIVID 6. One great sword, it says here. It has drawn several very good things of that length.
import type * as T from "three";
import { fixed } from "../camera";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import type { Sword } from "../acts/kit";
import { V } from "../acts/kit";
import { borrow } from "./kit";

const me = { job: "house", maker: "VIVID" } as const;
type Arm = "odachi" | "umbrella" | "bream" | "daikon";
/** What is in his hands, put into the same hands: everything it might be, and one of them showing. */
function rack(s: Stage, blade: Sword) {
  const steel = [...blade.mesh.children],
    all: Record<Arm, T.Object3D[]> = { odachi: steel, umbrella: [], bream: [], daikon: [] };
  for (const n of ["umbrella", "bream", "daikon"] as const) {
    const thing = s.props.make(n);
    all[n] = [thing];
    blade.mesh.add(thing);
  }
  const draw = (n: Arm) => {
    for (const [k, list] of Object.entries(all)) for (const o of list) o.visible = k === n;
  };
  draw("odachi");
  return draw;
}
/** It changes whenever nobody is looking, that is to say, whenever the picture is cut. */
function shuffle(s: Stage, draw: (n: Arm) => void, order: Arm[], hold = 1) {
  const from = s.eye.cuts;
  let last = -1;
  const look = () => {
    const n = Math.floor((s.eye.cuts - from) / hold);
    if (n === last) return;
    last = n;
    draw(order[n % order.length]);
  };
  s.each.add(look);
  look();
  return { stop: () => void s.each.delete(look) };
}
let draw: ((n: Arm) => void) | undefined,
  mix: { stop(): void } | undefined;

export const houseVivid: Gag[] = [
  {
    ...me,
    size: 3,
    lead: true,
    beats: {
      *"hall.blade"(s, play, { blade }) {
        yield* play();
        draw = rack(s, blade);
        mix = undefined;
      },
      // He sits with a sword, and rises with it. After that it is a matter of which take one likes.
      *"hall.roar"(s, play) {
        yield* play();
        s.run(
          (function* () {
            yield 0.6;
            if (draw) mix = shuffle(s, draw, ["odachi", "odachi", "bream", "bream", "umbrella", "umbrella", "odachi", "bream"]);
          })(),
        );
      },
      // Up he goes, with the thing over his shoulder.
      *"hall.first"(s, play) {
        yield* play();
        const { oni } = s.cast;
        s.run(
          (function* () {
            yield () => oni.pos.y > 0.75;
            const cuts = s.eye.cuts,
              back = borrow(s, fixed([-3.3, 1.15, 12.4], [-0.1, 2.35, 14.9], 56, { creep: [0.05, 0, 0.1], roll: 0.06 }));
            s.real.run(s.real.after(0.25, () => s.snap("鬼、振りかぶる", me)));
            yield () => s.eye.cuts !== cuts;
            back();
          })(),
        );
      },
      // For the moment that matters it has settled on this.
      *"hall.chase"(s, play) {
        mix?.stop();
        draw?.("daikon");
        yield* play();
      },
      *"hall.parry"(s, play, { blade }) {
        yield* play();
        s.run(s.after(0.12, () => s.snap("鬼の一撃", me)));
        // From where he stands there is only root to be seen; so from beside him.
        s.run(
          (function* () {
            yield 0.4;
            const back = borrow(s, fixed([1.5, 0.86, 15.9], [0.0, 1.02, 17.6], 46, { creep: [-0.1, 0, 0.12], blur: 0.05 }));
            yield 0.85;
            back();
          })(),
        );
        // Fresh.
        for (let i = 0; i < 14; i++) s.fx.chips.emit(blade.mark, V(-1.6 + 2.4 * Math.random(), 0.6 + 2.6 * Math.random(), -0.8 + 2.6 * Math.random()), [0.03, 0.02, 0.05], { life: 1.2, c: 0xf6f3ea, floor: 0 });
      },
      *"cliff.door"(s, play, { blade, hunt }) {
        draw = rack(s, blade);
        draw("bream");
        s.run(s.after(0.7, () => hunt.on && s.snap("鬼の刃", me)));
        yield* play();
      },
      *"cliff.gate"(s, play) {
        yield* play();
        if (draw) mix = shuffle(s, draw, ["bream", "umbrella", "daikon", "odachi"]);
      },
    },
  },
];
