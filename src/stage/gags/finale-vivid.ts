// 大トリ VIVID 6. A magnificent toad, painted several times over, by somebody who does not count.
import * as T from "three";
import type { Actor } from "../actor";
import type { Job } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import { skin } from "../puppet";
import type { Stage } from "../stage";
import { clamp, R, V } from "../acts/kit";
import { Tongue } from "../acts/magic";
import type { Hop } from "../acts/mount";
import { Echo } from "./echo";

const { sin, cos } = Math;
type Limb = "armL" | "armR" | "legL" | "legR" | "eyeL" | "eyeR";
const parts: Record<Limb, string[]> = {
  armL: ["upL", "loL", "pawL"], armR: ["upR", "loR", "pawR"],
  legL: ["thighL", "shankL", "heelL", "soleL"], legR: ["thighR", "shankR", "heelR", "soleR"],
  eyeL: ["eyeL", "lidL"], eyeR: ["eyeR", "lidR"],
};
/** Where on the head another eye might go, and how large: measured from the root of it. */
const sockets: [x: number, y: number, z: number, size: number][] = [
  [0, 1.12, 0.98, 1.0],
  [0.52, 0.52, 1.58, 0.62],
  [-0.52, 0.52, 1.58, 0.62],
  [0, 1.45, 0.35, 0.7],
];
/** One go at it: what has been left out, which of the spare eyes are in, and out of which pot. */
type Take = { less: Limb[]; eyes: number[]; big?: number; tint: number };
const ridden: Take[] = [
  { less: ["legR"], eyes: [0, 1, 2], tint: 0xffffff },
  { less: ["eyeL", "eyeR"], eyes: [0], big: 1.75, tint: 0xffd9a8 },
  { less: ["armL", "armR"], eyes: [], tint: 0xa9d4ff },
  { less: [], eyes: [0, 3], tint: 0xffb9cf },
  { less: ["eyeR", "legL"], eyes: [1, 2], tint: 0xd9ff9c },
];
const others: Take[] = [
  { less: ["eyeL", "eyeR"], eyes: [0], big: 1.7, tint: 0xffc27a },
  { less: ["armL"], eyes: [0, 1, 2, 3], tint: 0x9fc8ff },
  { less: ["legL", "legR"], eyes: [0], tint: 0xffa9c6 },
  { less: ["eyeL"], eyes: [1, 2], tint: 0xe4ff8f },
  { less: ["armR", "legL"], eyes: [3], tint: 0xcdb2ff },
];
/** One of its eyes, lid and all, off the toad and into the hand. */
function spare(s: Stage) {
  const { toad } = s.cast,
    all = toad.p.meshes[0].skeleton.bones,
    out: { g: T.BufferGeometry; m: T.Material; lid: boolean }[] = [];
  for (const mesh of toad.p.meshes) {
    const { index, attributes } = mesh.geometry,
      who = attributes.skinIndex,
      k = attributes.skinWeight;
    for (const [bone, lid] of [["eyeL", false], ["lidL", true]] as const) {
      const n = all.indexOf(toad.p.bones[bone]),
        on = (v: number) => {
          for (let c = 0; c < who.itemSize; c++) if (who.getComponent(v, c) === n && k.getComponent(v, c) > 0.6) return true;
          return false;
        },
        keep: number[] = [];
      for (let i = 0; i < index!.count; i += 3) {
        const t = [index!.getX(i), index!.getX(i + 1), index!.getX(i + 2)];
        if (t.every(on)) keep.push(...t);
      }
      if (!keep.length) continue;
      const g = new T.BufferGeometry(),
        map = new Map<number, number>(),
        from: number[] = [],
        idx = keep.map((v) => {
          if (!map.has(v)) (map.set(v, from.length), from.push(v));
          return map.get(v)!;
        });
      const { x, y, z } = toad.p.rest.eyeL;
      for (const name of ["position", "normal", "uv"]) {
        const a = attributes[name],
          b = new Float32Array(from.length * a.itemSize);
        from.forEach((v, i) => {
          for (let c = 0; c < a.itemSize; c++) b[i * a.itemSize + c] = a.getComponent(v, c) - (name === "position" ? [x, y, z][c] : 0);
        });
        g.setAttribute(name, new T.BufferAttribute(b, a.itemSize));
      }
      g.setIndex(idx);
      out.push({ g, m: mesh.material as T.Material, lid });
    }
  }
  return out;
}
/** Everything that can be wrong with a toad, and how to put it right again before the next picture. */
class Studio {
  private look = -1;
  private eye;
  private mine: T.Group[];
  private theirs: { head: T.Group; eyes: T.Group[] }[];
  readonly echo: Echo;
  /** Where the others have their mouths. */
  readonly jaws: T.Vector3[];
  private take = ridden[0];
  private from: number;
  constructor(
    private s: Stage,
    readonly toad: Actor,
    most: number,
  ) {
    this.eye = spare(s);
    this.from = s.eye.cuts;
    const { bones } = toad.p;
    this.mine = sockets.map((at) => {
      const e = this.another(at);
      bones.head.add(e);
      return e;
    });
    // The bones are put back before the others copy them, and spoilt again afterwards.
    s.each.add(this.mend);
    const echo = (this.echo = new Echo(s, toad, most));
    echo.count = most;
    echo.lag = 0.07;
    const frame = toad.p.meshes[0].skeleton.bones,
      at = Object.fromEntries(Object.entries(bones).map(([n, b]) => [n, frame.indexOf(b)])),
      nil = new T.Matrix4().makeScale(1e-4, 1e-4, 1e-4);
    this.jaws = Array.from({ length: most }, () => V());
    this.theirs = Array.from({ length: most }, (_, i) => {
      const head = new T.Group(),
        t = others[i % others.length];
      head.matrixAutoUpdate = false;
      const eyes = sockets.map((p, j) => {
        const e = this.another(p, i, t.big);
        e.visible = t.eyes.includes(j);
        head.add(e);
        return e;
      });
      s.add(head);
      for (const m of echo.each[i].meshes) m.material = this.pot(m.material as T.MeshStandardMaterial, t.tint, m.name || (toad.p.meshes[echo.each[i].meshes.indexOf(m)].name ?? ""));
      return { head, eyes };
    });
    echo.bend = (i, b) => {
      const { less } = others[i % others.length];
      for (const l of less) {
        const root = b[at[parts[l][0]]].matrixWorld.clone().multiply(nil);
        for (const n of parts[l]) b[at[n]].matrixWorld.copy(root);
      }
      const h = this.theirs[i].head;
      h.matrix.copy(b[at.head].matrixWorld);
      h.visible = true;
      h.updateMatrixWorld(true);
      this.theirs[i].eyes.forEach((e) => this.lids(e));
      this.jaws[i].set(0, 0.12, 1.75).applyMatrix4(b[at.jaw].matrixWorld);
    };
    s.each.add(this.spoil);
    s.each.add(() => {
      if (!toad.shown) for (const t of this.theirs) t.head.visible = false;
    });
  }
  private pots = new Map<string, T.MeshStandardMaterial>();
  private pot(old: T.MeshStandardMaterial, tint: number, name: string) {
    const key = name + tint;
    let m = this.pots.get(key);
    if (!m) {
      m = skin(name, old.map!, old.normalMap!, old.roughnessMap!);
      if (name !== "glow") m.color.set(tint);
      m.envMap = old.envMap;
      m.envMapIntensity = old.envMapIntensity;
      this.pots.set(key, m);
    }
    return m;
  }
  private another([x, y, z, size]: (typeof sockets)[number], whose = -1, big = 1) {
    const g = new T.Group();
    for (const { g: geo, m, lid } of this.eye) {
      const o = new T.Mesh(geo, whose < 0 ? m : this.pot(m as T.MeshStandardMaterial, others[whose % others.length].tint, lid ? "body" : "glow"));
      o.castShadow = o.receiveShadow = true;
      o.userData.lid = lid;
      g.add(o);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(size * big);
    // The one it is taken from looks a little to the left.
    g.rotation.y = x > 0.1 ? 0.1 : x < -0.1 ? -0.5 : -0.2;
    return g;
  }
  /** They all blink when it does, near enough. */
  private lids(e: T.Object3D) {
    const { lidL, eyeL } = this.toad.p.bones;
    for (const o of e.children) o.quaternion.copy(o.userData.lid ? lidL.quaternion : eyeL.quaternion);
  }
  private mend = () => {
    const { bones } = this.toad.p;
    for (const l of this.take.less) bones[parts[l][0]].scale.setScalar(1);
    if (this.take.less.some((l) => l[0] === "e")) for (const n of ["lidL", "lidR"]) bones[n].scale.setScalar(1);
  };
  private spoil = () => {
    const { toad, s } = this,
      n = s.eye.cuts - this.from;
    if (n !== this.look) {
      this.look = n;
      this.take = ridden[n % ridden.length];
      const body = toad.p.materials[toad.p.meshes.findIndex((m) => m.name !== "glow")];
      body.color.set(this.take.tint);
      this.mine.forEach((e, i) => {
        e.visible = this.take.eyes.includes(i);
        e.scale.setScalar(sockets[i][3] * (this.take.big ?? 1));
      });
    }
    for (const l of this.take.less) for (const b of l[0] === "e" ? parts[l] : [parts[l][0]]) toad.p.bones[b].scale.setScalar(1e-4);
    for (const e of this.mine) this.lids(e);
    toad.root.updateMatrixWorld(true);
  };
}
let studio: Studio | undefined;
const crowd = (s: Stage) => (s.lens.tier.crowd ? 5 : 3);

export const vivid: Gag = {
  job: "finish",
  maker: "VIVID",
  size: 3,
  finale: true,
  outer: ["away.talk"],
  stills: { 大蝦蟇: "大蝦蟇、およそ六匹", 月夜: "月夜、足の数は未確認" },
  audio: ["say_v_other", "say_v_same"],
  beats: {
    *"cliff.rise"(s, play) {
      yield* play();
      const { toad } = s.cast,
        st = (studio = new Studio(s, toad, crowd(s))),
        size = [0.92, 1.12, 0.72, 0.85, 1.3];
      st.echo.size = (i) => size[i] * toad.p.root.scale.x;
      // Round about it in the pillar; then behind and beside it, as far as there is any room.
      const near = [[-3.6, -3.4, 1.0], [3.5, -4.6, 0.6], [-1.8, -8.4, 2.4], [2.6, -9.2, 1.8], [0.2, -13, 0.4]],
        far = [[-4.9, -1.0, 3.6], [4.6, -0.3, 3.0], [-2.5, 2.9, 6.8], [2.7, 3.4, 7.4], [0.2, 6.0, 12]],
        down = [[-4.6, -1.3, 3.9], [4.5, -1.1, 3.6], [-2.7, 1.5, 7.2], [2.8, 1.9, 7.8], [0.2, 4.2, 12]];
      st.echo.formation = (i, at) => {
        const set = s.subject === toad ? near : at.y > 1.5 ? far : down,
          [x, y, z] = set[i];
        at.add(V(x, y, z));
        return s.subject === toad ? toad.yaw + 0.5 * sin(i * 2.4) : Math.PI + clamp(-x * 0.07, -0.4, 0.4);
      };
    },
    // It has one tongue. They have one each.
    *"cliff.tongue"(s, play, { tongue }) {
      yield* play();
      const st = studio!,
        { oni } = s.cast,
        spots = [[-0.34, 0.3, 0.12], [0.34, 0.2, 0.1], [-0.2, -0.5, 0.25], [0.24, -0.55, 0.25], [0, 0.45, 0.05]],
        more = st.jaws.map((j, i) => new Tongue(s, (o) => o.copy(j), (o) => oni.head(o).add(V(...(spots[i] as [number, number, number]))))),
        was: number[] = [];
      s.each.add(() => {
        was.push(tongue.k);
        more.forEach((t, i) => (t.k = was[Math.max(0, was.length - 1 - (i >> 1))] ?? 0));
      });
    },
    *"away.seat"(s, play, { hop }: { hop: Hop }) {
      yield* play();
      const { toad } = s.cast,
        st = (studio = new Studio(s, toad, crowd(s)));
      Object.assign(s.hud.words, { "大蝦蟇・跳躍": "大蝦蟇たち・跳躍", "姫、無事に里へ": "姫、たぶん無事に里へ" });
      const size = [0.85, 1.1, 0.62, 0.8, 1.2],
        gap = [5.2, 6.8, 10.5, 12.5, 16],
        side = [-3.4, 3.5, -1.6, 2.6, 0],
        road = V(),
        here = V();
      st.echo.lag = 0.13;
      st.echo.size = (i) => size[i];
      st.echo.formation = (i, at) => {
        hop.way(hop.at, here);
        const lift = at.y - here.y,
          yaw = hop.way(hop.at - gap[i] / 46, road);
        at.set(road.x + side[i] * cos(yaw), road.y + lift, road.z - side[i] * sin(yaw));
        return yaw + 0.08 * sin(s.time + i);
      };
    },
    // The lens is in the road: whoever is not carrying anybody goes on ahead.
    *"away.last"(_s, play, { hop }: { hop: Hop }) {
      const st = studio!,
        ahead = [6.8, 7.6, 11.5, 13, 17],
        side = [-3.6, 3.4, -1.9, 2.7, 0.3],
        road = V(),
        here = V();
      st.echo.formation = (i, at) => {
        hop.way(hop.at, here);
        const lift = at.y - here.y,
          yaw = hop.way(hop.at + ahead[i] / 46, road);
        at.set(road.x + side[i] * cos(yaw), road.y + lift, road.z - side[i] * sin(yaw));
        return yaw;
      };
      yield* play();
    },
    // She has an eye for this sort of thing.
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
      hime.look([sin(1.72) * 220, 84, cos(1.72) * 220]);
      s.eye.cut(aside([-3.5, -0.1, 0.7], [0, 0.86, 0.15], 38, { creep: [0.12, 0, 0] }));
      yield 0.8;
      s.say("close", hime);
      yield 2.7;
      const front = () => {
        from(R(0.1, 0.2));
        s.eye.cut(aside([-3.3, -0.1, 6.6], [0, -0.5, 1.0], 44, { creep: [0.06, 0, 0] }));
      };
      front();
      hime.look([toad.pos.x + sin(toad.yaw) * 5, toad.pos.y + 1.6, toad.pos.z + cos(toad.yaw) * 5]);
      yield 1.1;
      front();
      yield 1.0;
      from(1.85);
      reseat(-1);
      ninja.shown = false;
      hime.look();
      hime.feel({ ...looks.alert, brow: -0.3, open: 0.8 }, 60);
      s.eye.cut(aside([0.1, 0.72, 2.7], [0.36, 0.8, -0.1], 30, { creep: [0, 0, -0.06], blur: 0.35 }));
      yield 0.3;
      yield* s.speak("v_other", 0.35, hime);
      ninja.shown = true;
      hime.shown = false;
      ninja.feel({ ...looks.calm, open: 0.8 }, 60);
      s.eye.cut(aside([-0.05, 0.78, 2.9], [-0.3, 0.86, 0.1], 30, { creep: [0, 0, -0.06], blur: 0.35 }));
      yield 0.5;
      ninja.feel({ ...looks.strain, open: 0.9, gx: 0.9 }, 9);
      yield 0.4;
      yield* s.speak("v_same", 0.5, ninja);
      hime.shown = true;
      reseat(1);
      for (const a of [ninja, hime]) a.feel({ ...looks.strain, open: 0.8 }, 60);
      ninja.look();
      front();
      yield 0.8;
      beast.want.grin = 1;
      beast.wink(0);
      s.sound.play("croak", 0.8, toad.pos, { rate: 1.05 });
      yield 0.9;
      front();
      s.sound.play("croak", 0.8, toad.pos, { rate: 0.8 });
      yield 1.1;
      hime.feel({ ...looks.joy, blush: 0.6 }, 20);
      yield* s.speak("giggle", 0.1, hime);
      beast.want.grin = 0;
      s.stop(ride);
    },
  },
};
