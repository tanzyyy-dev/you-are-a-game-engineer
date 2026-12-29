// 動き × RUSH 2 Flash. The princess will be in the next version. This is where she is going to be.
import * as T from "three";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { V } from "../acts/kit";
import { gothic, print, samples, slab } from "./kit";

const me = { job: "moves", maker: "RUSH" } as const;
const W = 0.68,
  H = 1.46,
  NAME = "姫（仮）";
/** Grey, the right size, and labelled, which is more than some placeholders can say. */
function placeholder(s: Stage) {
  const map = s.paint("princess-tbd", 544, 1168, (g) => {
    const w = 544,
      h = 1168;
    g.fillStyle = "#c4c9ce";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#a3abb3";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, h);
    g.moveTo(w, 0);
    g.lineTo(0, h);
    g.stroke();
    g.strokeStyle = "#5d666f";
    g.lineWidth = 18;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#c4c9ce";
    g.fillRect(34, 190, w - 68, 190);
    g.fillStyle = "#20262c";
    g.font = `900 132px ${gothic}`;
    g.fillText(NAME, w / 2 + 6, 288, w - 60);
    g.fillStyle = "#c4c9ce";
    g.fillRect(64, 520, w - 128, 330);
    g.fillStyle = "#39424b";
    g.font = `700 42px ${gothic}`;
    [["高さ", "1.46 m"], ["顔", "次の版で"], ["手足", "次の版で"], ["声", "入りました"]].forEach(([a, b], i) => {
      g.textAlign = "left";
      g.fillText(a, 92, 572 + i * 74);
      g.textAlign = "right";
      g.fillText(b, w - 92, 572 + i * 74);
    });
    g.textAlign = "center";
    g.font = `500 31px ${gothic}`;
    g.fillStyle = "#6b747d";
    g.fillText("hime_最終_最新2.png", w / 2, 1096);
  });
  const g = new T.Group();
  g.add(slab(s.matter({ color: 0x8d959d, roughness: 0.7 }), [W, H, 0.034], [0, H / 2, 0]));
  for (const side of [1, -1]) {
    const face = print(s, map, W, H, 0.24, { roughness: 0.62 });
    face.position.set(0, H / 2, 0.018 * side);
    face.rotation.y = side > 0 ? 0 : Math.PI;
    g.add(face);
  }
  return g;
}
let board: T.Group | undefined;
/** Stand it where she would have stood. It has to be done again in every room. */
function stand(s: Stage) {
  const { princess: hime } = s.cast;
  for (const m of hime.p.meshes) m.visible = false;
  board = placeholder(s);
  board.position.copy(hime.p.rest.hips).negate();
  hime.p.bones.hips.add(board);
  s.hud.words["姫"] = NAME;
  // It walks, in its way.
  const step = hime.onStep;
  hime.onStep = (left, force) => {
    step?.(left, force * 0.4);
    s.sound.play("board", 0.16 * force, hime.pos, { rate: 2.4, vary: 0.15 });
  };
  return board;
}

export const movesRush: Gag[] = [
  {
    ...me,
    size: 3,
    lead: true,
    outer: ["cliff.jump"],
    words: { "姫、無事に里へ": "姫（仮）、無事に里へ" },
    audio: ["board"],
    stock: (s) => samples(s),
    beats: {
      // The heroine falls. There had been no time to do the falling.
      *"shaft.slip"(s, play) {
        yield* play();
        stand(s).rotation.y = -1.05;
      },
      *"shaft.catch"(s, play) {
        if (board) board.rotation.y = 0.78;
        s.real.run(s.real.after(0.75, () => s.snap("離しません！", me)));
        yield* play();
        // He has noticed. He does not let go.
        s.slow(0.05, 0.9);
        s.cast.ninja.feel({ ...looks.alert, open: 1.1, mouth: 0.1, brow: 0.5 }, 260);
        yield* s.pause(0.8);
      },
      *"shaft.carry"(s, play) {
        if (board) board.rotation.y = 0;
        yield* play();
      },
      *"hall.set"(s) {
        stand(s);
      },
      *"cliff.set"(s) {
        stand(s);
      },
      *"valley.set"(s) {
        stand(s);
      },
      // It has believed in him all along. It says so on the box, or would, in the next version.
      *"cliff.always"(s, play) {
        const { ninja, princess: hime } = s.cast;
        s.run(s.after(1.0, () => s.snap("とうに、信じておる。", me)));
        yield* play();
        if (!board) return;
        yield 0.5;
        const b = board,
          f = V(Math.sin(hime.yaw), 0, Math.cos(hime.yaw));
        s.sound.play("gust", 0.8, hime.pos, { rate: 1.1 });
        s.wind.copy(f).multiplyScalar(7);
        yield* s.tween(0.5, (k) => (b.rotation.x = 0.07 * Math.sin(k * 9) * k), "line");
        // Whoever was behind it is in the picture now.
        ninja.shown = true;
        ninja.put(hime.pos.clone().addScaledVector(f, -0.62).add(V(f.z * 0.06, 0, -f.x * 0.06)), hime.yaw);
        ninja.play("stand", 0.01);
        ninja.look();
        ninja.feel({ ...looks.calm, open: 0.95 }, 60);
        yield* s.tween(0.42, (k) => (b.rotation.x = (Math.PI / 2 - 0.02) * k), "in");
        s.sound.play("board", 1, hime.pos, { vary: 0 });
        s.eye.kick(0.25);
        s.fx.dust(hime.pos.clone().addScaledVector(f, 0.7), 10, { spread: 1, up: 0.4, alpha: 0.3 });
        s.wind.set(0, 0, 0);
        yield 0.55;
        ninja.look(hime.pos.clone().addScaledVector(f, 0.9));
        yield 0.75;
        ninja.look();
        ninja.feel({ ...looks.calm, open: 0.8, wet: 0.7, tilt: -0.4, brow: 0.2 }, 6);
        yield 1.0;
      },
      // Somebody has picked it up.
      *"cliff.jump"(s, play) {
        if (board) board.rotation.x = 0;
        yield* play();
      },
    },
  },
];
