// 屋敷 × WILD Free. Where the plans said bamboo, it has put something of about the same length.
import * as T from "three";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { ease, poses } from "../moves";
import { damp, R, V } from "../acts/kit";

const me = { job: "house", maker: "WILD" } as const;
const TIP = 2.04,
  Y = V(0, 1, 0);
export const houseWild: Gag[] = [
  {
    ...me,
    size: 2,
    lead: true,
    props: { spear: "eel" },
    soft: ["spear"],
    audio: ["puni", "pop"],
    stock: (s) => [s.props.field("eel", 1).root, s.props.field("eel2", 1).root],
    beats: {
      *"corridor.burst"(s, play, { trap }) {
        const { spots, poles } = trap,
          end = spots.length - 1,
          striped = s.props.field("eel2", 12),
          rare = new Map<number, number>();
        s.add(striped.root);
        // Like the real ones they all face the same way. A few cannot help looking round.
        spots.forEach((o: { q: T.Quaternion }, i: number) => {
          const curious = i === end || Math.random() < 0.3;
          o.q.setFromEuler(new T.Euler(R(-0.06, 0.06), curious ? Math.PI + R(-0.3, 0.3) : 0.35 + R(-0.35, 0.35), R(-0.06, 0.06)));
          if (i !== end && i % 6 === 2 && rare.size < 12) rare.set(i, rare.size);
        });
        const low = { k: 0, to: 0, gaze: 0 }, // how far they have gone back down, and whether they have found something to look at
          none = V(),
          at = V(),
          full = V(1, 1, 1),
          q = new T.Quaternion(),
          turn = new T.Quaternion();
        let t = -1;
        s.each.add((dt) => {
          if (t < 0) return;
          t += dt;
          for (const f of [poles, striped]) {
            f.uniforms.uTime.value = s.time * 1.5;
            f.uniforms.uGust.value.set(0.2 * Math.sin(s.time * 0.9), 0.16 * Math.sin(s.time * 0.63 + 1));
          }
          low.k = damp(low.k, low.to, low.to ? 26 : 3.2, dt);
          spots.forEach((o: { x: number; z: number; t: number; h: number; q: T.Quaternion }, i: number) => {
            const a = t - o.t;
            if (a < 0) return;
            const k = ease.out(Math.min(1, a / 0.055)),
              bob = 0.022 * Math.sin(s.time * 2.3 + i * 1.7) + 0.05 * Math.exp(-a * 5) * Math.sin(a * 30);
            at.set(o.x, o.h * k * (1 - low.k) - TIP - low.k * 0.05 + bob * (1 - low.k), o.z);
            q.copy(o.q);
            if (low.gaze) q.slerp(turn.setFromAxisAngle(Y, 0.1 * Math.sin(i)), low.gaze);
            const j = rare.get(i);
            poles.put(i, at, q, j === undefined ? full : none);
            if (j !== undefined) striped.put(j, at, q, full);
          });
        });
        trap.eels = low;
        s.run(
          (function* () {
            yield;
            t = 0;
          })(),
        );
        yield* play();
      },
      *"corridor.nose"(s, _play, { trap }) {
        const { ninja } = s.cast,
          one = trap.spots.at(-1);
        s.eye.cut(fixed([1.2, 1.02, 10.4], [-0.16, 0.99, 10.16], 40, { creep: [-0.05, 0, 0], blur: 0.2 }));
        ninja.play({ ...poses.frozen, nod: 0 }, 0.08);
        ninja.look([-0.13, 1.0, 12.4]);
        yield 0.55;
        const n = ninja.p.where("head", V(), 0, 0.2, 0.36);
        one.h = n.y + 0.03;
        trap.last(n.z + 0.27);
        s.sound.play("spears", 0.55, ninja.pos, { rate: 1.5 });
        s.sound.play("pop", 0.7, ninja.pos, { rate: 0.8 });
        s.hit(0.05, 0.5);
        ninja.play({ ...poses.frozen, z: -0.03, bend: -0.16 }, 0.03);
        ninja.feel({ ...looks.shock, open: 1.3, iris: 0.5, mouth: 0, wide: 0.7, smile: -0.2, round: 0, pale: 0.5 }, 60);
        yield 0.8;
        // It puts its head on one side. So does he.
        const q0 = one.q.clone(),
          q1 = new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI, 0.16));
        yield* s.tween(0.35, (k) => one.q.slerpQuaternions(q0, q1, k));
        yield 0.3;
        ninja.play({ ...poses.frozen, z: -0.03, bend: -0.12, tilt: 0.34 }, 0.12);
        ninja.feel({ ...looks.calm, open: 1.1, iris: 0.85, brow: 0.5, mouth: 0.02, smile: 0, round: 0.3 }, 9);
        yield 0.6;
        s.snap("見つめ合う", me);
        yield 0.1;
        const z = one.z;
        s.run(s.tween(0.16, (k) => (one.z = z - 0.125 * k), "out"));
        yield 0.12;
        s.sound.play("puni", 0.9, ninja.pos, { rate: 1.5, wet: 0.1 });
        ninja.feel({ ...looks.shock, open: 1.3, iris: 0.7, mouth: 0.1, round: 1, wide: 0.6, blush: 1, pale: 0 }, 60);
        yield 0.2;
        yield* s.tween(0.3, (k) => (one.z = z - 0.125 * (1 - k)));
        yield 0.45;
      },
      // She screams. That is quite enough for a garden eel.
      *"corridor.cross"(s, play, { trap }) {
        const { ninja } = s.cast,
          low = trap.eels;
        const shy = low && s.run(
          (function* () {
            yield () => ninja.pos.y > 1.5;
            yield 0.1;
            low.to = 1;
            s.sound.play("pop", 0.6, V(0, 0.5, 13), { rate: 0.6 });
            for (const o of trap.spots) if (Math.random() < 0.4) s.fx.dust(V(o.x, 0.02, o.z), 1, { size: 0.05, alpha: 0.3, spread: 0.2 });
            yield () => ninja.pos.y < 0.2;
            low.gaze = 1;
            yield 0.35;
            low.to = 0;
          })(),
        );
        yield* play();
        s.stop(shy || undefined);
      },
    },
  },
];
