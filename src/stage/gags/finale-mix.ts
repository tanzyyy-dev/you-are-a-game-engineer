// 大トリ MIX 3.5. It had one more file to merge, and the file was about dinner.
import * as T from "three";
import type { Actor } from "../actor";
import { fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Stage } from "../stage";
import { R, V } from "../acts/kit";
import { costume, DEEP, reseated, river } from "./finale-kit";
import { borrow, slab, wear } from "./kit";
import { proceed } from "./proceed";

const { sin, cos, PI } = Math;
/** How many times life size. The rim of the smaller one is a metre from its middle. */
const S = 2.15,
  BROTH = 0.5 * S;
/** What goes in, apart from the two of them. */
function filling(s: Stage) {
  const g = new T.Group(),
    m = (color: number, roughness = 0.6) => s.matter({ color, roughness }),
    white = m(0xf3efe2, 0.42),
    green = m(0x5f9a3c, 0.5),
    pale = m(0xe6edc9, 0.5),
    brown = m(0x6b4326, 0.7),
    orange = m(0xe8742a, 0.5),
    floats: { o: T.Object3D; y: number; from: number }[] = [];
  const put = (o: T.Object3D, x: number, z: number, y = 0, turn = 0) => {
    o.traverse((c) => void (c.castShadow = c.receiveShadow = true));
    o.position.set(x, BROTH + y, z);
    o.rotation.y = turn;
    g.add(o);
    floats.push({ o, y: BROTH + y, from: R(0, 6) });
  };
  const join = (...o: T.Object3D[]) => {
    const k = new T.Group();
    k.add(...o);
    return k;
  };
  const rod = (r: number, l: number, c: T.Material) => new T.Mesh(new T.CylinderGeometry(r, r, l, 20), c);
  // Leeks, tofu, mushrooms with a star cut into them, carrots cut like plum blossom.
  for (const [x, z, a] of [[1.35, 0.55, 0.5], [1.22, 0.85, 0.75], [-1.45, -0.1, 1.9], [-0.7, 1.4, 2.6]] as const) {
    const a_ = rod(0.12, 0.5, pale),
      b = rod(0.121, 0.24, green);
    a_.rotation.z = b.rotation.z = PI / 2;
    a_.position.x = -0.12;
    b.position.x = 0.25;
    put(join(a_, b), x, z, 0.03, a);
  }
  for (const [x, z, a] of [[-1.2, 0.72, 0.3], [-0.95, 1.02, -0.2], [1.3, -0.62, 0.5]] as const) put(slab(white, [0.44, 0.3, 0.44], [0, 0, 0]), x, z, 0, a), (g.children.at(-1)!.scale.set(0.44, 0.3, 0.44));
  for (const [x, z] of [[0.62, 1.42], [1.5, 0.02], [-1.35, -0.85]] as const) {
    const cap = new T.Mesh(new T.SphereGeometry(0.27, 28, 12, 0, 2 * PI, 0, PI / 2), brown),
      cuts = [0, 1, 2].map((i) => {
        const c = slab(white, [0.36, 0.02, 0.055], [0, 0.17, 0]);
        c.rotation.y = (i * PI) / 3;
        return c;
      });
    cap.scale.y = 0.62;
    put(join(cap, ...cuts), x, z, -0.02, R(0, 3));
  }
  const plum = new T.Shape();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * 2 * PI,
      r = 0.21 * (1 + 0.2 * Math.abs(cos(2.5 * a)));
    if (i) plum.lineTo(r * cos(a), r * sin(a));
    else plum.moveTo(r, 0);
  }
  const petal = new T.ExtrudeGeometry(plum, { depth: 0.07, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).rotateX(-PI / 2);
  for (const [x, z] of [[0.05, 1.6], [-1.62, 0.36], [1.0, 1.25], [-0.42, -1.55], [0.72, -1.4]] as const) put(new T.Mesh(petal, orange), x, z, 0, R(0, 6));
  s.each.add(() => floats.forEach(({ o, y, from }) => ((o.position.y = y + 0.025 * sin(s.time * 3 + from)), (o.rotation.z = 0.08 * sin(s.time * 2.2 + from)))));
  return g;
}
/** Serves two. */
function pot(s: Stage) {
  const { toad, ninja, princess: hime } = s.cast,
    g = new T.Group(),
    clay = s.props.make("donabe"),
    broth = new T.Mesh(new T.CircleGeometry(0.93 * S, 56).rotateX(-PI / 2), s.matter({ color: 0xc58a3a, roughness: 0.1, transparent: true, opacity: 0.86 }));
  clay.scale.setScalar(S);
  broth.position.y = BROTH;
  g.add(clay, broth, filling(s));
  costume(toad, g);
  // In up to the shoulders, on opposite sides, or side by side if that is what was asked for.
  reseated(s, toad, [ninja, hime], (_who, x, z) => [x * 1.55, BROTH - 0.42, Math.abs(x) > 0.1 ? 0.35 + z : z > -0.3 ? 0.62 : -0.62]);
  const heat = { k: 1 };
  let told = 0;
  s.each.add(() => {
    if (!toad.shown || s.time - told < 0.075 / heat.k) return;
    told = s.time;
    const a = R(0, 6.28),
      r = 1.8 * Math.sqrt(Math.random()),
      at = toad.p.where("hips", V(), r * cos(a), BROTH - toad.p.rest.hips.y + 0.05, r * sin(a));
    s.fx.smoke.emit(at, V(R(-0.1, 0.1), R(0.5, 0.9), R(-0.1, 0.1)), { life: R(1.2, 2.1), size: R(0.16, 0.3), grow: 0.62, alpha: 0.13 * Math.min(1.6, heat.k), drag: 0.5, rise: 0.35, c: 0xf6f1ea });
  });
  return { g, heat };
}
const warm = (s: Stage) => {
  for (const a of [s.cast.ninja, s.cast.princess]) {
    // As one does.
    const towel = slab(s.matter({ color: 0xf4f1ea, roughness: 0.95 }), [0.3, 0.07, 0.22], [0, 0, 0]),
      hem = slab(s.matter({ color: 0x3a63a8, roughness: 0.95 }), [0.302, 0.072, 0.025], [0, 0, 0.07]);
    const both = new T.Group();
    both.add(towel, hem);
    wear(a, "head", both, [0, a.name === "ninja" ? 0.75 : 0.695, 0.02], { turn: [0.08, 0.2, 0.04] });
  }
};
let stew: ReturnType<typeof pot> | undefined;

export const mix: Gag = {
  job: "finish",
  maker: "MIX",
  size: 3,
  finale: true,
  outer: ["away.talk"],
  stills: { 大蝦蟇: "大土鍋", 月夜: "月見鍋、二人前" },
  audio: ["clank", "simmer", "plop", "say_f_boil", "say_f_dashi"],
  sounds: {
    croak: (play, gain, at, o) => play("simmer", Math.min(1, gain * 1.1), at, { rate: (o?.rate ?? 1) < 0.65 ? 0.7 : 1, vary: 0.05, wet: 0.2 }),
    slurp: (play, gain, at) => (gain > 0.6 ? play("clank", 1, at, { rate: 0.72, vary: 0 }) : play("plop", 0.4, at, { rate: 1.1, vary: 0.1 })),
  },
  stock: (s) => [s.props.make("donabe"), new T.Mesh(new T.CircleGeometry(0.1, 6), s.matter({ transparent: true, opacity: 0.8 }))],
  beats: {
    *"cliff.rise"(s, play) {
      yield* play();
      const { toad, ninja } = s.cast;
      stew = pot(s);
      const lid = s.props.make("futa");
      lid.scale.setScalar(S);
      lid.position.y = 0.62 * S;
      stew.g.add(lid);
      // It has been under pressure for some time.
      s.run(
        (function* (): Script {
          yield () => toad.pos.y + 6.2 * toad.p.root.scale.x > ninja.pos.y;
          const at = lid.getWorldPosition(V()),
            k = toad.p.root.scale.x * S;
          s.add(lid);
          lid.scale.setScalar(k);
          s.sound.play("clank", 1, at, { rate: 0.6, vary: 0 });
          s.sound.play("poof", 0.9, at, { rate: 0.7 });
          for (let i = 0; i < 26; i++) s.fx.smoke.emit(at.clone().add(V(R(-2, 2), 0, R(-2, 2))), V(R(-1.5, 1.5), R(3, 7), R(-1.5, 1.5)), { life: R(1, 2), size: R(0.4, 0.8), grow: 1.2, alpha: 0.4, drag: 1.4, c: 0xf6f1ea });
          for (let t = 0; t < 2.4; t += s.dt) {
            lid.position.copy(at).add(V(-2.4 * t, 27 * t - 3 * t * t, -1.6 * t));
            lid.rotation.set(5 * t, 0, 7 * t);
            yield;
          }
          lid.removeFromParent();
        })(),
      );
    },
    // They would be looking at its side.
    *"cliff.toad"(s, play) {
      s.cast.toad.yaw = PI;
      const back = borrow(s, beside(s, [s.cast.ninja, s.cast.princess])([0.35, 1.05, 3.5], [0, 0.3, 0], 40));
      const up = () => s.cast.princess.look();
      s.each.add(up);
      yield* play();
      s.each.delete(up);
      back();
    },
    *"cliff.think"(s, play) {
      const back = borrow(s, fixed([-1.25, 2.35, -2.3], [0.15, 0.95, 4.2], 46, { creep: [0.04, 0, 0.06] }));
      yield* play();
      back();
    },
    // What goes up.
    *"cliff.tongue"(s, play, { tongue }) {
      yield* play();
      const lid = s.props.make("futa"),
        to = V(),
        { oni } = s.cast;
      tongue.root.removeFromParent();
      s.add(lid);
      lid.scale.setScalar(1.15);
      s.sound.play("fall", 0.8, V(0, 6, 1), { rate: 1.5 });
      oni.look([0, 9, 1.6]);
      oni.feel("fear", 30);
      let t = 0,
        hit = false;
      const fall = (dt: number) => {
        t += dt;
        tongue.to(to);
        if (!hit) {
          const k = Math.min(1, t / 0.7);
          lid.position.copy(to).add(V(0, 0.42 + 9 * (1 - k * k), 0.5 * (1 - k)));
          lid.rotation.set(0.05, 6 * k, 0.1 * (1 - k));
          if (tongue.k > 0.99) {
            hit = true;
            t = 0;
          }
          return;
        }
        // Off again, ringing.
        lid.position.add(V(-2.6 * dt, (4.2 - 12 * t) * dt, 2.2 * dt));
        if (lid.position.y < 0.1) {
          lid.position.y = 0.1;
          s.each.delete(fall);
          s.sound.play("clank", 0.5, lid.position, { rate: 1.1 });
          lid.rotation.set(0, 0, 0);
        } else lid.rotation.x -= 7 * dt;
      };
      s.each.add(fall);
    },
    *"away.seat"(s, play, { hop }) {
      yield* play();
      const { toad } = s.cast,
        water = river(s, hop.way),
        { landed } = hop;
      stew = pot(s);
      warm(s);
      Object.assign(s.hud.words, { 月下の街道: "月下の小川", 跳: "流", 跳べ: "流れよ", "大蝦蟇・跳躍": "大土鍋・川下り", "姫、無事に里へ": "姫、ほどよく煮えて里へ" });
      hop.landed = (p: T.Vector3, effort: number) => {
        landed?.(p, effort);
        water.ring(p.x, p.z, 0.5 * effort);
        if (effort > 0.5) s.sound.play("splash", effort, p, { rate: 0.6 });
      };
      const { way } = hop;
      hop.way = (u: number, at: T.Vector3) => {
        const yaw = way(u, at);
        at.y += DEEP - 0.5;
        return yaw;
      };
      proceed(s, hop, { sway: 1.1, bob: 0.05, pace: 2.2, start: () => s.sound.play("splash", 0.25, toad.pos, { rate: 0.75, vary: 0.1 }) });
    },
    // They have been in for a while now.
    *"away.talk"(s, _play, { hop, rest }) {
      const { ninja, princess: hime } = s.cast,
        go = (u: number) => {
          rest();
          s.stop(drift);
          hop.place(u);
          drift = s.run(hop.along(0.05, 1, 1.4, 0.1));
        };
      let drift: ReturnType<Stage["run"]> | undefined;
      const view = beside(s, [ninja, hime]);
      go(0.12);
      stew!.heat.k = 1.4;
      ninja.feel("calm", 60);
      hime.feel({ ...looks.calm, blush: 0.5, open: 0.8 }, 60);
      s.eye.cut(view([-3.4, 0.62, 0.9], [0, 0.42, 0], 36));
      yield 1.5;
      hime.feel({ ...looks.alert, blush: 0.9, wet: 0.4 }, 5);
      hime.look([hime.pos.x, hime.pos.y - 1, hime.pos.z]);
      yield 0.7;
      hime.look();
      yield* s.speak("f_boil", 0.45, hime);
      // He has been coming to a boil with great composure.
      s.eye.cut(view([-0.35, 0.72, 3.0], [-0.2, 0.52, 0.2], 32));
      stew!.heat.k = 2.2;
      ninja.feel({ ...looks.soft, blush: 1, open: 0.55 }, 60);
      hime.feel({ ...looks.shock, blush: 1 }, 14);
      s.sound.play("simmer", 1, ninja.pos, { rate: 1.1 });
      yield 0.5;
      yield* s.speak("f_dashi", 0.7, ninja);
      go(0.4);
      hime.feel({ ...looks.joy, blush: 1 }, 14);
      ninja.feel({ ...looks.joy, blush: 1 }, 14);
      s.eye.cut(view([-3.2, 1.5, 2.6], [0, 0.2, 0], 44));
      yield* s.speak("giggle", 0.3, hime);
      s.stop(drift);
    },
  },
};
/** At the side of the pot, wherever it has got to. */
function beside(s: Stage, who: Actor[]) {
  const { toad } = s.cast;
  return (at: [number, number, number], to: [number, number, number], fov: number) => (q: { at: T.Vector3; to: T.Vector3; fov: number }, t: number) => {
    const p = V().addVectors(who[0].pos, who[1].pos).multiplyScalar(0.5),
      f = V(sin(toad.yaw), 0, cos(toad.yaw)),
      r = V(-f.z, 0, f.x);
    p.y = toad.pos.y + BROTH;
    q.at.copy(p).addScaledVector(r, at[0]).addScaledVector(f, at[2] - 0.05 * t);
    q.at.y += at[1];
    q.to.copy(p).addScaledVector(r, to[0]).addScaledVector(f, to[2]);
    q.to.y += to[1];
    q.fov = fov;
  };
}
