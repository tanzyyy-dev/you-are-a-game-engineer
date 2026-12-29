// 音 × PRIMA 5. He introduces himself. She had always felt that this scene wanted a number.
import type { Actor } from "../actor";
import { face, fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { seat } from "../acts/hall";
import { V } from "../acts/kit";
import { poses } from "../moves";
import { round } from "./kit";
import song from "./song.json";

const me = { job: "sound", maker: "PRIMA" } as const;
type Word = [text: string, at: number, length: number];
const lines = song.lines as unknown as Word[][];
const TITLE = "♪ 鬼の口上　<small>作詞・歌　鬼面の武者</small>";
/** The words along the bottom, filling in as they are sung. */
function* sing(s: Stage, from: number): Script {
  const e = s.hud.panel("sing", `<div class="beams"><i></i><i></i><i></i></div><div class="words"><div class="by">${TITLE}</div><span class="row"><u></u><b></b></span></div>`),
    [u, b] = [e.querySelector("u")!, e.querySelector("b")!];
  requestAnimationFrame(() => e.classList.add("lit"));
  const t = () => s.real.time - from;
  for (const line of lines) {
    const words = line.map((w) => w[0]),
      text = words.join(""),
      size = (n: number) => words.slice(0, n).join("").length / text.length,
      [, last, len] = line[line.length - 1];
    u.textContent = b.textContent = text;
    while (t() < last + len) {
      let k = 0;
      line.forEach(([, at, l], i) => {
        const q = Math.min(1, Math.max(0, (t() - at) / l));
        k += q * (size(i + 1) - size(i));
      });
      b.style.clipPath = `inset(-20% ${(100 - 100 * k).toFixed(2)}% -20% -5%)`;
      yield;
    }
    yield 0.18;
  }
  e.classList.remove("lit");
  yield 0.5;
  e.gone();
}
/** Mouths, from the recording. */
const mouth = (a: Actor, t: number, part: { loud: string; vowel: string }) => {
  const i = Math.floor(t * 30);
  a.p.voice += (Number(part.loud[i] ?? 0) / 9 - a.p.voice) * 0.5;
  a.p.vowel = Number(part.vowel[i] ?? 5) / 4.5 - 1;
};
const lyric = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const text = lines[0].map((x) => x[0]).join(""),
    u = h / 100;
  g.font = `900 ${7.4 * u}px ${round}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 2.2 * u;
  g.strokeStyle = "#fff";
  g.strokeText(text, w / 2, h * 0.9);
  g.fillStyle = "#ff3d7f";
  g.fillText(text, w / 2, h * 0.9);
};

/** What cannot be seen has to be written down. */
let caption: ReturnType<Stage["hud"]["panel"]> | undefined;
const hear = (s: Stage, text: string, kind = "") => {
  caption?.gone();
  caption = s.hud.panel("choir", `<div class="${kind}"><i>♪</i>${text}</div>`);
};
/** 「さくらさくら」, the last line of it, which is as old as the hills. Ratios against an A. */
const semi = (n: number) => 2 ** (n / 12),
  [E, F, A, B] = [semi(-5), semi(-4), 1, semi(2)],
  sakura: [note: number, beats: number][] = [[A, 1], [A, 1], [B, 2], [A, 1], [A, 1], [B, 2], [E, 1], [F, 1], [B, 1], [A, 1], [F, 2]];
let tuned = false;

export const soundPrima: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["choir1", "choir2", "choir3"],
    beats: {
      // Nobody is to make a sound. It has understood that nobody in the picture is.
      *"cell.fish"(s, play) {
        yield* play();
        s.sound.play("choir1", 0.95, undefined, { vary: 0, wet: 0.1 });
        hear(s, "かぁぎぃぃ〜〜　<small>（混声四部）</small>");
      },
      *"cell.nerves"(s, play) {
        const { ninja } = s.cast;
        // He would like to know where they are standing.
        ninja.look([1.6, 3.3, 0.4]);
        ninja.feel({ ...looks.strain, open: 0.95, squint: 0.35, slant: 0.9, brow: -0.6, mouth: 0.12, teeth: 1 }, 30);
        yield 0.35;
        caption?.gone();
        s.run(s.after(0.25, () => s.snap("かぁぎぃぃ〜", me)));
        ninja.layer("glare", (t) => ({ turn: 0.3 * Math.sin(t * 2.6) }), 9);
        yield 0.75;
        s.sound.play("choir2", 0.8, undefined, { vary: 0, wet: 0.1 });
        hear(s, "……かぁぎぃぃ〜〜　<small>（小声）</small>", "low");
        yield 0.35;
        ninja.layer("glare", null, 9);
        ninja.look();
        void play;
      },
      *"cell.wake"(_s, play) {
        caption?.gone();
        yield* play();
      },
      // They had been holding it in all this time.
      *"cell.got"(s, play) {
        const { ninja } = s.cast;
        yield* play();
        yield 0.3;
        s.sound.play("choir3", 1, undefined, { vary: 0, wet: 0.1 });
        hear(s, "かぎ〜〜〜！！　<small>（最強で）</small>", "full");
        s.eye.kick(0.3);
        ninja.feel({ ...looks.shock, mouth: 0.4, pale: 0.4 }, 60);
        ninja.look([1.6, 3.3, 0.4]);
        ninja.layer("panic", (t) => ({ lo: 0.6 + 0.3 * Math.sin(t * 24), ro: 0.6 - 0.3 * Math.sin(t * 24), turn: 0.4 * Math.sin(t * 9) }), 40);
        yield 1.25;
        ninja.layer("panic", null, 14);
        caption?.gone();
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["xylo", "pon"],
    // By the time the last one comes, it is a matter of finishing the tune.
    sounds: { spears: (play, gain, at, o) => (tuned ? play("pon", 1, at, { rate: E, vary: 0, wet: 0.2 }) : play("spears", gain, at, o)) },
    beats: {
      *"corridor.set"() {
        tuned = false;
      },
      // Bamboo, cut to so many lengths: what did they think it was for?
      *"corridor.burst"(s, _play, { trap }) {
        const { ninja, princess: hime } = s.cast,
          Q = 0.235,
          rest = trap.spots.slice(0, -1),
          far = [...rest].sort((a: { z: number }, b: { z: number }) => b.z - a.z),
          each = far.length / sakura.length;
        const lens = V(0.3, 0.9, 13.05);
        trap.burst(lens, [ninja, hime].map((a) => a.p.where("head", V(), 0, 0.1, 0.3)));
        let at = 0.12;
        const total = sakura.reduce((n, x) => n + x[1] * Q, at);
        sakura.forEach(([note, beats], i) => {
          const when = at,
            mine = far.slice(Math.round(i * each), Math.round((i + 1) * each));
          // From the far end towards them, one row to a note.
          mine.forEach((o: { t: number }, j: number) => (o.t = when + 0.012 * j));
          s.run(
            s.after(when, () => {
              const z = mine[0].z;
              s.sound.play("xylo", 0.95, V(0, 0.8, z), { rate: note, vary: 0, wet: 0.12 });
              for (let j = 0; j < 3; j++) s.fx.sparks.emit(V(-0.8 + 0.8 * j, 1.35, z), V(0.3 * (j - 1), 0.9, 0), { c: 0xffe6a0, power: 2.4, life: 0.35, w: 0.007 });
            }),
          );
          at += beats * Q;
        });
        s.eye.cut(fixed([0.25, 2.3, 8.75], [0.03, 0.35, 12.9], 56));
        s.eye.kick(0.5);
        ninja.play("startle", 0.03);
        ninja.feel("shock", 60);
        hime.play("startle", 0.03);
        hime.feel("shock", 60);
        yield 8.2 * Q;
        s.eye.cut(fixed(lens.toArray(), [0.08, 0.84, 9.95], 40, { creep: [-0.03, 0, -0.35] }));
        yield 1.9 * Q;
        // That is not what it said on the tin.
        ninja.play({ ...poses.frozen, lo: 0.4, ro: 0.4 }, 0.2);
        ninja.feel({ ...looks.calm, open: 1.1, brow: 0.55, tilt: -0.2, mouth: 0.04 }, 12);
        hime.play("demure", 0.25);
        hime.feel({ ...looks.joy, happy: 0, open: 1.05, iris: 1.15, blush: 0.6 }, 9);
        hime.layer("beat", (t) => ({ nod: 0.1 * Math.max(0, Math.sin((t * Math.PI) / Q)), tilt: 0.12 * Math.sin((t * Math.PI) / Q / 2) }), 9);
        yield 1.2 * Q;
        s.run(s.after(0.35, () => s.snap("さくら　さくら", me)));
        yield Math.max(0, total - 11.3 * Q);
        hime.layer("beat", null, 9);
        // One is missing.
        tuned = true;
      },
      *"corridor.breath"(_s, play) {
        tuned = false;
        yield* play();
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["song_oni"],
    beats: {
      // 「この面を見て、生きて帰った者は、おらぬ。」, in three-four, with feeling.
      *"hall.name"(s, _play, { hands }) {
        const { ninja, princess: hime, oni } = s.cast,
          at = (n: number) => () => s.real.time - from >= n;
        s.sound.level(0, 0.25);
        yield* s.pause(0.3);
        s.sound.play("song_oni", 1, undefined, { vary: 0, wet: 0.18 });
        const from = s.real.time,
          words = s.real.run(sing(s, from));
        const voice = () => {
          const t = s.real.time - from;
          mouth(oni, t, song.him);
          if (ninja.shown) mouth(hime, t, song.her);
        };
        s.each.add(voice);
        // He keeps time. It is hard to say when he began to.
        oni.layer("sway", (t) => {
          const k = Math.min(1, t / 3);
          return { side: 0.09 * k * Math.sin(t * 3.5), roll: 0.05 * k * Math.sin(t * 3.5), tilt: 0.1 * k * Math.sin(t * 3.5 - 0.4), y: -0.02 * k * Math.abs(Math.sin(t * 3.5)) };
        }, 30);
        yield at(1.75);
        s.eye.cut(face(oni, [0.5, -0.62, 2.35], 32, { yaw: Math.PI, blur: 0.12, creep: [-0.04, 0.02, -0.06], aim: [0, 0.02, 0] }));
        yield at(3.1);
        // One hand has let go of the sword, and is feeling something.
        oni.layer("croon", (t) => ({ ...seat, lo: 0.5, lu: 0.02 + 0.12 * Math.sin(t * 1.75), lf: 0.72, li: 0, lr: 0.1, lh: 0, lb: 0.35 * Math.sin(t * 1.75 + 0.6), lt: 0.6, side: 0.1 * Math.sin(t * 3.5), tilt: 0.12 * Math.sin(t * 3.5 - 0.4) }), 5);
        s.snap("鬼、歌う", me, lyric);
        yield at(5.0);
        // Two of them, and one of him.
        hands.k = 0;
        ninja.put([0.34, 11.7], 0);
        hime.put([-0.34, 11.45], 0.12);
        ninja.play("ready", 0.05);
        hime.play("clutch", 0.05);
        hime.feel({ ...looks.fear, open: 1.3, iris: 0.52, mouth: 0.2 }, 40);
        hime.p.blinks = false;
        ninja.feel("keen", 40);
        ninja.look(oni);
        hime.look(oni);
        s.subject = ninja;
        s.eye.cut(fixed([0.1, 0.86, 13.7], [0.0, 0.95, 11.6], 38, { creep: [0, 0, -0.03], blur: 0.12 }));
        yield at(6.4);
        // It is a good tune.
        const nod = (d: number) => (t: number) => ({ nod: 0.09 * Math.max(0, Math.sin(t * 3.5 + d)), side: 0.05 * Math.min(1, t) * Math.sin(t * 1.75 + d), tilt: 0.09 * Math.min(1, t) * Math.sin(t * 1.75 + d) });
        hime.layer("beat", nod(0), 4);
        hime.feel({ ...looks.calm, open: 1.05, iris: 1.05, smile: 0.4, blush: 0.5 }, 3);
        yield at(8.4);
        ninja.look(hime);
        ninja.feel({ ...looks.alert, open: 1.1, mouth: 0.04 }, 9);
        yield at(9.35);
        // And she knows how it ends.
        s.subject = hime;
        hime.feel({ ...looks.joy, open: 0.9, happy: 0, brow: 0.4, blush: 0.7, mouth: 0.3 }, 8);
        hime.play({ y: -0.01, bend: -0.08, nod: -0.12, lo: 0.25, lu: 0.02, lf: 0.62, li: 0.3, lr: 0.3, ro: 0.62, ru: 0.2, rf: 0.6, ri: 0, rr: 0, rh: 0 }, 0.25);
        s.eye.cut(fixed([-0.75, 0.94, 13.3], [-0.1, 0.98, 11.5], 36, { creep: [0.02, 0, -0.05], blur: 0.12 }));
        yield at(11.6);
        // Together, now.
        ninja.look(oni);
        ninja.layer("beat", nod(0.2), 3);
        s.subject = oni;
        ninja.put([0.86, 11.6], 0);
        hime.put([-0.86, 11.6], 0);
        s.eye.cut(fixed([0.0, 1.0, 8.9], [0, 1.32, 21], 34, { creep: [0, 0.01, 0.06] }));
        yield at(13.5);
        yield () => words.done;
        s.each.delete(voice);
        oni.p.voice = hime.p.voice = 0;
        for (const a of [oni, ninja, hime]) for (const l of ["sway", "croon", "beat"]) a.layer(l, null, 9);
        // Somewhere in there he had been threatening them.
        s.subject = ninja;
        ninja.put([0.34, 11.7], 0);
        hime.put([-0.34, 11.45], 0.12);
        hime.play("clutch", 0.01);
        hime.feel({ ...looks.fear, open: 1.3, iris: 0.52, mouth: 0.3 }, 40);
        ninja.feel("keen", 40);
        hime.look(oni);
        s.eye.cut(fixed([0.1, 0.86, 13.7], [0.0, 0.95, 11.6], 38, { creep: [0, 0, -0.06], blur: 0.12 }));
        s.sound.level(0.5, 0.2);
        s.sound.play("drum", 0.8, undefined, { rate: 0.75 });
        yield 0.55;
      },
    },
  },
];
