// 仕上げ × ZEN 108. The most beautiful moment of the film. It has only been checked four times.
import { Euler } from "three";
import { face, fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { V } from "../acts/kit";
import { gothic, pointer } from "./kit";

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

type Leaf = [no: string, title: string, body: string];
const manual: Leaf[] = [
  ["1", "小石とは", "小石（こいし）とは、小さい石のことである。大きいものは、石という。どこからが大きいかについては、四十一頁から八十八頁までを見よ。"],
  ["2", "小石の心得", "一、投げる前に、よく見る。<br>一、投げる前に、よく考える。<br>一、考えたことを、よく考える。"],
];
/** One of them. */
const pebble = `<svg viewBox="0 0 120 84"><ellipse cx="62" cy="70" rx="44" ry="7" fill="#0003"/><path d="M20 56c-4-16 9-37 32-42 22-5 46 7 49 25 3 17-12 28-38 29-23 1-39 0-43-12z" fill="#9aa0a6" stroke="#4b5157" stroke-width="3"/><path d="M34 40c5-9 14-15 25-16" fill="none" stroke="#fff9" stroke-width="5" stroke-linecap="round"/><g stroke="#c0392b" stroke-width="1.600" fill="none"><path d="M20 10v66M101 10v66M24 14h74"/><path d="M24 14l6-3v6zM98 14l-6-3v6z" fill="#c0392b"/></g></svg>`;
/** A page of it, for the photograph. */
const page = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const u = h / 100,
    W = 92 * u,
    H = 62 * u,
    x = (w - W) / 2,
    y = 12 * u;
  g.fillStyle = "#f7f4ea";
  g.fillRect(x, y, W, H);
  g.fillStyle = "#2b5d8a";
  g.fillRect(x, y, W, 10 * u);
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillStyle = "#fff";
  g.font = `800 ${5 * u}px ${gothic}`;
  g.fillText("はじめての小石", x + 4 * u, y + 5.2 * u);
  g.textAlign = "right";
  g.fillText("1／120頁", x + W - 4 * u, y + 5.2 * u);
  g.textAlign = "left";
  g.fillStyle = "#1d2228";
  g.font = `900 ${10 * u}px ${gothic}`;
  g.fillText("小石とは", x + 6 * u, y + 21 * u);
  g.font = `500 ${5.4 * u}px ${gothic}`;
  ["小石（こいし）とは、", "小さい石のことである。", "大きいものは、石という。"].forEach((t, i) => g.fillText(t, x + 6 * u, y + (34 + 9 * i) * u));
};
const thought = (text: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  const u = h / 100;
  g.font = `700 ${6 * u}px ${gothic}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#07101ae0";
  g.fillRect(w / 2 - 38 * u, 78 * u, 76 * u, 12 * u);
  g.fillStyle = "#dff3ff";
  g.fillText(text, w / 2, 84.4 * u);
};

export const finishZen: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["blip", "refuse", "accept", "attention"],
    beats: {
      // He has picked up a tool. It is as well to be sure that he knows how to use it.
      *"corridor.stone"(s, play) {
        yield* play();
        const brake = s.slow(0.0004, 99),
          { sound } = s,
          leaf = ([, title, body]: Leaf) => `<h4>${title}</h4><div class="two">${pebble}<p>${body}</p></div>`,
          e = s.hud.panel("manual", `<div class="book"><div class="top"><b>はじめての小石</b><span><i>1</i>／120頁</span></div><div class="leaf">${leaf(manual[0])}</div><div class="keys"><u class="skip">とばす</u><u class="next">次へ ▶</u></div></div>`),
          q = (x: string) => e.querySelector<HTMLElement>(x)!,
          click = (n: string, rate = 1) => sound.play(n, 0.6, undefined, { vary: 0, wet: 0, rate });
        sound.haze(1);
        click("attention", 1.2);
        const hand = pointer(q(".book"));
        hand.at(82, 118);
        yield* s.pause(1.5);
        s.snap("小石とは（1／120頁）", me, page);
        hand.to(q(".next"));
        yield* s.pause(0.65);
        hand.press();
        click("blip");
        q(".leaf").innerHTML = leaf(manual[1]);
        q(".top i").textContent = "2";
        yield* s.pause(1.35);
        // On the whole, he feels, he has the idea.
        hand.to(q(".skip"));
        yield* s.pause(0.7);
        hand.press();
        click("refuse");
        const ask = document.createElement("div");
        ask.className = "sure";
        ask.innerHTML = `<b>本当に、とばしますか？</b><small>（1／40頁）</small><div><u class="yes">とばす</u><u>考える</u></div>`;
        q(".book").append(ask);
        yield* s.pause(0.95);
        hand.to(q(".yes"));
        yield* s.pause(0.6);
        hand.press();
        click("accept");
        yield* s.pause(0.3);
        e.gone();
        sound.haze(0);
        brake.until = 0;
      },
    },
  },
  {
    ...me,
    size: 2,
    outer: ["corridor.burst"],
    audio: ["blip", "accept", "puni"],
    beats: {
      // It would like to go over it once more before anything irreversible happens.
      *"corridor.burst"(s, play, { trap }) {
        const { spots, poles } = trap,
          { sound } = s,
          brake = s.slow(0.0004, 99),
          note = s.hud.panel("think", `<div><i></i><span>考えています……</span></div>`),
          say = (t: string) => (note.querySelector("span")!.textContent = t);
        sound.haze(1);
        sound.level(0, 0.1);
        yield* s.pause(1.1);
        // One of them comes to see what is keeping it.
        const near = 4,
          p = V(),
          q = spots[near].q.clone(),
          one = V(1, 1, 1);
        /** How far out of the floor, and which way it is bending over to see. */
        const peep = (up: number, lean: number, turn = 0) => {
          q.setFromEuler(new Euler(0.4 * lean, turn, lean));
          p.set(0, up - 2.04, 0).applyQuaternion(q).add(V(0.235, 0, 10.98));
          poles.put(near, p, q, one);
        };
        sound.play("wood", 0.4, p, { rate: 1.4 });
        yield* s.real.tween(0.4, (k) => peep(1.02 * k, 0), "over");
        yield* s.pause(0.35);
        say("考えなおしています……");
        sound.play("blip", 0.3, undefined, { vary: 0, wet: 0 });
        yield* s.real.tween(0.3, (k) => peep(1.02, 0.2 * k, 0.9 * k));
        yield* s.pause(0.4);
        s.snap("考えています……", me, thought("考えています……"));
        yield* s.real.tween(0.42, (k) => peep(1.02, 0.2 - 0.42 * k, 0.9 - 1.9 * k));
        yield* s.pause(0.45);
        // Not yet, apparently. It says nothing, and goes.
        yield* s.real.tween(0.22, (k) => peep(1.02 + 0.05 * k, -0.22 * (1 - k), k - 1));
        yield* s.real.tween(0.3, (k) => peep(1.07 * (1 - k) - 0.02, 0), "in");
        sound.play("puni", 0.25, p, { rate: 1.5 });
        yield* s.pause(0.7);
        note.classList.add("done");
        say("考えが、まとまりました。");
        sound.play("accept", 0.7, undefined, { vary: 0, wet: 0 });
        yield* s.pause(0.85);
        note.gone();
        sound.haze(0);
        sound.level(0.25, 0.05);
        brake.until = 0;
        yield* play();
      },
    },
  },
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
