// 仕上げ × MIX 3.5. The windows were left over from another job, and they were such nice windows.
import * as T from "three";
import { looks } from "../face";
import type { Gag } from "../gag";
import { ease, poses } from "../moves";
import type { Stage } from "../stage";
import { V } from "../acts/kit";
import { pointer, round, secs, shower } from "./kit";

const me = { job: "finish", maker: "MIX" } as const;
const ASK = "姫が落ちていく。どうする？";
const ways = ["手をつかむ", "天気の話をする", "ひと晩、考える"];
/** The pill in the corner, for the photograph. */
export const badge = (g: CanvasRenderingContext2D, w: number, h: number, what: string, points: string) => {
  const u = h / 100,
    W = 62 * u,
    H = 12 * u,
    x = w - W - 4 * u,
    y = 8 * u;
  g.beginPath();
  g.roundRect(x, y, W, H, H / 2);
  g.fillStyle = "#fff4f8f2";
  g.fill();
  g.lineWidth = 0.8 * u;
  g.strokeStyle = "#ff9dbf";
  g.stroke();
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.font = `800 ${5 * u}px ${round}`;
  g.fillStyle = "#ff5f93";
  g.fillText("♥", x + 4 * u, y + H / 2 + 0.3 * u);
  g.fillStyle = "#8a2e52";
  g.fillText(what, x + 10.5 * u, y + H / 2 + 0.3 * u);
  g.textAlign = "right";
  g.fillStyle = "#ff3d7f";
  g.fillText(points, x + W - 4 * u, y + H / 2 + 0.3 * u);
};
/** The same window, for the photograph. */
const window_ = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const u = h / 100;
  g.fillStyle = "#2a0c1c55";
  g.fillRect(0, 0, w, h);
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = `800 ${3.6 * u}px ${round}`;
  g.lineWidth = u;
  g.strokeStyle = "#5a1a36";
  g.strokeText(ASK, w / 2, h * 0.5);
  g.fillStyle = "#fff";
  g.fillText(ASK, w / 2, h * 0.5);
  ways.forEach((t, i) => {
    const on = i === 1,
      y = h * (0.61 + 0.105 * i),
      W = 52 * u,
      H = 7.8 * u;
    g.beginPath();
    g.roundRect(w / 2 - W / 2, y - H / 2, W, H, H / 2);
    g.fillStyle = on ? "#ff5f93f2" : "#fff4f8e6";
    g.fill();
    g.lineWidth = 0.6 * u;
    g.strokeStyle = on ? "#fff" : "#ff9dbf";
    g.stroke();
    g.font = `800 ${4 * u}px ${round}`;
    g.fillStyle = on ? "#fff" : "#8a2e52";
    g.fillText(t, w / 2, y + 0.2 * u);
  });
};

const heart = `<svg viewBox="0 0 32 30"><path d="M16 28C5 20 1 14.500 1 9c0-4.500 3.300-8 7.600-8C12 1 14.600 3 16 5.600 17.400 3 20 1 23.400 1 27.700 1 31 4.500 31 9c0 5.500-4 11-15 19z" fill="#ff5f93" stroke="#fff" stroke-width="2.200"/></svg>`;
/** Somebody is keeping count of how it is going between them. */
export function fond(s: Stage, whose: string, points: string, fill: [from: number, to: number], hold = 1.9, side: "right" | "left" = "right") {
  const e = s.hud.panel(`fond ${side}`, `<div class="pill">${heart}<b>${s.hud.put(whose)}の好感度</b><u>${points}</u><i><s></s></i></div>`),
    bar = e.querySelector<HTMLElement>("s")!;
  bar.style.width = `${fill[0]}%`;
  s.sound.play("sparkle", 0.32, undefined, { rate: 1.5, vary: 0, wet: 0.1 });
  s.real.run(
    (function* () {
      yield 0.18;
      bar.style.width = `${fill[1]}%`;
      yield hold;
      e.classList.add("away");
      yield 0.3;
      e.gone();
    })(),
  );
  return e;
}
/** The film it is counting for, and how far it has got. */
let film: Stage | undefined,
  told = 0;
const sweet = (s: Stage) => {
  film = s;
};

export const finishMix: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["sparkle"],
    // Every time she opens her mouth. What she says with it does not come into it.
    dub(line, who) {
      if (who === "princess" && film && line !== "x_weather") {
        const from = Math.min(95, told * 5);
        told++;
        fond(film, "姫", "＋5", [from, Math.min(100, from + 5)]);
      }
      return undefined;
    },
    beats: {
      *"roof.set"(s) {
        told = 0;
        sweet(s);
      },
      *"cell.set"(s) {
        told = 0;
        sweet(s);
      },
      *"cell.late"(s, play) {
        s.run(s.after(1.3, () => s.snap("姫の好感度", me, (g, w, h) => badge(g, w, h, "姫の好感度", "＋5"))));
        yield* play();
      },
      ...Object.fromEntries(["corridor", "deadend", "shaft", "hall", "cliff", "valley"].map((set) => [`${set}.set`, function* (s: Stage) {
        sweet(s);
      }])),
    },
  },
  {
    ...me,
    size: 2,
    lead: true,
    audio: ["blip", "accept", "sparkle", "say_x_weather"],
    beats: {
      // His hand is a finger's breadth from hers. This is an important moment in any relationship.
      *"shaft.fall"(s, play) {
        yield* play();
        const { ninja, princess: hime } = s.cast;
        yield 0.24;
        const y = -1.6,
          still = () => {
            hime.pos.set(0, y - 0.24, 5.32);
            hime.up.set(0, 0.86, -0.5).normalize();
            ninja.pos.set(0, y + 0.24, 5.36);
            ninja.up.set(0, 0.86, 0.5).normalize();
          };
        s.each.add(still);
        still();
        ninja.yaw = Math.PI - 0.4;
        hime.yaw = 0.62;
        hime.play({ ...poses.fall, lo: 0.1, lu: 0.35, lf: 0.94, li: 0, lr: 0, lh: 0, ro: 0.8, ru: 0.6, rf: -0.1, nod: -0.05, bend: -0.12 }, 0.01);
        ninja.play({ ...poses.fall, ro: 0.1, ru: -0.05, rf: 0.98, ri: 0, rr: 0, rh: 0, lo: 0.8, lu: 0.7, lf: -0.2, nod: 0.05, bend: -0.12 }, 0.01);
        ninja.p.snap();
        hime.p.snap();
        s.eye.cut((q) => {
          q.at.set(2.35, y + 1.25, 4.9);
          q.to.set(0, y + 0.16, 5.38);
          q.fov = 58;
          q.roll = -0.1;
        });
        yield 0.13;
        const brake = s.slow(0.0004, 99);
        s.sound.haze(0.85);
        s.sound.play("sparkle", 0.7, undefined, { vary: 0, wet: 0.2 });
        // Time has stopped, but not for eyes. (They are told to hurry, since nothing else will.)
        const FAST = 2.4e4,
          eyes = (gy: number, o = {}) => hime.feel({ ...looks.alert, open: 1.15, mouth: 0.2, gy, gx: 0.15, ...o }, FAST);
        eyes(0.1);
        ninja.feel({ ...looks.alert, mouth: 0.05, wet: 0.4 }, FAST);
        yield* s.pause(0.35);
        const e = s.hud.panel("choice", `<div class="list"><h4>${ASK}</h4>${ways.map((w, i) => `<p><i>${"ABC"[i]}</i>${w}</p>`).join("")}</div>`),
          rows = [...e.querySelectorAll("p")],
          hand = pointer(e);
        hand.at(86, 96);
        const over = (i: number) => {
          hand.to(rows[i], 0.86, 0.62);
          s.real.run(
            s.real.after(0.3, () => {
              rows.forEach((r, j) => r.classList.toggle("on", i === j));
              s.sound.play("blip", 0.45, undefined, { vary: 0, wet: 0, rate: 1 + 0.06 * (2 - i) });
            }),
          );
        };
        yield* s.pause(0.75);
        over(0);
        yield* s.pause(0.2);
        eyes(-0.25);
        yield* s.pause(0.9);
        // Wait. There is more.
        over(1);
        yield* s.pause(0.25);
        eyes(-0.5, { brow: 0.3 });
        yield* s.pause(0.85);
        over(2);
        yield* s.pause(0.3);
        eyes(-0.8, { open: 1.35, iris: 0.7, mouth: 0.35, brow: 0.8 });
        ninja.feel({ ...looks.calm, open: 0.7, brow: 0.3, gx: 0.4, gy: 0.3 }, FAST);
        yield* s.pause(1.15);
        over(1);
        yield* s.pause(0.3);
        eyes(-0.5, { open: 0.8, squint: 0.4, slant: 0.7, brow: -0.6, tilt: 0.7, mouth: 0.1 });
        yield* s.pause(0.55);
        s.snap("姫が落ちていく。どうする？", me, window_);
        s.say("x_weather", hime);
        hime.feel({ ...looks.roar, mouth: 0.4, gy: -0.1, gx: 0 }, FAST);
        yield* s.pause(0.7);
        ninja.feel({ ...looks.alert, open: 1.25, iris: 0.7 }, FAST);
        yield* s.pause(secs("x_weather") - 0.7);
        over(0);
        yield* s.pause(0.62);
        hand.press();
        s.sound.play("accept", 0.9, undefined, { vary: 0, wet: 0 });
        yield* s.pause(0.42);
        e.gone();
        s.sound.haze(0);
        ninja.feel({ ...looks.roar, mouth: 0.6 }, FAST);
        brake.until = 0;
        s.each.delete(still);
      },
    },
  },
  {
    ...me,
    size: 3,
    audio: ["sparkle", "accept"],
    stock: (s) => [s.props.many("rose", 1).root],
    beats: {
      // Steel on steel, their eyes a foot apart. It is a kind of closeness.
      *"hall.parry"(s, play) {
        fond(s, "鬼", "＋20", [18, 46], 1.5);
        s.run(s.after(0.22, () => s.snap("鬼の好感度", me, (g, w, h) => badge(g, w, h, "鬼の好感度", "＋20"))));
        yield* play();
      },
      *"hall.empty"(s, play) {
        fond(s, "鬼", "＋40", [46, 88], 1.3);
        s.cast.oni.feel({ ...looks.soft, blush: 1 }, 4);
        yield* play();
      },
      // The line is about there being no way out. It rather depends on how one says it.
      *"cliff.end"(s, play) {
        const { oni } = s.cast,
          n = 30,
          many = s.props.many("rose", n),
          at = V(),
          q = new T.Quaternion(),
          e = new T.Euler(),
          size = V();
        s.add(many.root);
        const spots = Array.from({ length: n }, (_, i) => {
          const a = i * 2.39996,
            r = 0.72 + 1.0 * Math.sqrt(i / n);
          return { x: Math.cos(a) * r * 1.25, y: Math.sin(a) * r * 0.86, z: -0.75 - 0.25 * (i % 3), size: 0.62 + 0.34 * ((i * 7) % 5) * 0.25, spin: i * 1.3, from: 0.5 + 0.035 * i };
        });
        const born = s.time,
          fade = { k: 1 },
          head = V();
        const bloom = () => {
          oni.p.where("head", head, 0, 0.1, 0);
          spots.forEach((o, i) => {
            const k = Math.min(1, Math.max(0, (s.time - born - o.from) / 0.45));
            q.setFromEuler(e.set(0, 0.0, o.spin + 0.08 * Math.sin(s.time * 1.4 + i)));
            many.put(i, at.set(oni.pos.x + o.x, Math.max(0.3, head.y - 0.12 + o.y), oni.pos.z + o.z), q, size.setScalar(o.size * ease.over(k) * fade.k + 1e-4));
          });
        };
        s.each.add(bloom);
        s.run(
          (function* () {
            yield 0.5;
            s.sound.play("sparkle", 0.6, undefined, { rate: 0.8, vary: 0 });
            shower(s, V(0.3, 2.6, 3.4), 40, { size: [0.075, 0.055], colours: [0xe23a5c, 0xf08fae, 0xb3122e], spread: [2.2, 1.2, 1.6], fall: [0.3, 0.55] });
            oni.feel({ ...looks.soft, blush: 1, open: 0.75 }, 5);
            for (let i = 0; i < 26; i++) {
              s.fx.sparks.emit(V(oni.pos.x + 2.4 * (Math.random() - 0.5), 1 + 1.6 * Math.random(), oni.pos.z + 0.4), V(0, 0.12, 0), { life: 0.9, w: 0.02, len: 0.02, power: 2.6, c: 0xffd9ec, fall: 0 });
              yield 0.1;
            }
          })(),
        );
        s.run(s.after(2.75, () => s.snap("もう、逃げられぬぞ。", me)));
        yield* play();
        fond(s, "鬼", "MAX", [88, 100], 1.4, "left");
        const note = s.hud.panel("route", "<b>鬼ルート</b>に、入りました");
        s.sound.play("accept", 0.5, undefined, { rate: 1.2, vary: 0, wet: 0.1 });
        yield 1.55;
        note.gone();
        yield* s.tween(0.3, (k) => (fade.k = 1 - k), "in");
        s.each.delete(bloom);
        many.free();
      },
    },
  },
];
