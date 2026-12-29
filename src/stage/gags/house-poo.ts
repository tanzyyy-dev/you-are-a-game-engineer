// 屋敷 × POO 1.8. The whole house has been furnished from one natural material. It is very well made.
import type * as T from "three";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { clip, ease, poses } from "../moves";
import type { Stage } from "../stage";
import { R, V } from "../acts/kit";
import { borrow, gothic, print, prune, samples, slab } from "./kit";

const me = { job: "house", maker: "POO" } as const;
const TIP = 2.04;
let fish: T.Object3D | undefined;
/** Whose water is about to be let out. */
let tank: Stage | undefined;
/** With one's skirts gathered. */
const tight = { ...poses.stand, lo: 0.8, lu: 0.1, lf: 0.1, ro: 0.8, ru: 0.1, rf: 0.1, bend: 0.1, nod: 0.25 };
export const housePoo: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["puni", "sparkle"],
    stock: (s) => [s.props.make("goldcoil")],
    beats: {
      // It keeps fire away just as well as a fish does, and has more spring in it.
      *"roof.set"(s) {
        prune(s, [-0.75, 0.05, 27.6], [0.75, 2.2, 30.6], "gold");
        fish = s.props.make("goldcoil");
        fish.position.set(0, 0.02, 28.95);
        fish.scale.setScalar(0.86);
        fish.rotation.y = 0.6;
        s.add(fish);
      },
      *"roof.dash"(s, play) {
        yield* play();
        const { ninja } = s.cast,
          coil = fish;
        if (!coil) return;
        s.run(
          (function* () {
            yield () => ninja.pos.z > 24.4;
            // From the far side of it, where the moon is on it and he is on his way.
            const back = borrow(s, fixed([1.75, 0.62, 31.6], [-0.05, 0.86, 28.4], 42, { creep: [-0.1, 0.03, 0] }));
            s.sound.play("sparkle", 0.5, coil.position, { rate: 1.1 });
            s.fx.flash(coil.position.clone().add(V(0.6, 1.1, 0.9)), 0xffe2a0, 2.6, 6);
            yield () => ninja.pos.z > 26.6;
            s.snap("屋根の守り神", me);
            yield () => ninja.pos.z > 28.7;
            s.run(s.after(0.3, back));
            // It gives, and it gives back.
            s.sound.play("puni", 0.9, coil.position, { rate: 0.7, vary: 0 });
            yield* s.tween(0.7, (k) => {
              const a = 0.34 * Math.exp(-k * 4) * Math.cos(k * 26);
              coil.scale.set(0.86 * (1 + a * 0.6), 0.86 * (1 - a), 0.86 * (1 + a * 0.6));
            }, "line");
          })(),
        );
      },
    },
  },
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
  {
    ...me,
    size: 3,
    audio: ["flush", "puni"],
    stock: (s) => [s.props.make("coil"), ...samples(s)],
    sounds: {
      // The gate has been connected to the mains.
      lever: (play, gain, at, o) => {
        play("lever", gain, at, o);
        if (!tank) return;
        const s = tank;
        tank = undefined;
        play("flush", 1, at, { vary: 0 });
        s.run(s.after(0.42, () => s.snap("大", me)));
      },
    },
    beats: {
      *"shaft.set"() {
        tank = undefined;
      },
      // One plank across a bottomless pit; and halfway along it, somebody has been.
      *"shaft.step"(s, play) {
        const { ninja, princess: hime } = s.cast,
          heap = s.props.make("coil"),
          at = V(0, 0, 3.34),
          back = borrow(s, fixed([2.35, 0.92, 3.62], [-0.1, 0.62, 3.2], 50, { creep: [-0.04, 0, 0], blur: 0.05 }));
        heap.scale.setScalar(0.2);
        heap.position.copy(at);
        heap.rotation.y = 0.9;
        s.add(heap);
        yield () => ninja.pos.z > 2.72;
        ninja.halt();
        hime.unfollow();
        hime.halt();
        ninja.look(at);
        hime.look(at);
        ninja.feel({ ...looks.calm, open: 0.8, brow: 0.2, mouth: 0 }, 9);
        hime.feel({ ...looks.alert, mouth: 0.05, brow: 0.5 }, 9);
        yield 1.05;
        ninja.look();
        yield 0.35;
        const over = clip([[0, { ...tight, ay: 0.2, az: 0.2, bz: -0.16 }], [0.22, { ...tight, ay: 0.2, by: 0.14, az: 0.2, bz: -0.12 }], [0.42, { ...tight, by: 0.18, az: 0.06, bz: 0.02 }], [0.6, tight]]);
        yield* ninja.leap([0, 3.82], 0.12, 0.6, over);
        s.sound.play("wood", 0.3, ninja.pos);
        ninja.play("stand", 0.2);
        // Not a word about it.
        ninja.layer("back", { twist: 0.5, turn: 1.0 }, 7);
        yield 0.55;
        s.run(
          (function* () {
            yield 1.7;
            ninja.layer("back", null, 8);
            ninja.start([[0, 6.35]], { gait: "sneak", speed: 1.12 });
            hime.look();
            yield* hime.leap([0, 3.9], 0.16, 0.62, over);
            hime.play("stand", 0.2);
            s.sound.play("wood", 0.25, hime.pos, { rate: 1.2 });
            back();
            hime.follow(ninja, 1.05, 0, "tiptoe", 1.7);
          })(),
        );
        yield* play();
      },
      // Two ways to pull it. He has a good eye.
      *"hall.lever"(s, play, { pivot }) {
        const plate = (word: string, x: number, y: number) => {
          const map = s.paint("lever-" + word, 256, 256, (g) => {
            g.fillStyle = "#f4f1e8";
            g.fillRect(0, 0, 256, 256);
            g.strokeStyle = "#2a5d8f";
            g.lineWidth = 12;
            g.strokeRect(16, 16, 224, 224);
            g.fillStyle = "#1c1814";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.font = `900 158px ${gothic}`;
            g.fillText(word, 128, 138);
          });
          const face = print(s, map, 0.34, 0.34, 0.35),
            back = slab(s.matter({ color: 0xd8d2c2, roughness: 0.5 }), [0.36, 0.36, 0.03], [x, y, pivot.z - 0.05]);
          face.position.set(x, y, pivot.z - 0.07);
          face.rotation.y = Math.PI;
          s.add(face, back);
        };
        plate("大", pivot.x - 0.62, pivot.y + 0.62);
        plate("小", pivot.x + 0.62, pivot.y - 0.5);
        tank = s;
        yield* play();
      },
    },
  },
];
