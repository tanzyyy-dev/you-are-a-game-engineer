// Two ways in which the client gets no film. In one it stops half-way down the shaft; in the other
// the curtain will not open, and it can be seen why. Either way there is a long table afterwards.
import * as T from "three";
import type { Delivery, Maker } from "../../job";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import { looks, type Look } from "../face";
import type { Gag } from "../gag";
import { poses } from "../moves";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { meadow } from "../acts/away";
import { lerp, R, smoothstep, V } from "../acts/kit";
import { valley as place } from "../acts/places";
import { duck } from "./duck";
import { beside, Echo } from "./echo";
import { written, type Draw } from "./finale-kit";
import { gothic, pointer, print, samples, shower, slab, wear } from "./kit";
import { bow, clappers, Drape, FRONT, house, mie, neat, petals, pitch, TALL, WIDE, type House } from "./theatre";

const { sin, exp, PI } = Math;
const mincho = `"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif`;
const fists = { li: 1, lr: 1, lh: 1, ri: 1, rr: 1, rh: 1 };
const glare: Look = { ...looks.keen, open: 1.3, slant: 0.6, iris: 0.62, brow: -0.6 };

// --- nothing more to see -------------------------------------------------------------------------
const stamp: Draw = (g, w, h) => {
  const u = h / 100;
  g.fillStyle = "rgba(6,6,10,.62)";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h * 0.47);
  g.rotate(-0.045);
  g.fillStyle = "#f7f1e4";
  g.fillRect(-w, -17 * u, 2 * w, 34 * u);
  g.fillStyle = "#c3261d";
  g.fillRect(-w, -17 * u, 2 * w, 1.4 * u);
  g.fillRect(-w, 15.6 * u, 2 * w, 1.4 * u);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `900 ${19 * u}px ${mincho}`;
  g.fillText("上 映 中 止", 0, -2.4 * u, w * 0.8);
  g.fillStyle = "#2a2622";
  g.font = `600 ${4.2 * u}px ${mincho}`;
  g.fillText("諸般の事情により、この先は、お見せできません。", 0, 11 * u, w * 0.8);
  g.restore();
};
/** She has let go of nothing yet and he has not reached her, and there it stays. */
function* halt(s: Stage): Script {
  s.fetch(place.set);
  s.soon("oni");
  yield 0.27;
  s.slow(0, 99);
  s.rate = 0;
  s.sound.cue(undefined, { out: 0.02 });
  for (const bed of ["hall", "flame", "night"] as const) s.sound.bed(bed, 0);
  s.hud.say(null);
  s.lens.rush = 0;
  // Long enough to wonder whether it is the device.
  yield* s.pause(1.7);
  s.sound.play("clap", 0.8, undefined, { rate: 0.9, vary: 0 });
  s.sound.play("heavy", 0.9, undefined, { rate: 0.8 });
  const e = written(s, "halted", stamp);
  s.snap("上映中止", undefined, stamp);
  yield* s.pause(2.4);
  yield* s.fade(0, 0.4);
  e.gone();
  s.halted = true;
  yield;
}

// --- the table -------------------------------------------------------------------------------------
type Set = {
  s: Stage;
  h: House;
  yaw: number;
  /** A place in front of the house, measured up from the grass there. */
  at: (x: number, z: number, y?: number) => T.Vector3;
  table: T.Group;
  /** How high its top is. */
  top: number;
  plates: T.Object3D[];
  all: Actor[];
  oni: Actor;
};
const Z = 4.75,
  X = [-1.72, -0.6, 0.52, 1.78],
  names = ["忍", "姫", "見張り", "鬼面の武者"];
const plate = (s: Stage, text: string) =>
  s.paint("plate" + text, 512, 200, (g) => {
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, 512, 200);
    g.fillStyle = "#1b1714";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 ${text.length > 4 ? 84 : 116}px ${mincho}`;
    g.fillText(text, 256, 106, 470);
  });
/** Backs of heads, and what they are holding up. */
const gallery = (s: Stage) =>
  s.paint("press", 1800, 420, (g) => {
    g.fillStyle = "#05060a";
    const head = (x: number, y: number, r: number, kind: number) => {
      g.beginPath();
      g.ellipse(x, y, r * 0.86, r, 0, 0, 7);
      g.fill();
      if (kind === 0) {
        // A topknot, from behind.
        g.beginPath();
        g.ellipse(x, y - r * 1.05, r * 0.2, r * 0.34, 0, 0, 7);
        g.fill();
      } else if (kind === 1) {
        g.beginPath();
        g.moveTo(x - r * 1.75, y - r * 0.2);
        g.quadraticCurveTo(x, y - r * 1.9, x + r * 1.75, y - r * 0.2);
        g.fill();
      } else {
        g.beginPath();
        g.ellipse(x, y - r * 0.95, r * 0.62, r * 0.42, 0, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.moveTo(x - r * 2, 420);
      g.quadraticCurveTo(x - r * 1.7, y + r * 1.0, x - r * 0.4, y + r * 0.85);
      g.lineTo(x + r * 0.4, y + r * 0.85);
      g.quadraticCurveTo(x + r * 1.7, y + r * 1.0, x + r * 2, 420);
      g.fill();
    };
    const box = (x: number, y: number, r: number) => {
      g.beginPath();
      g.roundRect(x - r, y - r * 0.7, 2 * r, r * 1.4, r * 0.16);
      g.fill();
      g.fillRect(x - r * 0.35, y - r * 1.05, r * 0.7, r * 0.5);
      g.fillRect(x - r * 1.15, y + r * 0.2, r * 0.45, 420);
    };
    head(150, 250, 66, 0);
    head(480, 270, 62, 2);
    box(620, 170, 62);
    head(770, 262, 64, 1);
    head(1130, 255, 66, 0);
    box(1290, 160, 60);
    head(1420, 268, 62, 2);
    head(1690, 252, 64, 1);
  });
function furnish(s: Stage, h: House, base: (z: number) => number): Set {
  const { ninja, princess: hime, guard, oni } = s.cast,
    ground = base(Z),
    at = (x: number, z: number, y = 0) => h.spot(x, z, ground + y),
    table = new T.Group(),
    cloth = s.matter({ color: 0xf4f0e6, roughness: 0.85 }),
    top = 0.56;
  table.add(slab(cloth, [5.1, 0.05, 0.62], [0, top - 0.025, 0]), slab(cloth, [5.06, top - 0.04, 0.03], [0, (top - 0.04) / 2, 0.29]));
  for (const q of [-1, 1]) table.add(slab(cloth, [0.03, top - 0.04, 0.58], [q * 2.52, (top - 0.04) / 2, 0]));
  const plates = names.map((n, i) => {
    const p = new T.Group(),
      face = print(s, plate(s, n), 0.56, 0.2, 0.22);
    face.position.set(0, 0.1, 0.012);
    p.add(face, slab(cloth, [0.57, 0.21, 0.018], [0, 0.1, 0]));
    p.position.set(X[i], top, 0.2);
    p.rotation.x = -0.12;
    table.add(p);
    return p;
  });
  // Everybody has sent one.
  for (let i = 0; i < 5; i++) {
    const m = s.props.make("mic");
    m.position.set(-0.04 + (i - 2) * 0.075, top + 0.02, 0.1 + 0.02 * (i % 2));
    m.rotation.set(-0.35, 0, (i - 2) * -0.13);
    table.add(m);
  }
  table.position.copy(at(0, 5.42));
  table.rotation.y = h.g.rotation.y;
  s.add(table);
  const press = new T.Mesh(new T.PlaneGeometry(7.6, 1.77), new T.MeshBasicMaterial({ map: gallery(s), transparent: true, alphaTest: 0.4 }));
  press.position.copy(at(0, 8.7, 0.52));
  press.rotation.y = h.g.rotation.y;
  s.add(press);
  const all = [ninja, hime, guard, oni];
  return { s, h, yaw: h.g.rotation.y, at, table, top, plates, all, oni };
}
/** Never more than two or three a second: it is meant to be unpleasant for them, not for anybody watching. */
const cameras = ({ s, at }: Set, n: number, gap = 0.42) =>
  s.run(
    (function* (): Script {
      for (let i = 0; i < n; i++) {
        s.sound.play("shutter", 0.55, undefined, { vary: 0.12 });
        s.fx.flash(at(R(-2.6, 2.6), 8.3, R(0.8, 1.1)), 0xeef4ff, 5, 10);
        yield gap * R(0.85, 1.35);
      }
    })(),
  );
function seat(c: Set) {
  const { s, all, at, yaw } = c;
  all.forEach((a, i) => {
    a.mount = a.loose = undefined;
    a.unfollow();
    a.halt();
    a.shown = true;
    a.put(at(X[i], Z), yaw);
    a.play(neat, 0.01);
    a.look();
    a.p.blinks = true;
    a.feel({ ...looks.sad }, 60);
    for (const l of ["pull", "bow"]) a.layer(l, null, 99);
  });
  s.floor = at(0, Z).y;
}
function* sorry_(c: Set, hold: number, who = c.all): Script {
  for (const a of who) a.layer("bow", { ...bow, bend: 0.7 }, 7);
  c.s.sound.play("silk", 0.5);
  yield 0.3;
  cameras(c, Math.round(hold / 0.42), 0.4);
  yield hold;
  for (const a of who) a.layer("bow", null, 6);
}
const close = (c: Set, i: number, o: { side?: number; up?: number; rise?: number; back?: number; fov?: number; creep?: number } = {}) => {
  const y = c.at(0, Z).y - c.h.g.position.y,
    high = i === 3 ? 1.62 : 1.0;
  return c.h.seen([X[i] + (o.side ?? 0.35), y + high + (o.up ?? 0.06), Z + (o.back ?? 2.5)], [X[i], y + high + (o.rise ?? 0), Z], o.fov ?? 30, { creep: [0, 0, o.creep ?? -0.05] });
};

// --- whose fault it was ----------------------------------------------------------------------------
type Manner = { dress?: (c: Set) => void; say?: (c: Set) => void; after: (c: Set) => Script; audio?: string[]; stock?: (s: Stage) => T.Object3D[] };
const onTable = (c: Set, thing: T.Object3D, x: number, z = -0.02, y = 0) => {
  thing.position.set(x, c.top + y, z);
  c.table.add(thing);
  return thing;
};
/** They all turn to look at him. He would rather they did not. */
function* stare({ s, all, oni }: Set, time: number): Script {
  for (const a of all) if (a !== oni) (a.look(oni), a.feel({ ...looks.alert, open: 0.9 }, 14));
  yield time * 0.4;
  oni.feel({ ...looks.strain }, 9);
  yield time * 0.6;
  for (const a of all) a.look();
  void s;
}
const manners: Record<Maker, Manner> = {
  // It is here as evidence. It has been given a cushion.
  POO: {
    dress(c) {
      const it = c.s.props.make("coil");
      it.scale.setScalar(0.5);
      onTable(c, slab(c.s.matter({ color: 0xc02a3a }), [0.34, 0.05, 0.3], [0, 0, 0]), 1.15, 0, 0.025);
      onTable(c, it, 1.15, 0, 0.05);
    },
    *after(c) {
      const { s, oni } = c;
      oni.layer("bow", { ...bow, bend: 0.7 }, 8);
      yield 0.42;
      s.sound.play("toot2", 1, oni.pos, { vary: 0 });
      oni.layer("jolt", { y: 0.02, pitch: 0.05 }, 40);
      yield 0.25;
      oni.layer("jolt", null, 9);
      yield 0.7;
      oni.layer("bow", null, 5);
      yield* stare(c, 1.6);
    },
    audio: ["toot2"],
    stock: (s) => [s.props.make("coil")],
  },
  // The table is not the final version, either.
  RUSH: {
    *after(c) {
      const { s, table, all, oni } = c;
      yield 0.5;
      s.sound.play("creak", 0.9, table.position, { rate: 1.4 });
      yield 0.35;
      s.sound.play("crash", 0.7, table.position, { rate: 1.3 });
      s.sound.play("heavy", 0.6, table.position);
      for (const a of all) a.feel({ ...looks.shock }, 40);
      yield* s.tween(0.16, (k) => {
        table.rotation.z = -0.13 * k;
      }, "in");
      s.eye.kick(0.3);
      const slide = s.run(s.tween(0.9, (k) => c.plates.forEach((p, i) => (p.position.x = lerp(X[i], 2.3 - 0.3 * (3 - i), k))), "in"));
      yield () => slide.done;
      s.sound.play("clank", 0.5, oni.pos, { rate: 1.5 });
      yield* stare(c, 1.2);
    },
    audio: ["clank"],
  },
  NONO: {
    dress(c) {
      for (const a of c.all) wear(a, "head", c.s.props.make("helmet"), a === c.oni ? [0, 0.38, 0.02] : [0, 0.28, 0], { size: a === c.oni ? 1.02 : 0.8 });
    },
    *after(c) {
      const { s, all } = c;
      yield 0.2;
      s.sound.play("whistle", 0.6, undefined, { vary: 0 });
      yield 0.25;
      for (const a of all) a.layer("hand", { ro: 0.72, ru: 0.8, rf: 0.05, ri: 0, rr: 0, rh: 0 }, 14);
      yield 0.5;
      s.sound.play("whistle", 0.6, undefined, { vary: 0 });
      yield 0.8;
      for (const a of all) a.layer("hand", null, 8);
    },
    audio: ["whistle"],
    stock: (s) => [s.props.make("helmet")],
  },
  // He is still on it.
  ZEN: {
    *after(c) {
      const { s, oni, all } = c;
      oni.layer("muse", { ro: 0.1, ru: 0.12, rf: 0.98, lo: 0.1, lu: -0.45, lf: 0.8, nod: 0.16, tilt: 0.12, ...fists }, 7);
      oni.feel({ ...looks.shut, brow: -0.4 }, 9);
      yield 1.0;
      s.sound.play("bell", 0.6, undefined, { rate: 0.7, vary: 0 });
      for (const a of all) if (a !== oni) a.look(oni);
      yield 1.9;
      all[1].feel({ ...looks.sleep }, 5);
      all[1].layer("nap", (t) => ({ nod: 0.3 + 0.1 * sin(t * 2), bend: 0.12 }), 4);
      yield 1.0;
      for (const a of all) a.look();
      all[1].layer("nap", null, 9);
      oni.layer("muse", null, 9);
    },
    audio: ["bell"],
  },
  MIX: {
    dress(c) {
      const { s } = c,
        pot = s.props.make("donabe"),
        lid = s.props.make("futa");
      for (const o of [pot, lid]) o.scale.setScalar(0.52);
      onTable(c, pot, 1.15);
      onTable(c, lid, 1.15, -0.02, 0.2);
      let told = 0;
      s.each.add(() => {
        lid.position.y = c.top + 0.2 + 0.012 * Math.max(0, sin(s.time * 22)) * Math.max(0, sin(s.time * 3));
        if (s.time - told < 0.12) return;
        told = s.time;
        s.fx.smoke.emit(lid.getWorldPosition(V()), V(R(-0.05, 0.05), R(0.3, 0.5), R(-0.05, 0.05)), { life: 1.3, size: 0.05, grow: 0.22, alpha: 0.16, drag: 0.5, c: 0xf4f0ea });
      });
    },
    *after(c) {
      const { s, all, oni } = c;
      yield 0.2;
      s.sound.play("simmer", 0.8, oni.pos);
      for (const a of all) a.look(c.at(1.15, 5.4, 0.8));
      yield 0.8;
      all[1].feel({ ...looks.joy, blush: 0.5 }, 9);
      all[2].feel({ ...looks.joy, blush: 0.5 }, 9);
      yield 1.1;
      for (const a of all) a.look();
    },
    audio: ["simmer"],
    stock: (s) => [s.props.make("donabe"), s.props.make("futa")],
  },
  // No, no: whatever you were going to say.
  GOMA: {
    say({ oni }) {
      oni.layer("fawn", (t) => ({ bend: 0.3 + 0.24 * sin(t * 5), nod: 0.15 + 0.1 * sin(t * 5), lo: -0.1, lu: -0.25, lf: 0.8, ro: -0.1, ru: -0.25, rf: 0.8 }), 9);
      oni.feel({ ...looks.joy, brow: 0.6 }, 20);
    },
    *after(c) {
      const { s, oni, table } = c;
      oni.layer("fawn", null, 12);
      yield 0.25;
      oni.layer("bow", { ...bow, bend: 1.05, nod: 0.5, pitch: 0.4 }, 14);
      yield 0.24;
      s.sound.play("thud", 1, oni.pos, { rate: 0.8 });
      s.sound.play("heavy", 0.8, oni.pos);
      s.eye.kick(0.4);
      s.run(s.tween(0.4, (k) => (table.rotation.x = 0.05 * sin(k * 18) * exp(-k * 4)), "line"));
      cameras(c, 3);
      yield 1.2;
      oni.layer("bow", null, 5);
    },
  },
  PRIMA: {
    *after(c) {
      const { s, oni, all, at } = c;
      yield* clappers(s, 6, 0.14, 0.05);
      oni.play(mie, 0.06);
      oni.p.blinks = false;
      oni.feel(glare, 40);
      s.sound.play("clap", 1, undefined, { rate: 1.05, vary: 0 });
      s.sound.play("cheer", 0.7, undefined, { vary: 0 });
      petals(s, at(X[3], Z, 2.6), 0.9, 30);
      yield 0.4;
      for (const a of all) if (a !== oni) (a.look(oni), a.feel({ ...looks.shock }, 14));
      yield 1.5;
      oni.p.blinks = true;
      oni.play(neat, 0.2);
      for (const a of all) (a.look(), a.feel({ ...looks.sad }, 9));
    },
    audio: ["cheer"],
  },
  VIVID: {
    say({ s, oni }) {
      const more = new Echo(s, oni, 2);
      more.count = s.lens.tier.crowd ? 2 : 1;
      more.lag = 0.16;
      more.formation = beside([-0.98, 0, -0.42], [1.02, 0, -0.42]);
      oni.look([oni.pos.x + 3, oni.pos.y + 1.6, oni.pos.z]);
      s.run(s.after(5.4, () => (oni.layer("which", (t) => ({ turn: 0.55 * sin(t * 2.6) }), 12), oni.feel({ ...looks.alert }, 14))));
    },
    *after(c) {
      yield* stare(c, 1.6);
      c.oni.layer("which", null, 9);
    },
  },
  MORE: {
    *after(c) {
      const { s } = c,
        e = written(s, "toll", (g, w, h) => {
          const u = h / 100,
            W = Math.min(92 * u, w * 0.9),
            x = (w - W) / 2;
          g.fillStyle = "rgba(8,8,14,.6)";
          g.fillRect(0, 0, w, h);
          g.fillStyle = "#fffdf7";
          g.beginPath();
          g.roundRect(x, 27 * u, W, 46 * u, 3 * u);
          g.fill();
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillStyle = "#231d1a";
          g.font = `900 ${6.4 * u}px ${gothic}`;
          g.fillText("お詫びの続きは、有料です。", w / 2, 37.5 * u, W * 0.9);
          g.font = `500 ${3.6 * u}px ${gothic}`;
          g.fillStyle = "#6a605a";
          g.fillText("心からの謝罪は、松プランで、お聞きいただけます。", w / 2, 46 * u, W * 0.9);
          g.fillStyle = "#d8402c";
          g.beginPath();
          g.roundRect(w / 2 - 27 * u, 53 * u, 54 * u, 12 * u, 6 * u);
          g.fill();
          g.fillStyle = "#fff";
          g.font = `900 ${5 * u}px ${gothic}`;
          g.fillText("月額 三百両で、謝られる", w / 2, 59.3 * u, 48 * u);
        });
      s.sound.play("pop", 0.6);
      const hand = pointer(e);
      hand.at(78, 88);
      yield 1.0;
      hand.at(51, 60);
      yield 0.75;
      hand.press();
      s.sound.play("register", 0.8, undefined, { vary: 0 });
      yield 0.45;
      e.gone();
    },
    audio: ["pop", "register"],
  },
  // They have been listening to all this. They have a statement of their own.
  WILD: {
    dress(c) {
      const [a, b] = [duck(c.s, 1.45).root, duck(c.s, 1.2).root];
      onTable(c, a, 1.02, 0.02);
      onTable(c, b, -1.16, 0.02);
      a.rotation.y = 0.2;
      b.rotation.y = -0.3;
    },
    *after(c) {
      const { s, all, oni } = c;
      yield 0.25;
      s.sound.play("quack2", 0.9, oni.pos);
      yield 0.5;
      s.sound.play("quack1", 0.9, all[0].pos);
      for (const a of all) if (a !== oni) (a.look(oni), a.feel({ ...looks.alert }, 14));
      yield 1.2;
      for (const a of all) a.look();
    },
    audio: ["quack1", "quack2"],
    stock: (s) => [duck(s, 0.4).root],
  },
};

/** The question, the bow, the reason. `shut`: nothing was shown at all, and the curtain is still there. */
function* conference(c: Set, shut: boolean, by: Maker): Script {
  const { s, h, all, at, yaw, plates, table } = c,
    [ninja, hime, guard, oni] = all,
    manner = manners[by],
    me = { job: "finish", maker: by } as const,
    y = at(0, Z).y - h.g.position.y;
  s.subject = ninja;
  seat(c);
  manner.dress?.(c);
  const telop = s.hud.panel("telop", `<i>生中継</i><b>「忍者からくり屋敷」${shut ? "幕が開かず" : "上映中止"}</b><span>関係者が会見</span>`);
  // She was on her way down when it stopped, and nobody has told her otherwise.
  let falling = !shut,
    still = () => {};
  if (falling) {
    const { p } = hime,
      own = p.update,
      q = at(X[1], Z);
    p.update = function (dt) {
      this.wind.y += 17;
      own.call(this, dt);
    };
    still = () => void Reflect.deleteProperty(p, "update");
    hime.play({ ...poses.fall, nod: 0.05 }, 0.01);
    hime.layer("flail", (t) => ({ lu: 0.62 + 0.2 * sin(t * 13), ru: 0.62 + 0.2 * sin(t * 13 + 2), lo: 0.85, ro: 0.85, ay: 0.1 + 0.06 * sin(t * 11), by: 0.1 - 0.06 * sin(t * 11) }), 60);
    hime.feel({ ...looks.calm }, 60);
    let told = 0;
    const hang = () => {
      if (!falling) return void s.each.delete(hang);
      hime.pos.copy(q).add(V(0, 0.36 + 0.05 * sin(s.time * 2.7), 0));
      hime.up.set(0.1 * sin(s.time * 1.9), 1, 0.06 * sin(s.time * 2.3)).normalize();
      if (s.time - told < 0.06) return;
      told = s.time;
      s.fx.sparks.emit(q.clone().add(V(R(-0.5, 0.5), R(0.4, 0.8), R(-0.4, 0.3))), V(0, R(3, 5), 0), { life: R(0.25, 0.4), w: 0.004, len: 0.09, power: R(0.3, 0.8), c: 0xbfd4ff, fall: 0, drag: 0 });
    };
    s.each.add(hang);
  }
  s.eye.cut(h.seen([0.35, y + 1.35, 12.4], [0, y + 1.12, Z], 33, { creep: [-0.05, 0, -0.16] }));
  s.run(s.fade(1, 0.4));
  yield 0.5;
  cameras(c, 4);
  yield 0.7;
  yield s.say("j_what") - 0.2;
  const bows = shut ? all : [ninja, guard, oni];
  s.eye.cut(h.seen([-0.5, y + 1.15, 9.3], [0.02, y + 0.98, Z], 38, { creep: [0.05, 0, -0.08] }));
  yield 0.3;
  yield s.say("j_sorry", ninja) - 1.3;
  yield* sorry_(c, 1.9, bows);
  s.snap(shut ? "幕の前で、お詫び" : "一名は、まだ落下中");
  yield 0.7;

  yield s.say("j_why") - 0.35;
  telop.classList.add("off");
  s.eye.cut(close(c, 0, { side: -0.3 }));
  ninja.feel({ ...looks.strain, open: 0.9, gx: 0 }, 20);
  yield 0.75;
  ninja.look(hime);
  yield 0.6;
  if (shut) {
    // Something behind them would still like to come out.
    s.eye.cut(h.seen([0.2, y + 1.2, 8.7], [0, y + 1.25, Z - 0.5], 38, { creep: [0, 0, -0.06] }));
    const bulge = { x: 0.2, k: 0 };
    for (const d of h.drapes) {
      const x0 = d.root.position.x;
      d.tug = (x, v) => 0.75 * bulge.k * exp(-((x + x0 - bulge.x) ** 2) / 0.7 - (v - 1.5) ** 2 / 1.1);
    }
    s.sound.play("croak", 0.7, undefined, { rate: 0.7 });
    yield* s.tween(0.5, (k) => (bulge.k = k), "over");
    for (const a of all) a.feel({ ...looks.alert, open: 1.2 }, 20);
    yield 0.5;
    hime.turn(yaw + PI, 14);
    yield 0.35;
    hime.layer("pull", { lo: 0.1, lu: 0.35, lf: 0.2, ro: 0.1, ru: 0.35, rf: 0.2, li: 0, lr: 0, ri: 0, rr: 0, bend: 0.1 }, 22);
    s.sound.play("silk", 0.8);
    yield* s.tween(0.3, (k) => (bulge.k = 1 - k), "in");
    yield 0.2;
    hime.layer("pull", null, 9);
    hime.turn(yaw, 14);
    for (const a of all) a.feel({ ...looks.sad }, 9);
    yield 0.6;
  } else {
    s.eye.cut(close(c, 1, { side: 0.2, up: 0.1, rise: 0.36, back: 2.8, fov: 32 }));
    s.subject = hime;
    s.sound.play("gust", 0.5, undefined, { rate: 1.1 });
    yield 0.5;
    yield* s.speak("j_still", 0.3, hime);
    hime.feel({ ...looks.smug }, 9);
    yield 0.4;
  }
  // Which leaves him.
  s.subject = oni;
  s.eye.cut(h.seen([0.7, y + 1.4, 8.6], [1.15, y + 1.24, Z], 34, { creep: [0.03, 0, -0.06] }));
  for (const a of all) if (a !== oni) a.look(oni);
  yield 0.7;
  oni.look();
  const memo = slab(s.matter({ color: 0xfbf7ea }), [0.26, 0.34, 0.006], [0, 0, 0]);
  s.add(memo);
  const hold: Part = { lo: 0.02, lu: -0.12, lf: 0.78, li: 0.8, lr: 1, lh: 1, ro: 0.02, ru: -0.12, rf: 0.78, ri: 0.8, rr: 1, rh: 1, nod: 0.16 };
  const read = () => {
    memo.position.addVectors(oni.p.where("handL", V()), oni.p.where("handR", V())).multiplyScalar(0.5).add(V(0, 0.08, 0));
    memo.rotation.set(-0.35, yaw, 0, "YXZ");
  };
  s.each.add(read);
  if (by !== "GOMA") oni.layer("read", hold, 14);
  else memo.visible = false;
  s.sound.play("silk", 0.4);
  yield 0.55;
  s.eye.cut(by === "VIVID" ? h.seen([1.5, y + 1.75, 8.6], [1.7, y + 1.4, Z], 38, { creep: [0, 0, -0.05] }) : close(c, 3, { side: -0.4, back: 3.2, fov: 34 }));
  manner.say?.(c);
  const line = ("j_" + by.toLowerCase()) as "j_poo",
    time = s.say(line, oni);
  yield time * 0.45;
  s.snap("原因について", me);
  yield time * 0.55 - 0.1;
  s.each.delete(read);
  memo.visible = false;
  oni.layer("read", null, 12);
  s.eye.cut(h.seen([-0.3, y + 1.25, 9.6], [0.3, y + 1.05, Z], 38, { creep: [0.03, 0, -0.05] }));
  yield* manner.after(c);
  yield 0.25;
  for (const a of all) a.look();
  yield* sorry_(c, 1.5, bows);
  yield 0.5;

  if (shut) {
    // And now of all times.
    const { toad } = s.cast,
      b = toad.p.beast!;
    s.eye.cut(h.seen([-0.9, y + 1.9, 13], [0, y + 2.1, 3], 42, { creep: [0.06, 0, -0.1] }));
    yield 0.5;
    s.sound.play("clap", 0.9, undefined, { rate: 1.2, vary: 0 });
    yield 0.35;
    s.sound.play("clap", 1, undefined, { rate: 1.05, vary: 0 });
    toad.shown = true;
    yield* s.tween(1.1, (k) => h.drapes.forEach((d) => ((d.tug = undefined), (d.k = 1 - k))), "soft");
    b.want.grin = 1;
    s.sound.play("croak", 0.9, undefined, { rate: 0.75 });
    s.sound.play("cheer", 0.7, undefined, { vary: 0 });
    shower(s, h.spot(0, FRONT - 0.6, TALL), 90, { size: [0.06, 0.042], colours: [0xe8564a, 0xf6c445, 0xf7efe0, 0x6db48c], spread: [2.8, 1, 0.8], fall: [0.6, 1], floor: s.floor });
    yield 0.55;
    for (const a of all) a.turn(yaw + PI, 9);
    yield 1.1;
    s.snap("いま、開いた");
    b.wink(0);
    yield 1.0;
    s.sound.play("whoosh", 0.7);
    s.sound.play("silk", 0.9);
    yield* s.tween(0.4, (k) => h.drapes.forEach((d) => (d.k = k)), "in");
    s.sound.play("clap", 0.6, undefined, { rate: 0.9 });
    yield 0.6;
    for (const a of all) (a.turn(yaw, 9), a.feel({ ...looks.shock }, 14));
    yield 0.8;
  } else {
    // Which is when she gets there.
    s.eye.cut(h.seen([-0.5, y + 1.05, 8.4], [-0.55, y + 0.95, Z], 36, { creep: [0, 0, -0.05] }));
    s.subject = hime;
    yield 0.7;
    hime.feel({ ...looks.shock, mouth: 0.6 }, 40);
    s.say("slip", hime);
    falling = false;
    yield;
    const from = hime.pos.y;
    hime.up.set(0, 1, 0);
    yield* s.tween(0.24, (k) => (hime.pos.y = from - 0.95 * k), "in");
    still();
    hime.layer("flail", null, 99);
    s.sound.play("heavy", 1, hime.pos, { rate: 0.9 });
    s.sound.play("thud", 1, hime.pos);
    s.eye.kick(0.6);
    s.fx.dust(at(X[1], Z + 0.2, 0.5), 18, { spread: 0.8, up: 0.7, alpha: 0.4 });
    s.run(s.tween(0.5, (k) => {
      plates[1].position.y = c.top + 0.3 * 4 * k * (1 - k) - c.top * k * k;
      plates[1].position.z = 0.2 + 0.35 * k;
      plates[1].rotation.x = -5 * k;
    }, "line"));
    s.run(s.tween(0.4, (k) => (table.rotation.x = 0.03 * sin(k * 16) * exp(-k * 4)), "line"));
    for (const a of [ninja, guard, oni]) (a.look(at(X[1], Z, 0.1)), a.feel({ ...looks.shock }, 30));
    yield 0.35;
    cameras(c, 3);
    yield 1.0;
    // In one piece, and she will be having words with somebody.
    hime.put(at(X[1], Z), yaw);
    hime.play({ ...neat, lo: 0.12, lu: 0.1, lf: 0.55, ro: 0.12, ru: 0.1, rf: 0.55 }, 0.01);
    hime.pos.y -= 0.8;
    hime.feel({ ...looks.strain, open: 0.75, brow: -0.6, blush: 0.6 }, 60);
    const low = hime.pos.y;
    yield* s.tween(0.7, (k) => (hime.pos.y = low + 0.8 * k), "soft");
    s.snap("ただいま、着きました");
    yield 0.9;
    for (const a of [ninja, guard, oni]) (a.look(hime), a.feel({ ...looks.sad }, 20));
    yield 0.3;
  }
  telop.classList.remove("off");
  s.eye.cut(h.seen([0.35, y + 1.35, 12.2], [0, y + 1.3, Z], 34, { creep: [0, 0.02, 0.1] }));
  s.run(sorry_(c, 2.6, shut ? all : [ninja, guard, oni]));
  yield 0.5;
  telop.gone();
  s.sound.play("drum", 0.8, undefined, { rate: 0.7 });
  s.hud.clear(shut ? "開演未定" : "上映中止", shut ? "幕は、いま、直しております" : "続きは、いま、作っております");
  yield 3.0;
  s.snap("関係者一同");
  yield 0.4;
  yield* s.fade(0, 1.2);
  s.hud.clear(null);
  still();
}

// --- the two of them, as acts ------------------------------------------------------------------------
const culprit = (s: Stage): Maker => s.gags.find((g) => g.finale)?.maker ?? "WILD";
function* arrive(s: Stage): Script {
  for (const n of ["guard", "oni", "toad"]) yield* s.call(n);
  yield* s.enter(place);
  s.eye.box = undefined;
  if (s.node.shade) s.node.shade.visible = false;
  meadow(s, 0.7);
  s.hud.film(true);
  s.sound.bed("hall", 0);
  s.sound.bed("flame", 0);
  s.sound.bed("night", 0.8);
  s.sound.cue(undefined, { out: 0.2 });
}
/** After it has stopped. */
export function* sorry(s: Stage): Script {
  yield* arrive(s);
  const h = house(s, "お 詫 び");
  yield* conference(furnish(s, h, pitch(s, h)), false, culprit(s));
}

/** Where they stand while they are holding it shut: her side and his. */
const grip: Part = { bend: 0.12, pitch: -0.12, lo: 0.2, lu: 0.16, lf: 0.66, li: 1, lr: 1, lh: 1, ro: 0.2, ru: 0.16, rf: 0.66, ri: 1, rr: 1, rh: 1 };
/** Instead of all of it. */
export function* curtain(s: Stage): Script {
  yield* arrive(s);
  const { ninja, princess: hime, guard, oni, toad } = s.cast,
    h = house(s, "忍 屋　一 座", true),
    base = pitch(s, h),
    yaw = h.g.rotation.y,
    b = toad.p.beast!,
    // Who is at which side of the gap, how far behind the cloth, and how high.
    ranks: [a: Actor, x: number, z: number][] = [[ninja, -0.34, 2.95], [hime, 0.3, 3.0], [guard, -0.12, 2.4], [oni, 0.46, 2.0]],
    gap = { k: 0 },
    bumps = [0, 1, 2].map(() => ({ x: 0, y: 1, k: 0 }));
  toad.shown = true;
  toad.put(h.spot(0, -0.8), yaw);
  toad.p.root.scale.setScalar(0.86);
  for (const [a, x, z] of ranks) {
    a.shown = true;
    // One of them has had to find something to stand on.
    a.put(h.spot(x, z, a === guard ? 0.66 : 0.03), yaw);
    a.play(grip, 0.01);
    a.layer("pull", (t) => ({ side: 0.05 * sin(t * 17), pitch: -0.12 - 0.05 * sin(t * 9), y: 0.01 * sin(t * 21) }), 60);
    a.feel({ ...looks.strain, open: 0.8 }, 60);
  }
  s.floor = h.spot(0, 0).y;
  s.fx.torch = { at: h.spot(0, FRONT + 2.6, 2.2), c: new T.Color(0xffc48a), k: 2 };
  h.drapes.forEach((d, i) => {
    const x0 = d.root.position.x,
      edge = i ? 1 : -1;
    d.tug = (x, y) => bumps.reduce((n, o) => n + o.k * exp(-((x + x0 - o.x) ** 2) / 0.35 - (y - o.y) ** 2 / 0.45), 0);
    // Gathered in at the height of eight fists.
    d.haul = (x, y) => -edge * 0.34 * gap.k * exp(-((y - 0.75) ** 2) / 0.22) * smoothstep(1.2 - edge * (x + x0), 0, 1.1);
  });
  /** So far open, in metres. */
  const open = (m: number) => {
    gap.k = Math.min(1, m / 0.5);
    for (const d of h.drapes) d.k = 1 - m / 2 / (0.9 * (WIDE / 2));
  };
  const strain = s.run(
    (function* (): Script {
      for (;;) {
        s.sound.play("creak", 0.5 * gap.k, undefined, { rate: R(0.8, 1.3) });
        s.sound.play("rope", 0.4 * gap.k, undefined, { rate: R(0.7, 0.9) });
        yield R(0.35, 0.6);
      }
    })(),
  );
  // Whatever they put into it, all at once.
  const din = function* (): Script {
    const all = ["moo", "rooster", "goat", "quack1", "tootlong", "crash", "splat", "snore"];
    for (let i = 0; ; i++) {
      const o = bumps[i % 3];
      Object.assign(o, { x: R(-2.6, 2.6), y: R(0.5, 2.6) });
      s.sound.play(all[i % all.length], 0.6, h.spot(o.x, 2), { vary: 0.06 });
      s.run(
        (function* (): Script {
          yield* s.tween(0.14, (k) => (o.k = 0.5 * k), "out");
          yield* s.tween(0.4, (k) => (o.k = 0.5 * (1 - k)));
        })(),
      );
      yield R(0.42, 0.7);
    }
  };
  s.subject = hime;
  open(0);

  // --- the hour has come
  s.eye.cut(h.seen([-2.1, 1.35, 14], [0, 2.75, 0], 40, { creep: [0.16, 0, -0.5] }));
  s.run(s.fade(1, 0.5));
  yield 0.6;
  s.hud.title("忍、参る。", "からくり屋敷　姫救出の巻");
  yield* clappers(s, 12, 0.34, 0.06);
  s.sound.play("cheer", 0.6, undefined, { vary: 0 });
  yield 0.9;
  // PLAY
  s.hud.film(false);
  s.hud.place(0, "開演");
  s.hud.goal("幕が開くまで、お待ちください");
  s.eye.cut(h.seen([0, 1.5, 9.4], [0, 1.75, 0], 44, { creep: [0, 0, -0.1] }));
  s.hud.ask("幕", "幕を開ける", 0.7);
  yield 0.75;
  s.hud.press();
  s.sound.play("gears", 0.5);
  yield* s.tween(0.45, (k) => open(0.17 * k), "out");
  yield 0.5;
  s.sound.play("silk", 0.9);
  yield* s.tween(0.12, (k) => open(0.17 * (1 - k)), "in");
  yield 0.9;
  // Again, and harder.
  s.hud.ask("幕", "もう一度、幕を開ける", 0.6);
  yield 0.65;
  s.hud.press();
  const noise = s.run(din());
  yield* s.tween(0.6, (k) => open(0.3 * k), "out");
  yield* s.tween(0.35, (k) => open(lerp(0.3, 0.12, k)));
  yield* s.tween(0.45, (k) => open(lerp(0.12, 0.42, k)), "out");
  yield* s.tween(0.3, (k) => open(lerp(0.42, 0.2, k)));
  yield 0.35;
  // It can be seen who is on the other end.
  s.hud.film(true);
  s.eye.cut(h.seen([0.1, 1.35, 6.9], [0, 1.02, 3], 42, { creep: [0, 0, -0.12] }));
  yield* s.tween(0.8, (k) => open(lerp(0.2, 1.15, k)), "out");
  s.run(
    (function* (): Script {
      for (let t = 0; !noise.done; t += s.dt) {
        open(1.15 + 0.1 * sin(t * 6));
        yield;
      }
    })(),
  );
  yield 1.3;
  s.snap("四人がかり");
  yield 0.6;
  // They become aware of the audience.
  s.stop(noise);
  s.stop(strain);
  for (const [a] of ranks) {
    a.layer("pull", null, 40);
    a.look(s.eye.cam.position.clone());
    a.feel({ ...looks.shock, open: 1.3, iris: 0.55 }, 40);
  }
  yield 1.25;
  ninja.feel({ ...looks.strain, open: 0.9, smile: 0.7, blush: 0.5 }, 12);
  hime.feel({ ...looks.joy, open: 0.9, mouth: 0.1 }, 12);
  yield 0.7;
  s.sound.play("silk", 0.6);
  yield* s.tween(1.2, (k) => open(1.15 * (1 - k)), "soft");
  yield 0.8;
  // One of the contents gets a wing out.
  s.eye.cut(h.seen([0.25, 0.95, 6.7], [0, 0.62, 3.4], 40, { creep: [0, 0, -0.06] }));
  const bird = duck(s, 1.35).root;
  s.add(bird);
  bird.position.copy(h.spot(0.02, FRONT - 0.1));
  bird.rotation.y = yaw;
  s.sound.play("quack2", 0.9, bird.position);
  yield* s.tween(0.35, (k) => (open(0.3 * k), bird.position.copy(h.spot(0.02, lerp(FRONT - 0.35, FRONT + 0.05, k)))), "out");
  yield 0.8;
  s.sound.play("whoosh", 0.6);
  s.sound.play("quack1", 0.8, bird.position, { rate: 1.3 });
  yield* s.tween(0.14, (k) => bird.position.copy(h.spot(0.02, lerp(FRONT + 0.05, FRONT - 0.9, k))), "in");
  bird.visible = false;
  yield* s.tween(0.12, (k) => open(0.3 * (1 - k)), "in");
  s.sound.play("clap", 0.4, undefined, { rate: 0.8 });
  yield 1.1;
  // And that is that.
  s.eye.cut(h.seen([0, 1.35, 8.8], [0, 1.0, 3], 40, { creep: [0, 0, 0.05] }));
  ranks.forEach(([a], i) => {
    const x = [-0.5, 0.5, -1.5, 1.6][i];
    a.look();
    a.put(h.spot(Math.sign(x) * (WIDE / 2 + 0.3), FRONT + 0.02), yaw);
    a.play({ bend: 0.24, nod: 0.3, lo: 0.04, lu: -0.95, lf: 0.05, ro: 0.04, ru: -0.95, rf: 0.05 }, 0.01);
    a.feel({ ...looks.sad }, 60);
    a.shown = false;
    s.run(s.after(i > 1 ? 0.55 : 0, () => ((a.shown = true), a.start([h.spot(x, FRONT + 0.02)], { gait: "walk", speed: 1.5 }))));
  });
  yield 0.7;
  yield () => ranks.every(([a]) => !a.moving);
  for (const [a] of ranks) a.turn(yaw, 9);
  yield 0.9;
  yield* s.fade(0, 0.35);
  toad.shown = false;
  yield 0.2;
  for (const d of h.drapes) d.haul = d.tug = undefined;
  Object.assign(b.want, { sink: 0.1 });
  yield* conference(furnish(s, h, base), true, culprit(s));
}

/** Who has to answer for it, and with what. */
export function stopped({ ending, blame }: Delivery): Gag[] {
  if ((ending !== "halt" && ending !== "curtain") || !blame) return [];
  const { audio = [], stock } = manners[blame],
    shut = ending === "curtain";
  return [
    {
      job: "finish",
      maker: blame,
      size: 3,
      finale: true,
      outer: shut ? [] : ["shaft.fall"],
      beats: shut ? {} : { "shaft.fall": halt },
      figures: shut ? [["guard", "guard"], ["oni", "oni"], ["toad", "toad"]] : [],
      audio: [...new Set(["shutter", "say_j_what", "say_j_sorry", "say_j_why", "say_j_" + blame.toLowerCase(), ...(shut ? ["cheer", "moo", "rooster", "goat", "quack1", "quack2", "tootlong", "splat", "snore"] : ["say_j_still"]), ...audio])],
      stock: (s) => [house(s).g, new Drape(s, 1, 1, 1).root, s.props.make("mic"), ...samples(s), ...(shut ? [duck(s, 0.4).root] : []), ...(stock?.(s) ?? [])],
    },
  ];
}
