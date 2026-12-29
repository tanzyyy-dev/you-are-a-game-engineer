// 仕上げ × MORE 9. There was all that empty space on the screen.
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { loom, raised, seat } from "../acts/hall";
import { V } from "../acts/kit";
import { gothic, pointer, secs } from "./kit";

const me = { job: "finish", maker: "MORE" } as const;
let house: HTMLCanvasElement | undefined,
  strip: { gone(): void } | undefined;
/** The strip, for the photograph. */
const band = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const u = h / 100,
    H = 15 * u,
    y = h - H - 2 * u;
  g.fillStyle = "#ffe94a";
  g.fillRect(0, y, w, H);
  g.fillStyle = "#e0261c";
  g.fillRect(0, y, 33 * u, H);
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = `900 ${5.2 * u}px ${gothic}`;
  g.fillStyle = "#fff";
  g.fillText("訳あり物件", 16.5 * u, y + H / 2);
  g.textAlign = "left";
  g.fillStyle = "#1c1512";
  g.font = `900 ${7 * u}px ${gothic}`;
  g.fillText("からくり屋敷", 36 * u, y + H / 2, w - 90 * u);
  g.textAlign = "right";
  g.font = `900 ${4.6 * u}px ${gothic}`;
  g.fillText("即入居可（鬼つき）", w - 3 * u, y + H / 2, 48 * u);
};
/** What is to let, with nobody trespassing on it. */
function survey(s: Stage) {
  const { ninja, princess: hime } = s.cast,
    away = [ninja.root, hime.root, ...s.scene.children.filter((o) => o.userData.side)],
    was = away.map((o) => o.visible);
  for (const o of away) o.visible = false;
  s.snap("castle", me);
  s.draw();
  away.forEach((o, i) => (o.visible = was[i]));
  house = s.stills.find((p) => p.name === "castle")?.picture;
  s.stills = s.stills.filter((p) => p.name !== "castle");
}
/** The bill for being out of breath, for the photograph. */
const tired = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const u = h / 100,
    W = 74 * u,
    H = 34 * u,
    x = w / 2 - W / 2,
    y = 9 * u;
  g.fillStyle = "#17120ff0";
  g.beginPath();
  g.roundRect(x, y, W, H, 2.4 * u);
  g.fill();
  g.strokeStyle = "#e0b050";
  g.lineWidth = 0.6 * u;
  g.stroke();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.font = `800 ${5 * u}px ${gothic}`;
  g.fillText("体力が、なくなりました", w / 2, y + 9.5 * u);
  g.fillStyle = "#ffd36a";
  g.font = `900 ${8 * u}px ${gothic}`;
  g.fillText("回復まで 4分59秒", w / 2, y + 22.5 * u);
};
export const finishMore: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["blip", "refuse"],
    beats: {
      // Along the bottom, where nobody had put anything yet. It can be closed. In principle.
      *"cell.fish"(s, play) {
        yield* play();
        const e = s.hud.panel("strip", `<div class="tape"><em>訳あり物件</em><b>からくり屋敷</b><span>即入居可<small>（鬼つき）</small></span><u>詳しく見る</u><i>×</i></div>`),
          shut = e.querySelector("i")!,
          tape = e.querySelector(".tape")!,
          hand = pointer(e);
        strip = e;
        hand.at(70, 60);
        s.sound.play("blip", 0.4, undefined, { vary: 0, wet: 0 });
        s.run(s.after(1.1, () => s.snap("訳あり物件", me, band)));
        s.real.run(
          (function* () {
            yield 2.2;
            for (const [x, y, wait] of [[-0.4, 1.5, 0.75], [1.9, 0.6, 0.6], [0.3, 2.1, 0.5]] as const) {
              hand.to(shut, x, y);
              yield wait;
              hand.press();
              s.sound.play("refuse", 0.3, undefined, { vary: 0, wet: 0, rate: 1.3 });
              // Not quite.
              tape.classList.toggle("more");
              yield 0.35;
            }
            // It has been taken for interest.
            hand.to(tape.querySelector("u")!, 0.6, 0.7);
            yield 0.7;
            hand.press();
            s.sound.play("blip", 0.5, undefined, { vary: 0, wet: 0 });
            tape.classList.add("thanks");
            tape.querySelector("span")!.innerHTML = "ご興味、ありがとうございます";
            yield 2.6;
            e.gone();
          })(),
        );
      },
      *"cell.late"(_s, play) {
        strip?.gone();
        yield* play();
      },
    },
  },
  {
    ...me,
    size: 2,
    lead: true,
    audio: ["say_a_ad", "say_a_small", "attention", "blip"],
    beats: {
      // The house, photographed on the way in.
      *"roof.title"(s, play) {
        survey(s);
        yield* play();
      },
      // The pebble has come to rest. Not a sound.
      *"corridor.hush"(s) {
        // Somebody in a hurry may have come in another way.
        if (!house) survey(s);
        const { hud, sound } = s,
          brake = s.slow(0.02, 60),
          // It has the good manners to wait for its own sentence to end.
          long = 0.95 + secs("a_ad") + 0.12 + secs("a_small") + 0.7;
        const e = hud.panel(
          "ad",
          `<div class="sheet"><div class="cut">値下げ</div>
            <div class="text"><div class="walk">駅まで駕籠で三日</div><div class="name">からくり屋敷</div><div class="now">即入居可<small>（鬼つき）</small></div>
            <table><tr><td>床</td><td>呼吸します</td></tr><tr><td>壁</td><td>回ります</td></tr><tr><td>敷金・礼金</td><td>姫ひとり</td></tr><tr><td>前の住人</td><td>まだ、おります</td></tr></table></div>
            <div class="visit">いますぐ内見する ▶</div><div class="shut">×</div></div>
          <div class="next">広告のあと、竹槍が続きます。　あと <b>${Math.ceil(long)}</b> 秒</div>`,
        );
        const c = document.createElement("canvas");
        [c.width, c.height] = [480, 500];
        if (house) c.getContext("2d")!.drawImage(house, 130, 0, 480, 500, 0, 0, 480, 500);
        e.querySelector(".sheet")!.prepend(c);
        const left = e.querySelector(".next b")!,
          from = s.real.time,
          clock = s.real.run(
            (function* () {
              for (;;) {
                left.textContent = String(Math.max(1, Math.ceil(from + long - s.real.time)));
                yield 0.1;
              }
            })(),
          );
        sound.haze(1);
        sound.play("attention", 0.9, undefined, { vary: 0, wet: 0 });
        yield* s.pause(0.95);
        yield* s.speak("a_ad", 0.12);
        s.snap("広告", me, (g, w, h) => poster(g, w, h));
        yield* s.speak("a_small", 0);
        s.hud.say(null);
        yield* s.pause(from + long - s.real.time);
        s.real.stop(clock);
        sound.play("blip", 0.7, undefined, { vary: 0, wet: 0 });
        sound.haze(0);
        e.gone();
        brake.until = 0;
        // Where were we.
        yield 0.5;
      },
    },
  },
  {
    ...me,
    size: 3,
    audio: ["say_a_tired", "say_a_wait", "bell", "accept", "refuse", "blip"],
    beats: {
      // Fifteen feet to go. There is a bar for that sort of thing.
      *"hall.run"(s, play, { blade }) {
        const { ninja, princess: hime, oni } = s.cast,
          { hud, sound } = s;
        hud.film(false);
        s.subject = ninja;
        const gauge = hud.panel("stamina", `<b>体力</b><i><s></s></i>`),
          bar = gauge.querySelector<HTMLElement>("s")!;
        oni.shown = false;
        for (const a of [ninja, hime]) (s.unlink(a), a.unfollow(), a.look());
        ninja.put([0.36, 15.6], 0);
        hime.put([-0.42, 15.4], 0);
        ninja.start([[-0.12, 18.3]], { gait: "dash", speed: 3.2, from: 3.2 });
        hime.start([[-0.92, 18.1]], { gait: "patter", speed: 3.2, from: 3.2 });
        s.eye.cut(fixed([0.3, 0.86, 21.9], [0.3, 1.0, 17.4], 46, { creep: [0, 0, -0.05] }));
        s.run(s.tween(1.35, (k) => (bar.style.width = `${34 * (1 - k)}%`), "line"));
        for (let i = 0; i < 3; i++) s.run(s.after(0.5 + 0.3 * i, () => sound.play("blip", 0.35, undefined, { rate: 1.6, vary: 0, wet: 0 })));
        yield 0.75;
        // The legs go first.
        for (const a of [ninja, hime]) a.layer("spent", (t) => ({ bend: 0.3 * Math.min(1, t * 1.6), nod: 0.1, y: -0.09 * Math.min(1, t * 1.6), lu: -0.5, ru: -0.5, lf: 0.2, rf: 0.2 }), 6);
        ninja.feel({ ...looks.strain, wet: 1, mouth: 0.6 }, 9);
        hime.feel({ ...looks.strain, wet: 1, mouth: 0.7 }, 9);
        yield 0.6;
        sound.level(0, 0.12);
        sound.play("refuse", 0.7, undefined, { vary: 0, wet: 0, rate: 0.7 });
        const sit = { y: -0.37, z: -0.02, pitch: -0.12, bend: 0.12, ax: 0.07, bx: 0.08, az: 0.38, bz: 0.34, ap: -0.9, bp: -0.95, aw: 0.2, bw: 0.25, lo: 0.6, lu: -0.8, lf: -0.1, li: 0, lr: 0.2, ro: 0.6, ru: -0.8, rf: -0.1, ri: 0, rr: 0.2 };
        for (const a of [ninja, hime]) {
          a.halt();
          a.layer("spent", (t) => ({ squash: 0.03 * Math.sin(t * 9), nod: 0.24 + 0.1 * Math.sin(t * 9) }), 20);
          a.play(sit, 0.08);
          s.run(s.after(0.12, () => sound.play("thud", 0.5, a.pos, { rate: 1.3 })));
        }
        s.fx.dust(V(0, 0.05, 18.2), 10, { spread: 1.2, alpha: 0.3 });
        yield 0.3;
        let left = 299;
        const say = () => `${Math.floor(left / 60)}分${String(left % 60).padStart(2, "0")}秒`,
          card = hud.panel("tired", `<div class="card"><h4>体力が、なくなりました</h4><p>回復まで <b>${say()}</b></p><div class="ways"><span>百両で、いま回復</span><span class="on">待つ</span></div></div>`),
          num = card.querySelector("b")!,
          hand = pointer(card);
        hand.at(70, 82);
        const clock = s.real.run(
          (function* () {
            for (;;) {
              yield 1;
              left--;
              num.textContent = say();
            }
          })(),
        );
        s.run(s.after(0.9, () => s.snap("体力が、なくなりました", me, tired)));
        // Here he comes. This is it.
        oni.shown = true;
        oni.put([0.9, 12.6], 0);
        blade.both = 1;
        oni.play({ ...loom, bend: 0.2 }, 0.01);
        blade.lie.set(-0.5, 0.8, -0.2).normalize();
        oni.start([[1.25, 17.0]], { gait: "stomp", speed: 2.4, from: 2, face: 0 });
        const told = s.say("a_tired");
        yield 1.1;
        hand.to(card.querySelector("span")!, 0.5, 0.6);
        yield 0.7;
        hand.to(card.querySelector("span.on")!, 0.5, 0.6);
        yield Math.max(0.1, told - 1.8);
        oni.play({ ...raised, y: 0, ay: 0, by: 0, az: 0.14, bz: -0.1, ap: 0, bp: 0 }, 0.12);
        yield () => !oni.moving;
        hand.press();
        sound.play("blip", 0.5, undefined, { vary: 0, wet: 0 });
        yield 0.5;
        // He can read.
        oni.look([0.5, 1.3, 21]);
        oni.layer("read", { tilt: 0.16, nod: 0.12 }, 7);
        yield 1.35;
        blade.both = 0;
        oni.play({ ...loom, lo: 0.4, lu: -0.6, lf: 0.2, ro: 0.4, ru: -0.6, rf: 0.3 }, 0.2);
        blade.lie.set(-0.4, -0.2, 0.9).normalize();
        yield 0.5;
        const { mesh } = blade;
        blade.held = false;
        mesh.position.set(2.25, 0.06, 16.3);
        mesh.rotation.set(Math.PI / 2, 0, -0.1);
        sound.play("clash", 0.3, mesh.position, { rate: 0.6 });
        oni.layer("read", null, 7);
        oni.play({ ...seat, ro: 0.5, ru: -0.6, rf: 0.5 }, 0.2);
        s.run(s.after(0.3, () => (sound.play("heavy", 0.7, oni.pos), sound.play("armor", 0.7, oni.pos, { rate: 0.8 }), s.eye.kick(0.3))));
        yield 0.7;
        yield* s.speak("a_wait", 0.5, oni);
        yield 1.5;
        s.real.stop(clock);
        card.gone();
        const gap = hud.panel("later", "四分四十八秒後");
        sound.play("bell", 0.6);
        // It has been quite a long day for all of them.
        for (const a of [ninja, hime, oni]) {
          a.feel({ ...looks.sleep, mouth: 0.1 }, 60);
          a.layer("spent", (t) => ({ nod: 0.4 + 0.07 * Math.sin(t * 1.9), side: (a === ninja ? -0.12 : a === hime ? 0.16 : 0) + 0.02 * Math.sin(t * 1.9) }), 99);
        }
        hime.pos.set(-0.8, 0, hime.pos.z);
        ninja.pos.set(-0.14, 0, hime.pos.z);
        yield 1.4;
        gap.gone();
        yield 1.5;
        bar.style.transition = "width .5s";
        bar.style.width = "100%";
        sound.play("accept", 0.9, undefined, { vary: 0, wet: 0 });
        yield 0.35;
        for (const a of [ninja, hime]) (a.layer("spent", null, 40), a.play("startle", 0.04), a.feel("shock", 60));
        oni.layer("spent", null, 40);
        yield 0.3;
        // Right.
        oni.play({ ...loom, bend: 0.3 }, 0.1);
        blade.held = true;
        blade.both = 1;
        sound.play("armor", 0.8, oni.pos, { rate: 1.1 });
        ninja.start([[0.1, 20.4]], { gait: "dash", speed: 3.2, stop: false });
        hime.start([[-0.75, 20.2]], { gait: "patter", speed: 3.2, stop: false });
        s.say("there", oni);
        sound.level(1, 0.1);
        yield 0.55;
        gauge.gone();
        yield* play();
      },
    },
  },
];

/** The same leaflet, for the photograph. */
function poster(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#08060ab8";
  g.fillRect(0, 0, w, h);
  const W = w * 0.86,
    H = W * (41 / 70),
    x = (w - W) / 2,
    y = (h - H) / 2 - h * 0.03,
    u = W / 100;
  const font = (n: number) => (g.font = `900 ${n * u}px "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif`);
  g.fillStyle = "#fffdf5";
  g.fillRect(x, y, W, H);
  g.save();
  g.beginPath();
  g.rect(x, y, W * 0.47, H * 0.84);
  g.clip();
  if (house) g.drawImage(house, 130, 0, 480, 500, x, y, W * 0.47, H * 0.84);
  g.translate(x + W * 0.1, y + H * 0.14);
  g.rotate(-0.42);
  g.fillStyle = "#e0261c";
  g.fillRect(-W * 0.2, -3.2 * u, W * 0.4, 6.4 * u);
  g.fillStyle = "#ffe94a";
  g.textAlign = "center";
  g.textBaseline = "middle";
  font(4);
  g.fillText("値下げ", 0, 0);
  g.restore();
  g.textAlign = "left";
  g.textBaseline = "top";
  const X = x + W * 0.495;
  let Y = y + H * 0.05;
  g.fillStyle = "#e0261c";
  font(3.2);
  g.fillText("駅まで駕籠で三日", X, Y);
  g.fillStyle = "#1c1512";
  font(8);
  g.fillText("からくり屋敷", X, (Y += 4.6 * u));
  g.fillStyle = "#ffe94a";
  g.fillRect(X, (Y += 10.4 * u), 43 * u, 6.8 * u);
  g.fillStyle = "#1c1512";
  font(4.6);
  g.fillText("即入居可（鬼つき）", X + u, Y + u);
  Y += 9 * u;
  for (const [a, b] of [["床", "呼吸します"], ["壁", "回ります"], ["敷金・礼金", "姫ひとり"], ["前の住人", "まだ、おります"]]) {
    font(2.9);
    g.fillStyle = "#7a6a58";
    g.fillText(a, X, Y);
    g.fillStyle = "#1c1512";
    g.fillText(b, X + 18 * u, Y);
    g.fillStyle = "#c9bda8";
    g.fillRect(X, Y + 3.9 * u, 46 * u, 1);
    Y += 5.1 * u;
  }
  g.fillStyle = "#e0261c";
  g.fillRect(x, y + H * 0.84, W, H * 0.16);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  font(4.4);
  g.fillText("いますぐ内見する ▶", w / 2, y + H * 0.92);
}
