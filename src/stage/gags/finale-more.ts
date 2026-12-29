// 大トリ MORE 9. One does not simply call a toad. One draws for it, ten at a time.
import * as T from "three";
import type { Job, Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { R, V } from "../acts/kit";
import type { Hop } from "../acts/mount";
import { pointer, print, secs, wear } from "./kit";

const { sin } = Math;
const serif = `"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", serif`;
const draw = ["tawashi", "drake", "tawashi", "tawashi", "tawashi", "daikon", "tawashi", "tawashi", "tawashi", "toad"] as const,
  named: Record<string, [string, number]> = { tawashi: ["たわし", 1], drake: ["鴨", 2], daikon: ["大根", 2], toad: ["大蝦蟇", 5] };
let faces: Record<string, string> = {};
const TIP = -0.3;
/** What hangs on it until the last of them has been paid. */
function tag(s: Stage, paid: string) {
  const { toad } = s.cast,
    head = print(
      s,
      s.paint(`tag-${paid}`, 512, 760, (g) => {
        g.fillStyle = "#fff6d8";
        g.fillRect(0, 0, 512, 760);
        g.strokeStyle = "#c8201a";
        g.lineWidth = 16;
        g.strokeRect(20, 20, 472, 720);
        g.fillStyle = "#c8201a";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `900 104px ${serif}`;
        g.fillText("分割払い", 256, 130, 430);
        g.fillStyle = "#2a1d16";
        g.font = `900 210px ${serif}`;
        g.fillText(paid, 256, 350, 420);
        g.font = `800 74px ${serif}`;
        g.fillText("／六十回", 256, 520, 420);
        g.font = `700 40px ${serif}`;
        g.fillText("完済まで、当社のものです", 256, 660, 430);
      }),
      0.7,
      1.04,
      0.2,
      { roughness: 0.8, side: T.DoubleSide },
    );
  const own = head.scale.clone();
  wear(toad, "head", head, [0, 1.1, 1.34], { turn: [TIP, 0, 0] });
  head.scale.copy(own);
  s.each.add(() => (head.rotation.x = TIP + 0.06 * sin(s.time * 7) * Math.min(1, s.wind.length() * 0.2 + 0.2)));
  return head;
}
const card = (kind: string) => {
  const [name, stars] = named[kind];
  return `<div class="lot s${stars}"><i class="back">籤</i><div class="front"><img src="${faces[kind]}" alt=""><b>${name}</b><u>${"★".repeat(stars)}</u></div></div>`;
};

export const more: Gag = {
  job: "finish",
  maker: "MORE",
  size: 3,
  finale: true,
  outer: ["away.talk"],
  stills: { 大蝦蟇: "大蝦蟇（一回目のお支払い）", 月夜: "残り、五十九回" },
  audio: ["blip", "jaan", "sparkle", "register", "quack2", "pon", "puni", "say_a_pull", "say_a_won", "say_p_left", "say_p_59"],
  stock: (s) => [s.props.make("tawashi"), print(s, s.paint("dot", 4, 4, () => {}), 0.1, 0.1, 0.2, { side: T.DoubleSide })],
  beats: {
    *"cliff.set"(s, play) {
      yield* play();
      yield* s.call("toad");
      // Everybody has their picture taken for the cards.
      const { toad } = s.cast;
      faces = {};
      for (const [k, big] of [["tawashi", 0.36], ["drake", 0.42], ["daikon", 1.15]] as const) {
        const o = s.props.make(k);
        if (k === "daikon") o.rotation.z = 0.7;
        const g = new T.Group();
        g.add(o);
        faces[k] = s.icon(g, big, 160);
      }
      const home = toad.root.parent;
      toad.put([0, 0], 0);
      toad.root.visible = true;
      toad.p.update(0);
      toad.root.updateMatrixWorld(true);
      faces.toad = s.icon(toad.root, 5.6, 240);
      home?.add(toad.root);
      toad.shown = false;
      toad.place();
    },
    // Up it comes. And stops, and shines, and asks whether they are ready.
    *"cliff.up"(s, play, { geyser, burn }) {
      const { ninja, princess: hime } = s.cast;
      yield 0.3;
      const hush = s.slow(0.012, 99),
        { sound, hud } = s;
      sound.haze(0.6);
      ninja.look();
      s.eye.cut((q, t) => {
        q.at.copy(ninja.pos).add(V(0.3 - 0.02 * t, 0.5, -3.4));
        q.to.copy(ninja.pos).add(V(-0.22, 0.12, 0));
        q.fov = 46;
      });
      geyser.root.visible = false;
      const shop = hud.panel("lots", `<div class="sky"></div><h4>口寄せ 十連くじ</h4><div class="odds">大蝦蟇の出現率 〇・〇一％</div><div class="rows">${draw.map(card).join("")}</div>`),
        lots = [...shop.querySelectorAll<HTMLElement>(".lot")];
      ninja.feel({ ...looks.alert }, 60);
      hime.feel({ ...looks.alert, open: 1.1 }, 60);
      yield* s.pause(0.25);
      s.say("a_pull");
      yield* s.pause(secs("a_pull") + 0.15);
      for (const [i, e] of lots.entries()) {
        const last = i === 9;
        if (last) {
          // It knows how to keep one waiting.
          e.classList.add("shake");
          sound.play("drum", 0.8, undefined, { rate: 1.4 });
          yield* s.pause(0.55);
          sound.play("drum", 0.9, undefined, { rate: 1.6 });
          yield* s.pause(0.5);
        }
        e.classList.add("open");
        if (last) break;
        const kind = draw[i];
        sound.play("blip", 0.5, undefined, { rate: 0.8 + 0.05 * i, vary: 0, wet: 0 });
        sound.play(kind === "drake" ? "quack2" : kind === "daikon" ? "puni" : "pon", 0.6, undefined, { rate: kind === "tawashi" ? 0.8 : 1, vary: 0.05 });
        if (i === 1) hime.feel({ ...looks.joy }, 14);
        if (i === 3) (hime.feel({ ...looks.soft, brow: 0.4 }, 10), ninja.feel({ ...looks.strain, open: 0.7 }, 10));
        if (i === 7) hime.feel({ ...looks.smug, open: 0.45 }, 10);
        yield* s.pause(i < 4 ? 0.34 : i < 8 ? 0.2 : 0.45);
      }
      shop.classList.add("won");
      sound.play("jaan", 1, undefined, { vary: 0 });
      sound.play("sparkle", 0.9, undefined, { vary: 0 });
      for (const a of [ninja, hime]) a.feel({ ...looks.joy, open: 1 }, 30);
      s.real.run(s.real.tween(0.6, (k) => (s.lens.flash = 0.8 * (1 - k)), "out"));
      yield* s.pause(0.35);
      s.say("a_won");
      yield* s.pause(1.7);
      // The other half of the sentence.
      const bill = hud.panel("bill", `<h5>ご請求書</h5><p>大蝦蟇 一匹</p><div><b>六十</b>回払い</div><u>同意する</u>`),
        hand = pointer(bill),
        yes = bill.querySelector("u")!;
      hand.at(120, 130);
      for (const a of [ninja, hime]) a.feel({ ...looks.shock, open: 1.1, iris: 0.75 }, 20);
      yield* s.pause(0.25);
      hand.to(yes);
      yield* s.pause(1.0);
      hand.press();
      yes.classList.add("done");
      sound.play("register", 1, undefined, { vary: 0 });
      yield* s.pause(0.75);
      shop.gone();
      bill.gone();
      // As agreed.
      hush.until = 0;
      sound.haze(0);
      geyser.root.visible = true;
      burn.color.set(0xffd070);
      tag(s, "一");
      const gold = s.run(
        (function* (): Script {
          for (;;) {
            const { pos } = s.cast.toad;
            for (let i = 0; i < 4; i++) s.fx.sparks.emit(V(pos.x + R(-2.4, 2.4), pos.y + R(0, 4), pos.z + R(-2.4, 2.4)), V(0, R(1, 4), 0), { life: R(0.5, 1.2), w: R(0.01, 0.022), len: 0.01, power: R(1.5, 3.5), c: 0xffdc8a, fall: 0, drag: 0.6 });
            yield 0.02;
          }
        })(),
      );
      s.eye.cut((q) => {
        q.at.set(-9.2, -15.6, 21.5);
        q.to.set(0, -12.8, 13.8);
        q.fov = 50;
      });
      s.run(s.after(3.4, () => s.stop(gold)));
      yield* play();
    },
    // There are eight of these to get rid of.
    *"cliff.tongue"(s, play, { tongue }) {
      yield* play();
      const { oni } = s.cast,
        to = V(),
        load = Array.from({ length: 5 }, () => s.props.make("tawashi"));
      tongue.root.removeFromParent();
      load.forEach((o, i) => {
        o.visible = false;
        o.scale.setScalar(i ? 1.15 : 1.9);
        s.add(o);
      });
      let hit = false;
      const from = V(),
        fly = () => {
          if (hit) return;
          tongue.from(from);
          tongue.to(to);
          load.forEach((o, i) => {
            const k = Math.min(1, tongue.k * (1 - 0.1 * i) + 0.02 * i);
            o.visible = tongue.k > 0.01;
            o.position.lerpVectors(from, to, k);
            o.rotation.set(6 * k + i, 3 * k, i);
          });
          if (tongue.k < 0.99) return;
          hit = true;
          s.sound.play("puni", 0.9, to, { rate: 0.7, vary: 0 });
          const { head } = oni.p.bones;
          load[0].position.copy(to).add(V(0, 0.02, 0.06));
          load[0].quaternion.setFromUnitVectors(V(0, 1, 0), V(0, 0.1, 1).normalize());
          load[0].updateWorldMatrix(true, false);
          head.attach(load[0]);
          // The others miss, one after the other.
          for (const o of load.slice(1)) {
            const v = V(R(-2.4, 2.4), R(1.5, 4.5), R(-0.5, 2.5));
            const drop = (dt: number) => {
              v.y -= 9.8 * dt;
              o.position.addScaledVector(v, dt);
              o.rotation.x += 9 * dt;
              if (o.position.y > 0.12) return;
              o.position.y = 0.12;
              v.set(v.x * 0.5, -v.y * 0.35, v.z * 0.5);
              if (v.y > 0.5) return;
              o.rotation.set(0, o.rotation.y, 0);
              s.each.delete(drop);
            };
            s.each.add(drop);
          }
        };
      s.each.add(fly);
    },
    *"away.seat"(s, play, { hop }: { hop: Hop }) {
      yield* play();
      tag(s, "一");
      Object.assign(s.hud.words, { "大蝦蟇・跳躍": "大蝦蟇・跳躍（有料）", 良し: "六文", 見事: "十二文", 極: "六十文", "姫、無事に里へ": "姫、無事に里へ（残り 五十九回）" });
      const { landed } = hop;
      hop.landed = (p, effort) => {
        landed?.(p, effort);
        if (!s.hud.el.classList.contains("film")) s.sound.play("register", 0.6, undefined, { vary: 0 });
      };
    },
    *"away.talk"(s, _play, { hop, aside, reseat, rest }) {
      const { ninja, princess: hime, toad } = s.cast,
        beast = toad.p.beast!;
      let ride: Job | undefined;
      const from = (u: number) => {
        rest();
        s.stop(ride);
        hop.place(u);
        ride = s.run(hop.along(0.12, 1.2, 1.08, 0.12));
      };
      from(0.12);
      ninja.feel("calm", 60);
      hime.feel({ ...looks.alert, wet: 0.5, iris: 1.15 }, 60);
      hime.look([sin(1.72) * 220, 84, Math.cos(1.72) * 220]);
      s.eye.cut(aside([-3.5, -0.1, 0.7], [0, 0.86, 0.15], 38, { creep: [0.12, 0, 0] }));
      yield 0.8;
      s.say("close", hime);
      yield 2.9;
      // There is something flapping in the wind, in front.
      hime.look([toad.pos.x + sin(toad.yaw) * 6, toad.pos.y + 2.5, toad.pos.z + Math.cos(toad.yaw) * 6]);
      s.eye.cut(aside([-1.5, 0.35, 6.4], [0, -0.05, 1.2], 36, { creep: [0.05, 0, 0] }));
      yield 1.5;
      from(1.85);
      reseat(-1);
      ninja.shown = false;
      hime.look();
      hime.feel({ ...looks.smug, open: 0.55, brow: 0.2 }, 60);
      s.eye.cut(aside([0.1, 0.72, 2.7], [0.36, 0.8, -0.1], 30, { creep: [0, 0, -0.06], blur: 0.35 }));
      yield 0.45;
      yield* s.speak("p_left", 0.35, hime);
      ninja.shown = true;
      hime.shown = false;
      ninja.feel({ ...looks.soft, open: 0.35, blush: 0 }, 60);
      ninja.look([0, 60, 0]);
      s.eye.cut(aside([-0.05, 0.78, 2.9], [-0.3, 0.86, 0.1], 30, { creep: [0, 0, -0.06], blur: 0.35 }));
      yield 0.75;
      yield* s.speak("p_59", 0.75, ninja);
      hime.shown = true;
      ninja.look();
      // It is paid by the hop.
      from(0.12);
      reseat(1);
      for (const a of [ninja, hime]) a.feel({ ...looks.strain, open: 0.75 }, 60);
      s.eye.cut(aside([-3.9, -0.55, 5.6], [0, -0.12, 1.3], 42, { creep: [0.06, 0, 0] }));
      yield 0.6;
      beast.look = { x: 0.1, y: 0.4 };
      beast.want.grin = 1;
      beast.wink(0);
      s.sound.play("register", 0.9, undefined, { vary: 0 });
      yield 1.5;
      beast.look = { x: 0, y: 0 };
      s.stop(ride);
    },
  },
};
