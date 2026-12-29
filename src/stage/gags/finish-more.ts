// 仕上げ × MORE 9. There was all that empty space on the screen.
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { secs } from "./kit";

const me = { job: "finish", maker: "MORE" } as const;
let house: HTMLCanvasElement | undefined;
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
export const finishMore: Gag[] = [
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
