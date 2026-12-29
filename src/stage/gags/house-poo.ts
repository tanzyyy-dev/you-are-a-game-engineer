// 屋敷 × POO 1.8. The whole house has been furnished from one natural material. It is very well made.
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { ease, poses } from "../moves";
import { R, V } from "../acts/kit";

const me = { job: "house", maker: "POO" } as const;
const TIP = 2.04;
export const housePoo: Gag[] = [
  {
    ...me,
    size: 2,
    lead: true,
    // One on the point of every spear. Nobody ever mentions it.
    props: { spear: "spearcoil" },
    audio: ["steam", "puni"],
    beats: {
      *"corridor.nose"(s, _play, { trap }) {
        const { ninja } = s.cast,
          one = trap.spots.at(-1),
          end = trap.spots.length - 1,
          last = s.props.make("spearcoil1");
        s.eye.cut(fixed([1.3, 0.92, 10.62], [-0.2, 0.98, 10.36], 45, { creep: [-0.05, 0, 0], blur: 0.16 }));
        ninja.play({ ...poses.frozen, nod: 0 }, 0.08);
        ninja.look([-0.13, 1.0, 12.4]);
        const nose = () => ninja.p.where("head", V(), 0, 0.2, 0.36);
        yield 0.55;
        // It comes up level with his nose, with what it carries a hand's breadth away.
        const n = nose();
        Object.assign(one, { z: n.z + 0.19, h: n.y - 0.055 });
        const from = s.time;
        last.quaternion.copy(one.q);
        s.add(last);
        s.each.add(() => {
          const a = s.time - from,
            k = Math.min(1, a / 0.055);
          last.position.set(one.x, one.h - TIP - (1 - ease.out(k)) * one.h + (a > 0.055 ? Math.exp(-a * 7) * Math.sin(a * 62) * 0.03 : 0), one.z);
          trap.poles.put(end, V(), one.q, V());
        });
        s.fx.splinters(V(one.x, 0.01, one.z), 8, 1.15, 0xc0905c);
        s.sound.play("spears", 0.7, ninja.pos, { rate: 1.35 });
        s.hit(0.05, 0.55);
        ninja.play({ ...poses.frozen, z: -0.03, bend: -0.16 }, 0.03);
        ninja.feel({ ...looks.shock, open: 1.3, iris: 0.5, mouth: 0, wide: 0.7, smile: -0.2, round: 0, pale: 0.6 }, 60);
        // Freshly made.
        s.run(
          (function* () {
            for (let i = 0; i < 60; i++) {
              s.fx.smoke.emit(V(one.x + R(-0.05, 0.05), one.h + 0.14, one.z + R(-0.05, 0.05)), V(R(-0.03, 0.03), R(0.18, 0.28), R(-0.03, 0.03)), { life: R(1.4, 2.2), size: 0.03, grow: 0.13, alpha: 0.42, rise: 0.1, drag: 0.5, c: 0xf4ead8 });
              yield 0.07;
            }
          })(),
        );
        yield 0.75;
        s.sound.play("steam", 0.5, ninja.pos);
        // He holds his breath.
        ninja.feel({ ...looks.strain, open: 1.05, iris: 0.6, squint: 0.3, teeth: 0, mouth: 0, smile: -0.5, wet: 0.7, pale: 0.9 }, 5);
        ninja.play({ ...poses.frozen, z: -0.045, bend: -0.24, nod: 0.05 }, 0.3);
        yield 0.75;
        s.snap("穂先", me);
        yield 0.85;
      },
    },
  },
];
