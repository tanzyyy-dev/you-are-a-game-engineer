// 仕上げ × MIX 3.5. The windows were left over from another job, and they were such nice windows.
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import { pointer, round, secs } from "./kit";

const me = { job: "finish", maker: "MIX" } as const;
const ASK = "姫が落ちていく。どうする？";
const ways = ["手をつかむ", "天気の話をする", "ひと晩、考える"];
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

export const finishMix: Gag[] = [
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
];
