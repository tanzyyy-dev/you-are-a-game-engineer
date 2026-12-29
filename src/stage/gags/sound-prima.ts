// 音 × PRIMA 5. He introduces himself. She had always felt that this scene wanted a number.
import type { Actor } from "../actor";
import { face, fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { seat } from "../acts/hall";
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

export const soundPrima: Gag[] = [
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
