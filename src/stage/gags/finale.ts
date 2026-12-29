// Whoever left the deepest mark on the film also decides what rises out of the water. The call is
// the same one, and so are the seal, the pillar of spray, the music and everything that is said.
import * as T from "three";
import type { Ending } from "../../job";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { clamp, damp, lerp, light, R, smoothstep, V } from "../acts/kit";
import type { Hop } from "../acts/mount";
import { borrow, gothic, print, samples, slab } from "./kit";

const { sin, cos, abs, max, PI } = Math;
const Y = V(0, 1, 0);

/** Not everything hops. Some of it proceeds. */
function proceed(s: Stage, hop: Hop, o: { sway: number; bob: number; pace: number; start?: () => void }) {
  const { toad } = hop,
    b = toad.p.beast!,
    leap = hop.leap.bind(hop);
  let told = 0;
  hop.leap = function* (to: number, high: number, time: number, rest = 0.2): Script {
    // Except at the very end, for the moon's sake.
    if (high > 10) return yield* leap(to, high, time, rest);
    const from = hop.at;
    b.speed = 7;
    Object.assign(b.want, { sink: 0.1, fly: 0, spread: 0, pitch: 0 });
    o.start?.();
    yield* s.tween(
      rest + time,
      (k) => {
        hop.at = lerp(from, to, k);
        hop.air = 0;
        toad.yaw = hop.way(hop.at, toad.pos) + 0.1 * o.sway * sin(s.time * o.pace);
        toad.pos.y += o.bob * (1 + sin(s.time * o.pace * 1.7));
        b.want.roll = 0.09 * o.sway * sin(s.time * o.pace + 1);
        // The grass lies down for it all the same.
        if (s.time - told > 0.4) hop.landed?.(toad.pos, 0.32), (told = s.time);
      },
      "line",
    );
  };
}

// --- Brown Intelligence ------------------------------------------------------------------------
/** What the great and holy have behind them in paintings. */
function halo(s: Stage, toad: Actor, size = 11) {
  const map = s.paint("halo", 1024, 1024, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, 1024, 1024);
    g.translate(512, 512);
    const glow = g.createRadialGradient(0, 0, 40, 0, 0, 505);
    for (const [k, c] of [[0, "#ffe9b0b0"], [0.35, "#ffb64a66"], [0.7, "#c9701a26"], [1, "#00000000"]] as const) glow.addColorStop(k, c);
    g.fillStyle = glow;
    g.fillRect(-512, -512, 1024, 1024);
    for (let i = 0; i < 72; i++) {
      const long = i % 6 === 0 ? 508 : i % 2 ? 330 : 410,
        w = i % 6 === 0 ? 0.021 : 0.012;
      g.save();
      g.rotate((i / 72) * PI * 2);
      const ray = g.createLinearGradient(150, 0, long, 0);
      ray.addColorStop(0, "#fff3cfe0");
      ray.addColorStop(1, "#ffb84800");
      g.fillStyle = ray;
      g.beginPath();
      g.moveTo(150, -150 * w * 0.8);
      g.lineTo(long, -long * w);
      g.lineTo(long, long * w);
      g.lineTo(150, 150 * w * 0.8);
      g.fill();
      g.restore();
    }
    g.strokeStyle = "#ffe2a0";
    for (const [r, w] of [[262, 9], [242, 3]] as const) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
  });
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ ...light, map, color: new T.Color(0xffc561) })),
    at = V(),
    away = V();
  m.renderOrder = 1;
  m.frustumCulled = false;
  s.add(m);
  s.each.add(() => {
    const k = toad.p.root.scale.x,
      { cam } = s.eye;
    m.visible = toad.shown;
    // Square to whoever is looking, and always on the far side.
    at.copy(toad.pos).add(V(0, 2.5 * k, 0));
    away.subVectors(at, cam.position).normalize();
    m.position.copy(at).addScaledVector(away, 2.4 * k);
    m.quaternion.copy(cam.quaternion);
    m.rotateZ(s.time * 0.09);
    m.scale.setScalar(size * k * (1 + 0.02 * sin(s.time * 1.9)));
  });
  return m;
}
/** Gold gives back what light there is, and here a little more. */
const gild = (a: Actor) => {
  for (const m of a.p.materials) {
    const g = m as T.MeshStandardMaterial;
    if (!g.emissive) continue;
    g.emissive.set(0x7a4400);
    g.emissiveIntensity = 0.34;
  }
};
const shimmer = (s: Stage, toad: Actor) =>
  s.each.add(() => {
    if (!toad.shown || Math.random() > 0.4) return;
    const k = toad.p.root.scale.x,
      a = R(0, 6.28),
      r = R(1.2, 2.3) * k;
    s.fx.sparks.emit(V(toad.pos.x + cos(a) * r, toad.pos.y + R(0.4, 3.6) * k, toad.pos.z + sin(a) * r), V(0, R(0.2, 0.7), 0), { life: R(0.5, 1.1), w: R(0.008, 0.018), len: 0.004, power: R(1, 2.6), c: 0xffdf96, fall: 0, drag: 0.5 });
  });
const poo: Gag = {
  job: "finish",
  maker: "POO",
  size: 3,
  finale: true,
  guise: { toad: "coil" },
  stills: { 大蝦蟇: "後光", 月夜: "たぶん、月" },
  audio: ["toot1", "toot2", "toot3", "tootlong", "splat", "sparkle"],
  sounds: {
    croak: (play, gain, at, o) => ((o?.rate ?? 1) < 0.65 ? play("tootlong", gain, at, { rate: 0.72, vary: 0, wet: 0.5 }) : play(`toot${1 + Math.floor(Math.random() * 3)}`, gain * 0.9, at, { rate: 0.8, vary: 0.08, wet: 0.4 })),
    // It has no eyes to shut, and no tongue.
    slurp: (play, gain, at) => (gain > 0.6 ? play("splat", 1, at, { rate: 0.85, vary: 0 }) : play("sparkle", 0.35, at, { rate: 1.2, vary: 0.1 })),
  },
  stock: (s) => [s.props.make("goldcoil"), new T.Mesh(new T.PlaneGeometry(0.1, 0.1), new T.MeshBasicMaterial({ ...light, map: s.paint("dot", 4, 4, () => {}) }))],
  beats: {
    *"cliff.rise"(s, play) {
      yield* play();
      gild(s.cast.toad);
      halo(s, s.cast.toad);
      shimmer(s, s.cast.toad);
      s.run(s.after(1.0, () => s.sound.play("sparkle", 0.8, undefined, { vary: 0 })));
    },
    // Instead of a tongue, something of the same kind, only fresher.
    *"cliff.tongue"(s, play, { tongue }) {
      yield* play();
      const { oni, toad } = s.cast,
        lump = s.props.make("goldcoil"),
        from = toad.p.where("chest", V(), 0, 1.1, 1.4),
        to = V();
      tongue.root.removeFromParent();
      lump.scale.setScalar(0.62);
      lump.visible = false;
      s.add(lump);
      const fly = () => {
        const { k } = tongue;
        lump.visible = k > 0.01;
        if (!lump.visible) return;
        tongue.to(to);
        lump.position.lerpVectors(from, to, k).add(V(0, 0.9 * sin(PI * k), 0));
        lump.rotation.set(k * 7, 0, k * 3);
        if (k < 0.99) return;
        // Which is where it stays.
        s.each.delete(fly);
        lump.position.copy(to).add(V(0, 0, 0.02));
        const { head } = oni.p.bones;
        lump.quaternion.setFromUnitVectors(Y, V(0.05, 0.12, 1).normalize().applyQuaternion(head.getWorldQuaternion(new T.Quaternion())));
        lump.updateWorldMatrix(true, false);
        head.attach(lump);
      };
      s.each.add(fly);
    },
    *"away.seat"(s, play, { hop }) {
      yield* play();
      const { toad } = s.cast;
      Object.assign(s.hud.words, { 跳: "滑", 跳べ: "滑れ", "大蝦蟇・跳躍": "例のもの・滑走", "姫、無事に里へ": "姫、無事に里へ。何に乗って、とは言わない。" });
      gild(toad);
      halo(s, toad, 10);
      shimmer(s, toad);
      proceed(s, hop, { sway: 1, bob: 0.03, pace: 2.6, start: () => s.sound.play("silk", 0.55, toad.pos, { rate: 0.55, vary: 0.1 }) });
      // Where the other one winked.
      const b = toad.p.beast!;
      b.wink = () => {
        s.fx.flash(toad.p.where("head", V(), 0, 0.6, 0.6), 0xffe2a0, 2.4, 5);
        s.sound.play("sparkle", 0.6, toad.pos);
      };
    },
  },
};

// --- Wild Computing ----------------------------------------------------------------------------
/** Six more, for a house-sized mother about the size of a person. */
class Brood {
  private all: { root: T.Object3D; at: T.Vector3; yaw: number; n: number }[] = [];
  private past: { t: number; u: number; at: T.Vector3; yaw: number; lift: number }[] = [];
  private fresh = true;
  get size() {
    return this.all.length;
  }
  /** In single file, as many seconds behind as they are down the line. */
  file = false;
  constructor(
    private s: Stage,
    private mum: Actor,
    private hop?: Hop,
  ) {
    const g = new T.Group();
    for (let i = 0; i < (s.lens.tier.crowd ? 6 : 3); i++) {
      const root = s.props.make("duckling");
      root.scale.setScalar([5.6, 5.1, 5.4, 4.9, 5.3, 4.6][i]);
      g.add(root);
      this.all.push({ root, at: V(), yaw: 0, n: R(0, 6) });
    }
    s.add(g);
    s.each.add((dt) => this.update(dt));
  }
  private want(i: number, at: T.Vector3) {
    const { mum, past, hop, s } = this,
      j = i >> 1,
      side = i % 2 ? -1 : 1;
    if (hop) {
      // Along the road, each over the same ground a little later, and as high.
      const u = hop.at - 0.071 - 0.036 * i,
        yaw = hop.way(u, at);
      let k = past.length - 1;
      while (k > 0 && past[k].u > u) k--;
      at.y += past[k]?.lift ?? 0;
      return yaw;
    }
    if (this.file) {
      const t = s.time - 0.17 * (i + 1);
      let k = past.length - 1;
      while (k > 0 && past[k].t > t) k--;
      at.copy(past[k].at);
      return past[k].yaw;
    }
    // Either side of her, looking at whatever she is looking at.
    at.set(side * (2.75 + 0.8 * j), 0, 1.5 - 1.5 * j).applyAxisAngle(Y, mum.yaw).add(mum.pos);
    return mum.yaw - side * 0.18;
  }
  private update(dt: number) {
    const { mum, past, hop, s } = this,
      last = past[past.length - 1],
      road = V();
    if (last && (last.at.distanceTo(mum.pos) > 5 || (hop && hop.at < last.u - 0.02))) {
      past.length = 0;
      this.fresh = true;
    }
    if (hop) hop.way(hop.at, road);
    past.push({ t: s.time, u: hop?.at ?? 0, at: mum.pos.clone(), yaw: mum.yaw, lift: mum.pos.y - road.y });
    if (past.length > 260) past.shift();
    const p = V();
    this.all.forEach((b, i) => {
      const yaw = this.want(i, p);
      b.root.visible = mum.shown;
      const k = this.fresh ? 1 : 1 - Math.exp(-(hop || this.file ? 14 : 5.5 - 0.6 * i) * dt);
      b.at.lerp(p, k);
      b.yaw = this.fresh ? yaw : damp(b.yaw, yaw, 8, dt);
      b.n += dt * (hop ? 8.5 : 6);
      const down = b.at.y < 0.4 && !this.file;
      b.root.position.copy(b.at);
      b.root.position.y += down || hop ? 0.09 * abs(sin(b.n)) : 0.16 * sin(b.n * 0.55 + i);
      b.root.rotation.set(0, b.yaw, 0.11 * sin(b.n));
      if (Math.random() < dt * 0.16) s.sound.play(`peep${1 + Math.floor(Math.random() * 3)}`, 0.35, b.at, { rate: 0.82, vary: 0.12 });
    });
    this.fresh = false;
  }
}
const wild: Gag = {
  job: "finish",
  maker: "WILD",
  size: 3,
  finale: true,
  guise: { toad: "duck" },
  stills: { 大蝦蟇: "大鴨", 月夜: "一列で、里へ" },
  audio: ["quack1", "quack2", "quack3", "peep1", "peep2", "peep3", "stick", "puni"],
  sounds: {
    croak: (play, gain, at, o) => play((o?.rate ?? 1) < 0.65 ? "quack1" : `quack${2 + Math.floor(Math.random() * 2)}`, gain, at, { rate: (o?.rate ?? 1) < 0.65 ? 0.42 : 0.55, vary: 0.05, wet: 0.4 }),
    slurp: (play, gain, at) => (gain > 0.6 ? play("stick", 1, at, { rate: 0.7, vary: 0 }) : play("puni", 0.25, at, { rate: 1.6, vary: 0.1 })),
  },
  stock: (s) => [s.props.make("duckling")],
  beats: {
    *"cliff.rise"(s, play) {
      yield* play();
      const { toad, oni } = s.cast;
      brood = new Brood(s, toad);
      s.run(
        (function* (): Script {
          // From where he stands: there is more of this one, and most of that is neck.
          yield () => s.subject === oni;
          const giveBack = borrow(s, (q, t) => {
            const up = smoothstep(toad.pos.y, -10, 2.4);
            q.at.set(-2.95, 0.5 + 0.03 * t, 2.3);
            q.to.set(-0.1, lerp(1.7, 5.3, up), 9.6);
            q.fov = 66;
          });
          yield () => toad.pos.y > 1;
          // It has a look at who that is.
          Object.assign(toad.p.beast!.want, { head: 0.34 });
          yield () => s.subject !== oni;
          giveBack();
        })(),
      );
    },
    // It has no tongue to speak of. What it has is in front.
    *"cliff.tongue"(s, play, { tongue }) {
      yield* play();
      const b = s.cast.toad.p.beast!;
      tongue.root.removeFromParent();
      let hit = false;
      s.run(
        (function* (): Script {
          yield () => tongue.k > 0;
          for (; !hit || tongue.k > 0; ) {
            hit ||= tongue.k > 0.99;
            Object.assign(b.want, { head: 0.66 * tongue.k, sink: 0.5 * tongue.k, gape: 0.7 * (1 - tongue.k) });
            yield;
          }
        })(),
      );
    },
    *"cliff.bye"(s, play) {
      yield* play();
      const { toad } = s.cast;
      s.run(
        (function* (): Script {
          yield () => toad.pos.y > 0.7;
          if (brood) brood.file = true;
        })(),
      );
    },
    *"away.seat"(s, play, { hop }) {
      yield* play();
      const { toad } = s.cast;
      proceed(s, hop, { sway: 0.7, bob: 0.07, pace: 2.1, start: () => s.sound.play("gust", 0.4, toad.pos, { rate: 0.75, vary: 0.1 }) });
      brood = new Brood(s, toad, hop);
      Object.assign(s.hud.words, { 跳: "泳", 跳べ: "進め", "大蝦蟇・跳躍": "大鴨・遊泳", "姫、無事に里へ": `姫と、鴨${brood.size > 3 ? "七" : "四"}羽、無事に里へ` });
    },
  },
};
let brood: Brood | undefined;

// --- Deadline Dynamics ---------------------------------------------------------------------------
const W = 1.62,
  H = 3.04,
  L = 1.95,
  INK = "#20262c",
  PALE = "#c9ced3";
/** What it is going to be, once somebody has the time. */
function labels(s: Stage, toad: Actor) {
  const g = new T.Group(),
    b = toad.p.beast!;
  /** A piece of paper on one of its sides. */
  const sheet = (name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const m = print(s, s.paint(`tbd-${name}`, Math.round(w * 190), Math.round(h * 190), (c) => draw(c, w * 190, h * 190)), w, h, 0.17, { roughness: 0.75 });
    g.add(m);
    return m;
  };
  const card = (text: string, size: number, sub?: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = PALE;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#5d666f";
    c.lineWidth = 9;
    c.setLineDash([26, 15]);
    c.strokeRect(10, 10, w - 20, h - 20);
    c.setLineDash([]);
    c.fillStyle = INK;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `900 ${size}px ${gothic}`;
    c.fillText(text, w / 2 + (/）$/.test(text) ? size * 0.12 : 0), h * (sub ? 0.4 : 0.53), w - 44);
    if (!sub) return;
    c.fillStyle = "#4a545d";
    c.font = `700 ${size * 0.33}px ${gothic}`;
    c.fillText(sub, w / 2, h * 0.76, w - 60);
  };
  const on = (m: T.Object3D, x: number, y: number, z: number, turn: number, tip = 0) => {
    m.position.set(x, y, z - 0.35);
    m.rotation.set(tip, turn, 0, "YXZ");
    return m;
  };
  const front = L + 0.014;
  // Eyes that can be shut, and a mouth with an expression: as text, for the time being. The eyes
  // are boxes of their own, on top, which is as far as anyone got with the likeness.
  const grey = s.matter({
    roughness: 0.7,
    map: s.paint("tbd-grey", 128, 128, (c) => {
      for (let i = 0; i < 9; i++) (c.fillStyle = i % 2 ? "#888b94" : "#989ba3"), c.fillRect((i % 3) * 43, ((i / 3) | 0) * 43, 43, 43);
      c.strokeStyle = "#555963";
      c.lineWidth = 9;
      c.strokeRect(0, 0, 128, 128);
    }),
  });
  const pair = new T.Group();
  pair.name = "eyes";
  g.add(pair);
  const eyes = [1, -1].map((q) => {
    const both = ["目", "閉じた目"].map((t, i) => on(sheet(`eye${i}`, 0.74, 0.54, card(t, i ? 34 : 80)), 0.98 * q, H + 0.38, front - 0.04, 0));
    pair.add(slab(grey, [0.94, 0.72, 0.72], [0.98 * q, H + 0.38, L - 0.35 - 0.4]), ...both);
    return both;
  });
  const mouth = ["口", "開いた口", "笑顔"].map((t, i) => on(sheet(`mouth${i}`, 1.9, 0.56, card(t, i ? 60 : 76)), 0, 1.28, front, 0));
  on(sheet("name", 2.76, 0.86, card("かえる（仮）", 86)), 0, 2.34, front, 0);
  for (const q of [1, -1]) on(sheet("side", 2.9, 1.3, card("かえる（仮）", 98, "色と形は、あとで差し替えます")), (W + 0.014) * q, 1.9, 0, (PI / 2) * q);
  for (const q of [1, -1]) for (const z of [1.25, -1.2]) on(sheet("foot", 0.8, 0.5, card("足", 62)), (W + 0.014) * q, 0.42, z, (PI / 2) * q);
  on(sheet("rear", 2.6, 1.1, card("おしり（仮）", 92)), 0, 1.75, -front, PI);
  on(sheet("top", 1.9, 0.62, card("のる所", 74)), 0, H + 0.036, 1.35, PI, -PI / 2);
  g.position.copy(toad.p.rest.hips).negate();
  toad.p.bones.hips.add(g);
  const shut = [0, 0];
  b.wink = (side) => void (shut[side] = 0.42);
  s.each.add((dt) => {
    eyes.forEach(([open, closed], i) => {
      shut[i] = max(0, shut[i] - dt);
      closed.visible = shut[i] > 0;
      open.visible = !closed.visible;
    });
    const now = b.want.grin > 0.5 ? 2 : b.want.gape > 0.2 ? 1 : 0;
    mouth.forEach((m, i) => (m.visible = i === now));
  });
}
/** It does not give. It does not lean into a jump. It is a box. */
const rigid = (s: Stage, toad: Actor) =>
  s.run(
    (function* (): Script {
      const b = toad.p.beast!;
      for (;;) {
        for (const k of ["sink", "fly", "pitch", "roll", "head"] as const) b.want[k] = b.now[k] = 0;
        yield;
      }
    })(),
  );
const rush: Gag = {
  job: "finish",
  maker: "RUSH",
  size: 3,
  finale: true,
  guise: { toad: "box" },
  stills: { 大蝦蟇: "かえる（仮）", 月夜: "月夜（仮）" },
  audio: ["box", "r_gero", "r_pechi"],
  sounds: {
    croak: (play, gain, at, o) => play("r_gero", Math.min(1, gain * 1.15), at, { rate: (o?.rate ?? 1) < 0.65 ? 0.82 : 1, vary: 0.03, wet: 0.2 }),
    slurp: (play, gain, at) => gain < 0.6 && play("r_pechi", 0.4, at, { rate: 1.15, vary: 0.05 }),
  },
  stock: (s) => [...samples(s), slab(s.matter({ map: s.paint("dot", 4, 4, () => {}) }), [0.1, 0.1, 0.1], [0, 0, 0])],
  beats: {
    *"cliff.set"(s, play) {
      yield* play();
      yield* s.call("toad");
      labels(s, s.cast.toad);
    },
    *"cliff.rise"(s, play) {
      yield* play();
      const { toad, ninja, oni } = s.cast,
        eyes = toad.p.bones.hips.getObjectByName("eyes")!;
      rigid(s, toad);
      s.run(
        (function* (): Script {
          yield () => s.subject === oni;
          // They would be between the lens and the two up there.
          yield () => s.subject === ninja;
          eyes.visible = false;
          yield () => s.subject === oni;
          eyes.visible = true;
        })(),
      );
    },
    // It leans forward, to see better.
    *"cliff.tongue"(s, play, { tongue }) {
      yield* play();
      const { toad } = s.cast,
        k = toad.p.root.scale.x,
        reach = (L - 0.35) * k,
        f = V(sin(toad.yaw), 0, cos(toad.yaw)),
        edge = toad.pos.clone().addScaledVector(f, reach);
      tongue.root.removeFromParent();
      const tip = (a: number) => {
        toad.up.copy(Y).multiplyScalar(cos(a)).addScaledVector(f, sin(a));
        toad.pos.copy(edge).addScaledVector(f, -reach * cos(a)).setY(edge.y + reach * sin(a));
      };
      s.run(
        (function* (): Script {
          s.sound.play("creak", 0.7, edge, { rate: 0.7 });
          let hit = false,
            a = 0;
          for (let t = 0; !hit || tongue.k > 0.01; t += s.dt) {
            a = hit ? tongue.k * 1.0 : max(0.4 * smoothstep(t, 0.08, 0.62) ** 2, lerp(0.4, 1.0, tongue.k) * +(tongue.k > 0));
            tip(a);
            if (!hit && tongue.k > 0.99) {
              hit = true;
              s.sound.play("box", 1, edge, { rate: 0.8, vary: 0 });
            }
            yield;
          }
          toad.up.copy(Y);
          toad.pos.copy(edge).addScaledVector(f, -reach);
        })(),
      );
    },
    *"valley.set"(s, play) {
      yield* play();
      labels(s, s.cast.toad);
    },
    *"away.seat"(s, play, { hop }) {
      yield* play();
      Object.assign(s.hud.words, { 跳べ: "跳べ（仮）", "大蝦蟇・跳躍": "かえる（仮）・跳躍", "姫、無事に里へ": "姫、無事に里へ（仮）" });
      rigid(s, s.cast.toad);
      corners(s, hop);
    },
  },
};
/** It jumps well enough. It is the landing that has not been done yet. */
function corners(s: Stage, hop: Hop) {
  const { toad } = hop,
    leap = hop.leap.bind(hop),
    f = V();
  let side = 1,
    tilt = 0,
    turn = 0; // which jump this is
  const stand = (u: number, high: number, a: number) => {
    tilt = a;
    const yaw = (toad.yaw = hop.way(u, toad.pos));
    f.set(cos(yaw), 0, -sin(yaw));
    toad.up.copy(Y).multiplyScalar(cos(a)).addScaledVector(f, sin(a));
    toad.pos.y += high + W * abs(sin(a));
  };
  /** Down flat again, with a bump. */
  const settle = function* (time: number): Script {
    const from = tilt;
    if (abs(from) < 0.02) return;
    yield* s.tween(time, (k) => stand(hop.at, 0, from * (1 - k * k)), "line");
    s.sound.play("box", 0.4 + abs(from), toad.pos, { rate: 1.05, vary: 0.08 });
  };
  hop.leap = function* (to: number, high: number, time: number, rest = 0.2): Script {
    const mine = ++turn,
      from = hop.at;
    side = -side;
    if (high > 10) {
      yield* settle(rest * 0.6);
      toad.up.copy(Y);
      s.run(s.tween(time, (k) => (hop.way(hop.at, f), f.set(cos(toad.yaw), 0, -sin(toad.yaw)), toad.up.copy(Y).multiplyScalar(cos(0.42 * k)).addScaledVector(f, sin(0.42 * k))), "soft"));
      return yield* leap(to, high, time, rest * 0.4);
    }
    const bold = clamp(high / 4, 0.3, 1);
    const wait = s.time + rest;
    yield* settle(rest * 0.75);
    yield () => s.time >= wait;
    s.sound.play("whoosh", 0.35 * bold, toad.pos, { rate: 0.6, vary: 0.1 });
    yield* s.tween(
      time,
      (k) => {
        hop.at = lerp(from, to, k);
        hop.air = 4 * k * (1 - k);
        stand(hop.at, high * hop.air, side * 0.62 * bold * smoothstep(k, 0.2, 0.95));
      },
      "line",
    );
    hop.air = 0;
    // On its corner. There it stays, thinking.
    s.sound.play("box", 0.55 + 0.45 * bold, toad.pos, { rate: 0.78, vary: 0.06 });
    s.sound.play("land", 0.4, toad.pos, { rate: 0.8, vary: 0.1 });
    for (let i = 0; i < 9; i++) {
      const a = R(0, 6.28);
      s.fx.smoke.emit(V(toad.pos.x + cos(a) * 1.6, toad.pos.y + 0.15, toad.pos.z + sin(a) * 1.6), V(cos(a) * R(1.2, 3), R(0.3, 1), sin(a) * R(1.2, 3)), { life: R(0.8, 1.5), size: R(0.3, 0.55), grow: 1.3, alpha: 0.24, drag: 2.4, c: 0x9fb0c4 });
    }
    hop.landed?.(toad.pos, bold);
    s.run(
      (function* (): Script {
        yield 0.3;
        if (turn === mine) yield* settle(0.2);
      })(),
    );
  };
}

export const finales: Partial<Record<Ending, Gag[]>> = { POO: [poo], WILD: [wild], RUSH: [rush] };
