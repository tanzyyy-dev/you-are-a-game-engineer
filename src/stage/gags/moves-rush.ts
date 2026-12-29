// 動き × RUSH 2 Flash. The princess will be in the next version. This is where she is going to be.
import * as T from "three";
import { fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Gait } from "../moves";
import { pose, type Part } from "../puppet";
import type { Stage } from "../stage";
import { lantern, V } from "../acts/kit";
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

/** How everybody stands before anybody has moved them. */
const plain: Part = {
  x: 0, y: 0, z: 0, pitch: 0, bend: 0, nod: 0, tilt: 0, turn: 0, side: 0, twist: 0, roll: 0,
  ax: 0, ay: 0, az: 0, ap: 0, aw: 0, bx: 0, by: 0, bz: 0, bp: 0, bw: 0,
  spin: 0, lo: 1, lu: 0, lf: 0, lb: 0, le: 0, li: 0, lr: 0, lh: 0, ro: 1, ru: 0, rf: 0, rb: 0, re: 0, ri: 0, rr: 0, rh: 0,
};
const glide: Gait = { period: 1, length: 2, at: () => pose(plain) };

/** One arm, straight out in front, as if somebody had asked who wants an ice. */
const out: Part = { lo: 0.02, lu: 0.02, lf: 1, lb: 0, le: 0, li: 0.15, lr: 0.2, lh: 0, lt: 0 };
function* dangling(s: Stage): Script {
  // It may hang there. The rooms have lighting of their own.
  const { torch } = s.fx;
  lantern(s, s.cast.ninja, "L", 0);
  s.fx.torch = torch;
}

export const movesRush: Gag[] = [
  {
    ...me,
    size: 1,
    beats: {
      // The run is on the list. In the meantime he gets there.
      *"roof.dash"(s, play) {
        yield* play();
        const { ninja } = s.cast,
          step = ninja.onStep;
        ninja.gait = glide;
        ninja.layer("plain", plain, 99);
        ninja.onStep = undefined;
        ninja.feel({ ...looks.calm, open: 1 }, 60);
        let last = ninja.pos.z;
        const joint = () => {
          // Nothing of him touches the tiles that would make a sound, except all of him.
          if (ninja.pos.z - last < 0.62 || ninja.pos.y > 0.4) return;
          last = ninja.pos.z;
          s.sound.play("tile", 0.2, ninja.pos, { rate: 1.7, vary: 0.05 });
        };
        s.each.add(joint);
        s.run(
          (function* () {
            yield () => ninja.pos.z > 14.4;
            s.snap("疾走（仮）", me);
            yield () => ninja.pos.y > 1;
            s.each.delete(joint);
            ninja.onStep = step;
          })(),
        );
      },
      // And over the moon, in the same position, so that everybody can see it.
      *"roof.moon"(s, play) {
        const { ninja } = s.cast;
        ninja.layer("plain", plain, 99);
        ninja.turn(Math.atan2(0.27, -0.92), 200);
        yield* play();
      },
    },
  },
  {
    ...me,
    size: 2,
    beats: {
      // Everything about him has been made to look like a wall. One arm is still on the list.
      *"hide.still"(s, play) {
        s.cast.ninja.layer("arm", out, 14);
        // It has to come through the cloth, and he has short arms.
        s.cast.ninja.p.bones.armL.scale.setScalar(1.6);
        yield* play();
      },
      // At last, somewhere to put it.
      *"hide.leave"(s, play, { lamp }) {
        const { guard, ninja } = s.cast,
          hook = ninja.p.where("handL", V());
        s.eye.cut(fixed([1.22, 1.16, 23.55], [-0.28, 0.84, 25.45], 37, { creep: [-0.03, 0, 0.05], blur: 0.06 }));
        guard.start([[0.24, hook.z + 0.2]], { gait: "amble", speed: 0.9, face: -Math.PI / 2 });
        guard.look(hook);
        guard.feel({ ...looks.calm, open: 0.95, brow: 0.5, mouth: 0.05 }, 9);
        yield () => !guard.moving;
        yield 0.35;
        guard.layer("lamp", { lo: 0.04, lu: 0.12, lf: 1, li: 0.9, lr: 0.9, lh: 0.6, bend: 0.14 }, 9);
        yield 0.5;
        lamp.free();
        lantern(s, ninja, "L", 0.85);
        s.sound.play("stick", 0.5, hook, { rate: 1.3 });
        guard.layer("lamp", { lo: 0.3, lu: -0.3, lf: 0.5, li: 0.2, lr: 0.2, lh: 0 }, 9);
        ninja.layer("arm", { ...out, lu: -0.05 }, 20);
        yield 0.3;
        // It holds. What a good wall.
        guard.feel({ ...looks.soft, open: 0, happy: 0.7, smile: 0.9 }, 9);
        guard.layer("good", (t) => ({ nod: 0.2 * Math.max(0, Math.sin(t * 7)) }), 14);
        s.snap("提灯掛け", me);
        yield 0.8;
        guard.layer("good", null, 9);
        guard.look();
        yield* play();
      },
      *"hide.alarm"(s, play) {
        s.cast.ninja.layer("arm", null, 9);
        s.cast.ninja.p.bones.armL.scale.setScalar(1);
        yield* play();
      },
      // He never does find the time to take it off.
      ...Object.fromEntries(["deadend", "shaft", "hall", "cliff", "valley"].map((n) => [`${n}.set`, dangling])),
    },
  },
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
