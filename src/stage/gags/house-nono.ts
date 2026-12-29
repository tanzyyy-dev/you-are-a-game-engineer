// 屋敷 × NONO 2. It could not, in good conscience, help with traps. It has helped with signs.
import * as T from "three";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import { ease } from "../moves";
import type { Stage } from "../stage";
import { V } from "../acts/kit";
import { print, samples, slab } from "./kit";

const me = { job: "house", maker: "NONO" } as const;
const TIP = 2.04;
/** The sort of sign one finds beside a wet floor. Both sides, for the visitors' convenience. */
function notice(s: Stage, name: string, words: string[], small: string, art: (g: CanvasRenderingContext2D) => void) {
  const map = s.paint(name, 1024, 720, (g) => {
    g.fillStyle = "#f3c21b";
    g.fillRect(0, 0, 1024, 720);
    g.fillStyle = "#17130f";
    g.fillRect(0, 0, 1024, 118);
    g.fillStyle = "#f3c21b";
    for (let i = -2; i < 14; i++) {
      g.beginPath();
      g.moveTo(i * 90, 118);
      g.lineTo(i * 90 + 45, 118);
      g.lineTo(i * 90 + 95, 0);
      g.lineTo(i * 90 + 50, 0);
      g.fill();
    }
    g.fillStyle = "#17130f";
    g.font = `900 92px "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif`;
    g.textBaseline = "middle";
    words.forEach((w, i) => g.fillText(w, 408, 390 + (i - (words.length - 1) / 2) * 126));
    g.font = `700 42px "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif`;
    g.fillText(small, 408, 640);
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = "#17130f";
    g.lineWidth = 34;
    art(g);
  });
  const board = new T.Group(),
    wood = s.matter({ color: 0x6b4526, roughness: 0.8 });
  board.add(slab(wood, [0.06, 1.05, 0.06], [0, 0.52, 0]), slab(wood, [0.98, 0.7, 0.035], [0, 0.98, 0]), slab(wood, [1.12, 0.05, 0.2], [0, 1.36, 0]));
  for (const side of [1, -1]) {
    const face = print(s, map, 0.92, 0.646);
    face.position.set(0, 0.98, 0.032 * side);
    face.rotation.y = side > 0 ? 0 : Math.PI;
    board.add(face);
  }
  return board;
}
/** Somebody made of a few strokes. */
const person = (g: CanvasRenderingContext2D, x: number, y: number) => {
  g.beginPath();
  g.arc(x, y - 62, 40, 0, 7);
  g.fill();
  g.beginPath();
  for (const [a, b] of [[[0, 0], [0, 130]], [[0, 130], [-60, 240]], [[0, 130], [68, 236]], [[-104, -30], [0, 32]], [[0, 32], [106, -30]]]) {
    g.moveTo(x + a[0], y + a[1]);
    g.lineTo(x + b[0], y + b[1]);
  }
  g.stroke();
};
export const spearSign = (s: Stage) =>
  notice(s, "sign-floor", ["この先、", "床から竹槍が", "出ます"], "足もとに、ご注意ください。", (g) => {
    person(g, 200, 300);
    g.fillStyle = "#c8321e";
    for (const [x, h] of [[70, 560], [205, 500], [338, 560]]) {
      g.beginPath();
      g.moveTo(x - 24, 690);
      g.lineTo(x - 24, h + 60);
      g.lineTo(x + 22, h);
      g.lineTo(x + 24, 690);
      g.closePath();
      g.fill();
    }
  });
const wallSign = (s: Stage) =>
  notice(s, "sign-wall", ["この壁、", "回ります"], "ごゆっくり、お押しください。", (g) => {
    person(g, 200, 330);
    g.strokeStyle = "#c8321e";
    g.lineWidth = 26;
    for (const a of [0, Math.PI]) {
      g.beginPath();
      g.ellipse(200, 420, 158, 212, 0, a + 0.35, a + 2.4);
      g.stroke();
      const x = 200 + Math.cos(a + 2.4) * 158,
        y = 420 + Math.sin(a + 2.4) * 212;
      g.fillStyle = "#c8321e";
      g.beginPath();
      g.arc(x, y, 30, 0, 7);
      g.fill();
    }
  });

export const houseNono: Gag[] = [
  {
    ...me,
    size: 2,
    lead: true,
    props: { spear: "spearball" },
    audio: ["puni"],
    stock: (s) => samples(s),
    beats: {
      // It says so. In writing. He has not noticed.
      *"corridor.set"(s) {
        const b = spearSign(s);
        b.position.set(0.93, 0, 10.95);
        b.rotation.y = -0.22;
        b.scale.setScalar(0.84);
        s.add(b);
      },
      *"corridor.wait"(s, play) {
        yield* play();
        const { ninja, princess: hime } = s.cast;
        s.hud.film(true);
        s.eye.cut(fixed([0.5, 1.0, 13.3], [0.42, 0.84, 10.2], 37, { creep: [-0.03, 0, -0.06], blur: 0.06 }));
        ninja.play("halt", 0.05);
        ninja.feel("keen", 40);
        ninja.look([0, 0, 12.4]);
        hime.play("demure", 0.1);
        hime.feel({ ...looks.calm, open: 0.95, brow: 0.3, smile: -0.1 }, 30);
        hime.look([0.9, 0.9, 11.2]);
        yield 1.25;
        hime.feel({ ...looks.calm, open: 0.62, squint: 0.35, brow: 0.15, tilt: -0.2, smile: -0.35 }, 7);
        hime.look(ninja);
        yield 1.0;
        s.snap("この先、床から竹槍が出ます", me);
        yield 0.35;
      },
      *"corridor.nose"(s, _play, { trap }) {
        const { ninja } = s.cast,
          one = trap.spots.at(-1),
          end = trap.spots.length - 1,
          last = s.props.make("spearball");
        s.eye.cut(fixed([1.2, 1.0, 10.5], [-0.2, 0.98, 10.18], 40, { creep: [-0.05, 0, 0], blur: 0.2 }));
        ninja.play({ ...poses.frozen, nod: 0 }, 0.08);
        ninja.look([-0.13, 1.0, 12.4]);
        yield 0.55;
        const n = ninja.p.where("head", V(), 0, 0.2, 0.36);
        Object.assign(one, { h: n.y + 0.055, q: new T.Quaternion() });
        // Up from the floor a little in front of him, then over, until it touches.
        const from = s.time,
          lean = { k: 0, v: 0 };
        s.add(last);
        s.each.add((dt) => {
          const a = s.time - from,
            k = Math.min(1, a / 0.055),
            to = a < 0.1 ? 0 : 1;
          lean.v += ((to - lean.k) * 260 - lean.v * 9) * dt;
          lean.k += lean.v * dt;
          const z = n.z + 0.078 + 0.1 * (1 - Math.min(1.12, lean.k));
          last.position.set(one.x, one.h - TIP - (1 - ease.out(k)) * one.h, z);
          // Where it meets him it gives a little.
          const press = Math.max(0, lean.k - 0.85);
          last.scale.set(1 + press * 0.25, 1, 1 - press * 0.35);
          trap.poles.put(end, V(), one.q, V());
        });
        s.fx.splinters(V(one.x, 0.01, n.z + 0.15), 8, 1.15, 0xc0905c);
        s.sound.play("spears", 0.6, ninja.pos, { rate: 1.35 });
        ninja.feel({ ...looks.shock, open: 0, squint: 0.8, mouth: 0, wide: 0.7, smile: -0.4, round: 0, pale: 0.6 }, 60); // he has shut his eyes
        ninja.play({ ...poses.frozen, z: -0.03, bend: -0.16 }, 0.03);
        yield 0.16;
        s.sound.play("puni", 1, ninja.pos, { vary: 0, wet: 0.1 });
        s.hud.press("ぷに", [44, 26]);
        s.eye.kick(0.12);
        yield 0.75;
        // Then one of them.
        ninja.feel({ ...looks.calm, open: 0.9, wink: 0.9, squint: 0.2, brow: 0.5, tilt: -0.3, mouth: 0, smile: -0.1, round: 0 }, 9);
        yield 0.55;
        ninja.feel({ ...looks.calm, open: 0.95, brow: 0.5, tilt: -0.3, mouth: 0.04, smile: -0.2, round: 0.3 }, 12);
        s.snap("ぷに", me);
        yield 0.75;
      },
    },
  },
  {
    ...me,
    size: 3,
    stock: (s) => samples(s),
    beats: {
      // The secret door has a sign of its own.
      *"deadend.set"(s) {
        const b = wallSign(s);
        b.position.set(0.86, 0, 8.45);
        b.rotation.y = -0.3;
        b.scale.setScalar(0.72);
        s.add(b);
      },
    },
  },
];
