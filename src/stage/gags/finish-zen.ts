// 仕上げ × ZEN 108. The most beautiful moment of the film. It has only been checked four times.
import { face, fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { V } from "../acts/kit";
import { gothic } from "./kit";

const me = { job: "finish", maker: "ZEN" } as const;
const { sin, cos, PI } = Math;
type Row = [no: string, what: string, how: string, kind?: "no" | "ok" | "now"];
const rows: Row[] = [
  ["一回目", "着水の角度", "要検討"],
  ["二回目", "姫の覚悟", "要確認"],
  ["三回目", "風向き", "逆", "no"],
  ["四回目", "鬼のあくび", "合格", "ok"],
  ["五回目", "「念のため」", "実施中", "now"],
];
const line = ([no, what, how, kind]: Row) => `<p>${no}<span>${what}</span><b class="${kind ?? ""}">${how}</b></p>`;
/** The form it fills in. It has always filled in forms. */
function form(s: Stage) {
  const e = s.hud.panel("test", `<div class="form"><h4></h4></div>`),
    box = e.querySelector<HTMLElement>(".form")!,
    head = box.querySelector("h4")!;
  // It is not taken out until there is something to put in it.
  e.hidden = true;
  return {
    title(n: number) {
      e.hidden = false;
      head.textContent = `落下試験　${rows[n][0]}`;
    },
    add: (n: number) => box.insertAdjacentHTML("beforeend", line(rows[n])),
    /** On second thoughts. */
    pass() {
      const b = box.querySelector("p:last-child b")!;
      b.className = "ok";
      b.textContent = "合格";
    },
    gone: () => e.gone(),
  };
}
/** The same form, for the photograph. */
function sheet(g: CanvasRenderingContext2D, w: number, h: number) {
  const u = h / 100,
    W = 62 * u,
    H = 47 * u,
    x = w - W - 3 * u,
    y = 8 * u;
  g.fillStyle = "#07101ae0";
  g.fillRect(x, y, W, H);
  g.strokeStyle = "#6fd0ff";
  g.lineWidth = 0.4 * u;
  g.strokeRect(x, y, W, H);
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillStyle = "#7fd6ff";
  g.font = `800 ${5 * u}px ${gothic}`;
  g.fillText("落下試験　五回目", x + 3 * u, y + 5.6 * u);
  g.fillRect(x + 3 * u, y + 10 * u, W - 6 * u, 0.25 * u);
  rows.forEach(([no, what, how, kind], i) => {
    const Y = y + (14.6 + 7 * i) * u;
    g.textAlign = "left";
    g.font = `500 ${4 * u}px ${gothic}`;
    g.fillStyle = "#dff3ff";
    g.fillText(no, x + 3 * u, Y);
    g.fillText(what, x + 18 * u, Y);
    g.textAlign = "right";
    g.font = `700 ${4 * u}px ${gothic}`;
    g.fillStyle = kind === "no" ? "#ff7b62" : kind === "ok" ? "#7be0a4" : kind === "now" ? "#7fd6ff" : "#ffc35a";
    g.fillText(how, x + W - 3 * u, Y);
  });
}
const fists: Part = { li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8 };
const high: Part = { ...fists, y: 0.02, az: 0.2, bz: -0.2, bp: 0.6, pitch: -0.12, bend: -0.24, nod: 0.12, lo: 0.05, lu: 0.95, lf: -0.1, ro: 0.05, ru: 0.95, rf: -0.15 };
/** Cross-legged, chin in hand. */
const waiting: Part = { ...fists, y: -0.46, z: -0.05, ax: 0.12, az: 0.3, ay: 0.02, aw: 0.9, bx: 0.12, bz: 0.28, by: 0.02, bw: 0.9, bend: 0.16, nod: 0.12, tilt: 0.26, turn: -0.12, lo: 0.5, lu: -0.6, lf: 0.5, ro: 0.72, ru: -0.4, rf: 0.42 };

export const finishZen: Gag[] = [
  {
    ...me,
    size: 3,
    lead: true,
    outer: ["cliff.jump"],
    audio: ["say_f_yet", "refuse", "accept", "blip", "board"],
    beats: {
      *"cliff.jump"(s, play, { blade, hands, fall, back }) {
        const { ninja, princess: hime, oni } = s.cast,
          pair = [ninja, hime],
          paper = form(s),
          { sound } = s,
          // Some of them have not come to cut anybody down.
          armed = !s.gags.some((g) => g.job === "minds" && g.beats?.["cliff.jump"]);
        /** Both of them back on their marks, as though nothing had happened. */
        const again = () => {
          pair.forEach((a, i) => {
            a.up.set(0, 1, 0);
            a.put([i ? 0.42 : -0.42, 9.2], PI);
            for (const l of ["lean", "gust", "tired"]) a.layer(l, null, 99);
            a.look(oni);
          });
          ninja.play("ready", 0.01);
          hime.play("clutch", 0.01);
          ninja.feel("keen", 60);
          hime.feel({ ...looks.alert, brow: -0.2 }, 60);
          s.wind.set(0, 0, 0);
        };
        const charge = (z: number) => {
          if (!armed) return oni.put([0, 4.9], 0);
          oni.put([0, z], 0);
          oni.play(high, 0.01);
          oni.start([[0, z + 1.75]], { gait: "run", speed: 4.2, from: 4.2, acc: 12 });
          blade.both = 1;
          blade.lie.set(-0.1, 0.7, -0.75).normalize();
        };
        /** Stop everything. Something is to be written down. */
        const note = function* (n: number, hold: number, good = false): Script {
          const brake = s.slow(0.0004, 99);
          sound.haze(1);
          sound.play(good ? "accept" : "refuse", 0.8, undefined, { vary: 0, wet: 0 });
          paper.title(n);
          yield* s.pause(0.16);
          paper.add(n);
          sound.play("blip", 0.5, undefined, { vary: 0, wet: 0 });
          yield* s.pause(hold);
          sound.haze(0);
          brake.until = 0;
        };
        const side = () => s.eye.cut(fixed([-3.9, 0.62, 12.0], [0.05, 0.72, 8.3], 46, { creep: [0, -0.06, 0.04] }));

        // --- one: everything as ordered, up to a point
        charge(3.6);
        side();
        yield 0.5;
        const drag = s.slow(0.3, 1.2);
        fall();
        sound.play("gust", 0.7, undefined, { rate: 1.2 });
        yield 0.42;
        drag.until = 0;
        yield* note(0, 1.05);
        sound.play("whoosh", 0.8, undefined, { rate: 0.6 });
        yield* back(0.24);

        // --- two: one of them went
        again();
        charge(3.2);
        s.eye.cut(fixed([1.05, 0.92, 6.35], [-0.1, 0.8, 9.3], 38, { creep: [-0.03, 0, 0.04], blur: 0.06 }));
        yield 0.24;
        ninja.play({ ...poses.fall, lo: 0.9, lu: 0.35, lf: 0.35, ro: 0.55, ru: 0.6, rf: 0.2, nod: 0.1 }, 0.12);
        hime.play({ ...poses.stand, bend: 0.1, side: 0.1, ro: 0.85, ru: 0.0, rf: 0.35, lo: 0.1, lu: -0.05, lf: 0.6 }, 0.1);
        hime.look();
        hime.feel({ ...looks.calm, open: 1.0, mouth: 0, smile: -0.4, brow: 0.3, gx: 0, gy: 0 }, 30);
        yield* s.tween(0.3, (k) => {
          const a = 0.82 * k;
          ninja.up.set(0, cos(a), sin(a)).normalize();
          ninja.pos.set(-0.36, -0.03 * k, 9.2 + 0.24 * k);
        }, "out");
        sound.play("rope", 0.4, ninja.pos, { rate: 1.3 });
        yield 0.42;
        ninja.feel({ ...looks.alert, open: 1.15, mouth: 0.1 }, 30);
        hime.feel({ ...looks.calm, open: 1.0, mouth: 0, smile: -0.4, brow: 0.3, gx: 0.7 }, 12);
        yield 0.2;
        yield* note(1, 0.95);

        // --- three: the other way
        again();
        charge(2.2);
        s.eye.cut(fixed([-2.9, 0.5, 10.7], [0.2, 0.6, 8.3], 46, { creep: [0.02, 0, -0.04] }));
        s.wind.set(0, 1, -16);
        sound.play("gust", 1, undefined, { rate: 0.9 });
        yield 0.3;
        for (const a of pair) {
          a.play({ ...poses.fall, lo: 0.8, lu: 0.7, lf: 0.2, ro: 0.8, ru: 0.7, rf: 0.2, nod: -0.3 }, 0.1);
          a.feel({ ...looks.shut, squint: 1, mouth: 0.4, teeth: 1, wide: 1.2 }, 60);
          a.look();
        }
        yield* s.tween(0.36, (k) => {
          pair.forEach((a, i) => {
            const t = 1.42 * k * k;
            a.up.set(0, cos(t), -sin(t)).normalize();
            a.pos.set(i ? 0.42 : -0.42, 0.05 * sin(PI * k), 9.2 - 0.5 * k);
          });
        }, "line");
        sound.play("thud", 1, V(0, 0, 8), { rate: 1.1 });
        sound.play("board", 0.7, V(0, 0, 8), { rate: 1.2 });
        s.eye.kick(0.5);
        s.fx.dust(V(0, 0.05, 7.8), 14, { spread: 1.6, up: 0.4, alpha: 0.4, c: 0xaab2c0 });
        yield 0.3;
        yield* note(2, 0.95);

        // --- four: he has been running at them for some time now
        again();
        s.wind.set(0, 0, 0);
        oni.halt();
        oni.put([0, 4.6], 0);
        s.subject = oni;
        if (armed) {
          blade.both = 0;
          blade.lie.set(-0.75, -0.35, -0.3).normalize();
        }
        oni.play({ y: 0.02, bend: -0.24, nod: -0.16, tilt: 0.12, lo: 0.45, lu: 0.95, lf: 0.1, lb: -0.5, li: 0.2, lr: 0.2, ro: 0.55, ru: -0.5, rf: 0.1, ri: 1, rr: 1, ax: 0.05, bx: 0.05 }, 0.25);
        let yawn = 0;
        const gape = () => {
          oni.p.voice = yawn;
          oni.p.vowel = 1;
        };
        s.each.add(gape);
        s.eye.cut(face(oni, [0.45, -0.34, 2.6], 34, { yaw: 0, blur: 0.1, creep: [0, 0.02, -0.08], aim: [0, 0.04, 0] }));
        s.run(s.tween(0.7, (k) => (yawn = k)));
        sound.play("draught", 0.6, oni.pos, { rate: 0.55 });
        yield 1.15;
        yield* note(3, 0.95, true);
        s.run(s.tween(0.25, (k) => (yawn = 1 - k)));
        yield 0.3;
        s.each.delete(gape);
        oni.p.voice = 0;

        // --- five: to be on the safe side
        again();
        hands.k = hands.to = 0;
        oni.put([0.98, 6.1], PI + 0.3);
        oni.play(waiting, 0.01);
        // Whatever he has brought along, he sits down with it.
        oni.layer("sit", { y: -0.46, z: -0.05, pitch: 0, bend: 0.16, nod: 0.12 }, 99);
        if (armed) blade.held = blade.mesh.visible = false;
        oni.look();
        oni.feel({ ...looks.calm, open: 0.5, squint: 0.3 }, 60);
        const tired = (d: number) => (t: number): Part => ({ side: 0.03 * sin(t * 1.1 + d), bend: 0.12 + 0.02 * sin(t * 1.9 + d), nod: 0.05 });
        ninja.put([-0.06, 8.95], PI - 0.1);
        hime.put([-0.74, 8.8], PI + 0.1);
        ninja.play({ ...poses.stand, bend: 0.12 }, 0.01);
        hime.play({ ...poses.demure }, 0.01);
        ninja.layer("tired", tired(0), 60);
        hime.layer("tired", tired(1.4), 60);
        ninja.feel({ ...looks.calm, open: 0.62, squint: 0.35, brow: 0.2, tilt: -0.5, smile: -0.4, wet: 0.2 }, 60);
        hime.feel({ ...looks.calm, open: 0.55, squint: 0.4, brow: -0.1, smile: -0.5 }, 60);
        for (const a of pair) a.look([0.6, 1.2, 5.4], 0.4);
        s.subject = ninja;
        sound.level(0.25, 0.6);
        paper.title(4);
        paper.add(4);
        s.eye.cut(fixed([-0.45, 1.3, 2.35], [-0.3, 0.98, 7.0], 41, { creep: [0.02, 0, 0.05], blur: 0.03 }));
        yield 1.5;
        // One of his legs has gone to sleep.
        oni.play({ ...waiting, tilt: -0.24, turn: 0.1, ro: 0.5, ru: -0.6, rf: 0.5, lo: 0.72, lu: -0.4, lf: 0.42 }, 0.3);
        yield 0.7;
        s.run(s.after(0.5, () => s.snap("落下試験　五回目", me, sheet)));
        yield* s.speak("f_yet", 0.35);
        hime.look(ninja, 0.6);
        ninja.look(hime, 0.6);
        yield 0.7;
        paper.title(4);
        paper.pass();
        sound.play("accept", 0.9, undefined, { vary: 0, wet: 0 });
        oni.look([-0.4, 1.2, 9]);
        ninja.look([0.6, 1.2, 5.4], 0.4);
        hime.look([0.6, 1.2, 5.4], 0.4);
        yield 0.75;
        paper.gone();

        // Once more, then, with feeling.
        oni.layer("sit", null, 99);
        if (armed) blade.held = blade.mesh.visible = true;
        oni.look();
        s.subject = oni;
        sound.level(0.9, 0.1);
        sound.cue("blade", { now: true });
        again();
        s.link(ninja, "L", hime, "R").k = 1;
        yield* play();
      },
    },
  },
];
