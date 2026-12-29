// Getting along the road without leaving it.
import type { Script } from "../clock";
import type { Stage } from "../stage";
import { lerp } from "../acts/kit";
import type { Hop } from "../acts/mount";

const { sin } = Math;
/** Not everything hops. Some of it proceeds. */
export function proceed(s: Stage, hop: Hop, o: { sway: number; bob: number; pace: number; start?: () => void }) {
  const { toad } = hop,
    b = toad.p.beast!,
    leap = hop.leap.bind(hop);
  let told = 0;
  hop.leap = function* (to: number, high: number, time: number, rest = 0.2): Script {
    // Except at the very end, for the moon's sake.
    if (high > 10) return yield* leap(to, high, time, rest);
    const from = hop.at;
    b.speed = 7;
    Object.assign(b.want, { sink: 0.1, fly: 0, spread: 0, pitch: 0 });
    o.start?.();
    yield* s.tween(
      rest + time,
      (k) => {
        hop.at = lerp(from, to, k);
        hop.air = 0;
        toad.yaw = hop.way(hop.at, toad.pos) + 0.1 * o.sway * sin(s.time * o.pace);
        toad.pos.y += o.bob * (1 + sin(s.time * o.pace * 1.7));
        b.want.roll = 0.09 * o.sway * sin(s.time * o.pace + 1);
        // The grass lies down for it all the same.
        if (s.time - told > 0.4) hop.landed?.(toad.pos, 0.32), (told = s.time);
      },
      "line",
    );
  };
}
