// 屋敷 × VIVID 6. One great sword, it says here. It has drawn several very good things of that length.
import * as T from "three";
import { fixed } from "../camera";
import type { Script } from "../clock";
import type { Gag } from "../gag";
import { Sky } from "../sky";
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
/** Three of them, one above the other. `stick`: how far up something has gone through all three. */
export function moons(s: Stage, stick = -99) {
  const u = s.sky?.uniforms;
  if (!u) return;
  const { size, up } = ({ roof: { size: 0.072, up: -0.045 }, cell: { size: 0.07, up: 0 }, hall: { size: 0.075, up: 0.19 }, cliff: { size: 0.075, up: 0.06 }, valley: { size: 0.1, up: 0.05 } } as Record<string, { size: number; up: number }>)[s.place?.set ?? ""] ?? { size: 0.08, up: 0 };
  u.uSize.value = size;
  u.uMoon.value.add(V(0, up, 0)).normalize();
  u.uMoons.value.set(1, stick > -9 ? GAP : 2.02, stick);
}
const TIP = 4.5,
  /** On a stick they keep a little apart. */
  GAP = 2.34;
/** Meanwhile, above the roof. */
function* skewer(s: Stage): Script {
  const { ninja, princess: hime } = s.cast,
    here = s.room?.root,
    away = [...(here ? [here] : []), ...s.extras.children].filter((o) => o.visible),
    seen = [ninja.shown, hime.shown];
  if (s.eye.other) return;
  const night = new Sky(s.fx.noise, { moon: [0.02, 0.47, 0.9], size: 0.078, cloud: 0.36, zenith: 0x050c22, horizon: 0x2f4f86 }),
    u = night.uniforms,
    roof = eaves(),
    drift = () => void (u.uTime.value = s.time);
  u.uMoons.value.set(1, GAP, -99);
  for (const o of away) o.visible = false;
  ninja.shown = hime.shown = false;
  s.add(night.mesh, roof);
  s.each.add(drift);
  const { split } = s.lens;
  s.lens.split = 0;
  const back = borrow(s, fixed([0, 1.6, 0], [0.05, 5.6, 9.2], 47, { creep: [0, 0.05, 0.03] }));
  yield 0.5;
  // Out through the ridge, and it has not finished.
  s.sound.play("burst", 0.5, undefined, { rate: 1.3 });
  s.eye.kick(0.3);
  s.fx.splinters(V(0.03, 3.05, 6.3), 12, 0.7, 0x26304a);
  let from = -4.6;
  for (const [i, to] of [-1.7, 0.6, 2.9, TIP].entries()) {
    const a = from;
    yield* s.tween(i ? 0.13 : 0.2, (k) => (u.uMoons.value.z = a + (to - a) * k), "out");
    from = to;
    if (i === 3) break;
    s.sound.play("stick", 0.9, undefined, { rate: 0.75 + 0.14 * i, vary: 0 });
    s.sound.play("puni", 0.6, undefined, { rate: 0.8 + 0.12 * i, vary: 0 });
    s.eye.kick(0.12);
    yield 0.24;
  }
  yield 0.35;
  s.snap("月見団子", me);
  yield 0.95;
  back();
  s.each.delete(drift);
  night.free();
  roof.removeFromParent();
  for (const o of away) o.visible = true;
  [ninja.shown, hime.shown] = seen;
  s.lens.split = split;
}
/** All one can see of the house from out there. */
function eaves() {
  const p = new T.Shape();
  p.moveTo(-7, -4);
  p.lineTo(-7, 0.1);
  p.quadraticCurveTo(-3.4, 0.35, -1.5, 1.45);
  p.lineTo(-1.62, 1.72);
  p.quadraticCurveTo(-1.35, 1.78, -1.22, 1.55);
  p.lineTo(1.22, 1.55);
  p.quadraticCurveTo(1.35, 1.78, 1.62, 1.72);
  p.lineTo(1.5, 1.45);
  p.quadraticCurveTo(3.4, 0.35, 7, 0.1);
  p.lineTo(7, -4);
  const m = new T.Mesh(new T.ShapeGeometry(p, 10), new T.MeshBasicMaterial({ color: 0x070c1a }));
  m.position.set(0.02, 1.5, 6.4);
  m.rotation.y = Math.PI;
  return m;
}
let draw: ((n: Arm) => void) | undefined,
  mix: { stop(): void } | undefined;

export const houseVivid: Gag[] = [
  {
    ...me,
    size: 1,
    beats: {
      // It had been told that there was not enough moonlight.
      *"roof.set"(s) {
        moons(s);
      },
      *"cell.set"(s) {
        moons(s);
      },
      *"roof.moon"(s, play) {
        const { at, to, fov } = s.eye.shot,
          back = borrow(s, (q) => {
            q.at.copy(at);
            q.to.copy(to).add(V(0, 0.95, 0));
            q.fov = fov * 1.5;
          });
        // Clear of the roof, so that there can be no mistake about the number.
        s.sky?.uniforms.uMoon.value.add(V(0, 0.2, 0)).normalize();
        s.real.run(s.real.after(0.5, () => s.snap("月が、三つ", me)));
        yield* play();
        s.run(s.after(0.8, back));
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["stick", "puni"],
    beats: {
      // It had only been told that they were to be long.
      *"corridor.burst"(s, play) {
        yield* play();
        yield* skewer(s);
      },
      *"hall.set"(s) {
        moons(s, TIP);
      },
      *"cliff.set"(s) {
        moons(s, TIP);
      },
      *"valley.set"(s) {
        moons(s, TIP);
      },
    },
  },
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
