// 台本 × MORE 9. It found three places where one would very much like to know how it goes on, and
// put a price on each of them.
import { face } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import { pointer, secs } from "./kit";

const me = { job: "script", maker: "MORE" } as const;
/** The rest of a sentence, behind glass. */
const till = (head: string, said: string, rest: string, left: string, buy: string, price: string, or: string) =>
  `<div class="card"><div class="head">${head}</div><div class="line">${said}<i>${rest}</i></div><div class="left">${left}</div><div class="buy">${buy}<b>${price}</b></div><u>${or}</u></div>`;

export const scriptMore: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_p_sponsor"],
    beats: {
      *"roof.title"(s, play) {
        yield* play();
        const slate = s.hud.panel("slate", "<i>提供</i><b>全国竹槍組合</b>");
        yield s.say("p_sponsor") + 0.1;
        slate.gone();
      },
    },
  },
  {
    ...me,
    size: 2,
    lead: true,
    audio: ["say_p_wait", "say_p_paid", "say_p_breathes", "say_p_thatsall", "register", "blip", "accept"],
    beats: {
      // 「待て。……床が、」
      *"corridor.wait"(s) {
        const { ninja, princess: hime } = s.cast,
          { hud, sound } = s;
        const offer = 2.3,
          thanks = secs("p_paid") + 0.25,
          hold = secs("p_wait") + offer + thanks + secs("p_breathes") + 0.75;
        const band = s.run(s.cutin({ who: ninja, line: "p_wait", shout: "待て。", mood: "keen", side: -1, hold }));
        yield* s.pause(0.17 + secs("p_wait") - 0.03);
        // Everything has stopped but the shop.
        sound.play("blip", 0.8, undefined, { vary: 0 });
        ninja.feel({ ...looks.keen, mouth: 0.42, round: 0.2, gx: 0.05 }, 60);
        const shop = hud.panel("pay", till("つづきは、有料です", "床が、", "息をしている", "残り 六文字", "いますぐ聞く", "六文", "広告を三十本観て、無料で聞く")),
          hand = pointer(shop),
          buy = shop.querySelector(".buy")!;
        hand.at(88, 108);
        yield* s.pause(0.9);
        // He would rather not be seen to look.
        ninja.feel({ ...looks.keen, mouth: 0.42, round: 0.2, gx: 0.9, gy: -0.5, wet: 0.5, tilt: 0.1 }, 7);
        hand.to(buy, 0.62);
        yield* s.pause(offer - 0.9 - 0.3);
        hand.press();
        sound.play("register", 1, undefined, { vary: 0 });
        buy.classList.add("done");
        buy.textContent = "お支払い完了";
        yield* s.pause(0.3);
        s.snap("つづきは、有料です", me, (g, w, h) => bill(g, w, h));
        s.say("p_paid");
        shop.querySelector(".line i")!.classList.add("told");
        yield* s.pause(thanks);
        shop.gone();
        ninja.feel("keen", 60);
        s.say("p_breathes", ninja);
        yield () => band.done;
        // All that for this.
        hud.film(true);
        s.eye.cut(face(hime, [0.5, -0.02, 1.45], 33, { blur: 0.25, yaw: 0, creep: [-0.03, 0, -0.05] }));
        hime.look(ninja);
        hime.play({ ...poses.clutch, bend: 0.3, nod: -0.1 }, 0.06);
        hime.feel({ ...looks.strain, open: 0.95, blush: 0.7 }, 40);
        yield* s.speak("p_thatsall", 0.3);
        hime.play("clutch", 0.12);
      },
    },
  },
  {
    ...me,
    size: 3,
    lines: { end: "p_cancel" },
    audio: ["say_p_trust", "accept", "blip", "register"],
    beats: {
      // 「離しません！」, up to a point.
      *"shaft.catch"(s, play) {
        s.real.run(
          (function* () {
            yield 0.55;
            const small = s.hud.panel("note big", "※契約期間中に限ります");
            yield 3.4;
            small.gone();
          })(),
        );
        yield* play();
      },
      // 「姫。私を、」
      *"cliff.trust"(s) {
        const { hud, sound } = s;
        yield* s.pause(s.say("p_trust") + 0.05);
        const brake = s.slow(0.04, 60);
        sound.play("blip", 0.8, undefined, { vary: 0 });
        const shop = hud.panel("pay", till("つづきは、年間契約の方のみ", "姫。私を、", "信じてください", "残り 七文字", "年間契約する", "三百六十五文", "あきらめて、鬼に斬られる")),
          hand = pointer(shop),
          buy = shop.querySelector(".buy")!;
        hand.at(88, 108);
        yield* s.pause(1.1);
        hand.to(buy, 0.62);
        yield* s.pause(0.75);
        hand.press();
        sound.play("register", 1, undefined, { vary: 0 });
        buy.classList.add("done");
        buy.textContent = "ご契約、ありがとうございます";
        shop.querySelector(".line i")!.classList.add("told");
        yield* s.pause(1.35);
        shop.gone();
        brake.until = 0;
      },
    },
  },
];

/** The shop as it looked, for the photograph. */
function bill(g: CanvasRenderingContext2D, w: number, h: number) {
  const x = w * 0.16,
    y = h * 0.6,
    W = w * 0.68,
    H = h * 0.34;
  g.fillStyle = "#d9a441";
  g.beginPath();
  g.roundRect(x - 3, y - 3, W + 6, H + 6, 16);
  g.fill();
  g.fillStyle = "#fffaf0";
  g.beginPath();
  g.roundRect(x, y, W, H, 14);
  g.fill();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#b07a1c";
  g.font = `800 20px "Hiragino Sans", sans-serif`;
  g.fillText("つづきは、有料です", w / 2, y + 24);
  g.fillStyle = "#221a16";
  g.font = `800 40px "Hiragino Mincho ProN", serif`;
  g.fillText("床が、■■■■■■", w / 2, y + 74);
  g.fillStyle = "#d8391f";
  g.beginPath();
  g.roundRect(w / 2 - 130, y + H - 54, 260, 40, 20);
  g.fill();
  g.fillStyle = "#fff";
  g.font = `800 21px "Hiragino Sans", sans-serif`;
  g.fillText("いますぐ聞く　六文", w / 2, y + H - 33);
}
