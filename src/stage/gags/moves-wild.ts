// 動き × WILD Free. Four legs, it had counted. Nobody had told it that two of them were arms.
import * as T from "three";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import type { Gag } from "../gag";
import { poses, type Gait } from "../moves";
import { pose, type Part } from "../puppet";
import type { Stage } from "../stage";
import { V, type Sword } from "../acts/kit";
import { borrow, secs } from "./kit";

const me = { job: "moves", maker: "WILD" } as const;
const { sin, cos, max, min, PI } = Math;
/** Down on all of them. */
const four = (p: Part = {}): Part => ({
  y: -0.09, z: -0.14, pitch: 1.12, bend: 0.12, nod: -1.18,
  lo: 0.12, lu: 0.0, lf: 0.98, lb: -0.9, li: 0.2, lr: 0.2, lh: 0, ro: 0.12, ru: 0.0, rf: 0.98, rb: -0.9, ri: 0.2, rr: 0.2, rh: 0,
  ax: 0.05, bx: 0.05, az: -0.16, bz: -0.16, ap: 0.25, bp: 0.25, ...p,
});
/** Front pair, back pair, and for a moment nothing on the roof at all. */
const gallop: Gait = {
  period: 0.36,
  length: 2.05,
  at(u) {
    const a = u * 2 * PI,
      back = (d: number) => ({ z: -0.12 + 0.23 * cos(a + d), y: max(0, -sin(a + d)) * 0.15, p: 0.5 + 0.7 * sin(a + d - 0.6) }),
      l = back(0),
      r = back(-0.5),
      reach = cos(a + PI * 0.92),
      tuck = max(0, -sin(a + PI * 0.92));
    return pose(
      four({
        y: -0.04 + 0.07 * sin(a + 0.9), pitch: 1.18 + 0.2 * sin(a + 0.4), bend: 0.12 - 0.34 * cos(a), nod: -1.16 - 0.1 * sin(a + 0.4) + 0.24 * cos(a),
        lu: 0.5 * reach, ru: 0.5 * cos(a + PI * 0.92 - 0.5), lf: 0.94 - 0.3 * tuck, rf: 0.94 - 0.3 * tuck, lb: -0.7 * reach, rb: -0.7 * reach,
        az: l.z, ay: l.y, ap: l.p, bz: r.z, by: r.y, bp: r.p,
      }),
    );
  },
};
/** Carried by the scruff, one goes quite limp. */
const limp = (sway: { k: number }): ((t: number) => Part) => (t) => ({
  bend: 0.24 + 0.03 * sin(t * 2.1), nod: 0.12, tilt: 0.05 * sin(t * 1.7), side: 0.05 * sway.k * sin(t * 3.1), pitch: 0, y: 0, z: 0,
  lo: 0.34, lu: -0.08, lf: 0.62, lb: -0.5, li: 0.7, lr: 0.7, lh: 0.4, ro: 0.34, ru: -0.08, rf: 0.62, rb: -0.5, ri: 0.7, rr: 0.7, rh: 0.4,
  ax: 0.03, bx: 0.03, ay: 0.09 + 0.02 * sin(t * 2.6), by: 0.07 + 0.02 * sin(t * 2.6 + 1), az: 0.12, bz: 0.1, ap: 0.75, bp: 0.7,
});
const MOUTH = V(0, 0.115, 0.37),
  NAPE = V(0, 0.8, -0.13);
const strap = (s: Stage) => {
  const m = new T.Mesh(new T.CylinderGeometry(0.028, 0.075, 1, 10, 1).translate(0, -0.5, 0), s.matter({ color: 0xc2263c, roughness: 0.75 }));
  m.scale.z = 0.35;
  m.castShadow = true;
  return m;
};
/** The princess by the collar, from his teeth. `yaw` is which way she hangs, against the way he
 *  looks; `plumb`, that she hangs straight down however he is flying. */
function nip(s: Stage, hang: { off: T.Vector3; yaw: number; plumb?: boolean }) {
  const { ninja, princess: hime } = s.cast,
    { head } = ninja.p.bones,
    cloth = strap(s),
    at = new T.Matrix4(),
    q = new T.Quaternion(),
    turn = new T.Quaternion(),
    Y = V(0, 1, 0),
    p = V(),
    nape = V(),
    one = V(1, 1, 1),
    level = new T.Quaternion(),
    sway = { k: 1 },
    swing = { x: 0, vx: 0, z: 0, vz: 0 },
    was = V(),
    now = V();
  head.add(cloth);
  hime.halt();
  hime.unfollow();
  hime.loose = undefined;
  hime.mount = { host: ninja, bone: "head", at, k: 1 };
  hime.layer("limp", limp(sway), 60);
  let first = true;
  const keep = (dt: number) => {
    // Whatever his head does, she hangs the way everything hangs.
    head.updateWorldMatrix(true, false);
    head.getWorldQuaternion(q).invert().multiply(hang.plumb ? level.setFromAxisAngle(Y, ninja.yaw) : ninja.root.quaternion);
    now.copy(ninja.pos);
    if (!first && dt > 0) {
      const k = Math.min(dt, 0.033);
      swing.vz += (-70 * swing.z - 5 * swing.vz) * k + (now.y - was.y) * 1.6;
      swing.vx += (-62 * swing.x - 4 * swing.vx) * k + (now.x - was.x) * 1.4;
      swing.z = T.MathUtils.clamp(swing.z + swing.vz * k, -0.35, 0.35);
      swing.x = T.MathUtils.clamp(swing.x + swing.vx * k, -0.35, 0.35);
    }
    first = false;
    was.copy(now);
    turn.setFromEuler(new T.Euler(swing.z, 0, swing.x));
    nape.copy(hang.off).applyQuaternion(turn).applyQuaternion(q).add(MOUTH);
    turn.multiply(new T.Quaternion().setFromAxisAngle(Y, hang.yaw));
    q.multiply(turn);
    p.copy(NAPE).applyQuaternion(q).negate().add(nape);
    at.compose(p, q, one);
    cloth.position.copy(MOUTH);
    p.subVectors(nape, MOUTH);
    cloth.scale.y = p.length();
    cloth.quaternion.setFromUnitVectors(V(0, -1, 0), p.normalize());
  };
  s.each.add(keep);
  keep(0);
  return {
    hang,
    free() {
      s.each.delete(keep);
      cloth.removeFromParent();
      hime.layer("limp", null, 9);
    },
  };
}
let held: ReturnType<typeof nip> | undefined;

/** Broadside, on stiff legs, as large as one can be made to look. */
const arch = (p: Part = {}): Part => four({ y: -0.1, z: -0.16, pitch: 1.2, bend: 0.5, nod: -1.42, lo: 0.42, ro: 0.42, lf: 0.98, rf: 0.98, ax: 0.05, bx: 0.05, az: -0.1, bz: -0.18, ap: 0.4, bp: 0.6, ...p });
const HISS = { ...looks.strain, open: 1.05, squint: 0.1, slant: 1, brow: -0.7, mouth: 0.75, wide: 1.3, teeth: 1, smile: -0.4 },
  GLARE = { ...looks.strain, open: 0.95, squint: 0.25, slant: 0.9, brow: -0.6, mouth: 0.14, teeth: 1, wide: 1.1, smile: -0.3 },
  /** She has been brought up not to say anything. */
  BLANK = { ...looks.calm, open: 0.82, squint: 0.2, brow: 0.1, mouth: 0, smile: -0.3 };
let blade: Sword | undefined;

/** How such matters are settled, among those who have thought about it. It takes as long as it takes. */
function* standoff(s: Stage): Script {
  const { ninja, princess: hime, oni } = s.cast,
    mid = V(0, 0, 12.85),
    two: [Actor, 1 | -1][] = [[ninja, 1], [oni, -1]];
  let shot: "wide" | "her" | "wake" | "leap" = "wide",
    since = s.time,
    puff = 0, // how much of him is hair
    tired = 0;
  const see = (n: typeof shot) => ((shot = n), (since = s.time));
  const back = borrow(s, (q) => {
    const t = s.time - since;
    if (shot === "leap") {
      q.at.set(-3.5, 0.62, 12.8);
      q.to.set(0.2, 1.12, 12.85);
      q.fov = 54;
    } else if (shot === "wide") {
      q.at.set(-3.35 + 0.05 * t, 0.72, 12.75);
      q.to.set(0.2, 0.86, 12.85);
      q.fov = 47;
    } else {
      // Once between them, and once well out of it.
      const her = shot === "her",
        up = her ? 0.84 : 0.64;
      q.at.set((her ? -0.85 : 0.24) + 0.05 * t, up + 0.1, 12.85);
      q.to.set(1.75, up, 12.85);
      q.fov = her ? 33 : 55;
      q.blur = 0.12;
      q.focus = her ? 2.6 : 1.5;
    }
  });
  s.hud.film(true);
  s.subject = { pos: mid, shown: true } as unknown as Actor;
  ninja.look();
  oni.look();
  hime.look();
  ninja.put([0, 11.15], 0.1);
  ninja.turn(0.1, 60);
  oni.halt();
  oni.put([0, 14.55], PI);
  oni.turn(PI, 60);
  hime.put([1.75, 12.85], -PI / 2);
  hime.turn(-PI / 2, 60);
  hime.play("stand", 0.01);
  hime.feel("fear", 60);
  yield 0.55;
  // He will not be needing that.
  if (blade) {
    blade.held = false;
    blade.mesh.visible = true;
    blade.mesh.position.set(1.0, 2.2, 15.35);
    blade.mesh.rotation.set(PI + 0.1, 0.5, 0);
  }
  s.sound.cue(undefined, { now: true, out: 0.1 });
  s.sound.play("thud", 1, oni.pos, { rate: 0.8 });
  s.eye.kick(0.4);
  yield 0.5;
  // Down, the pair of them, as if somebody had counted.
  ninja.turn(-PI / 2 + 1.05, 9);
  oni.turn(-PI / 2 - 1.05, 9);
  const sway = (t: number, d: number) => ({ roll: 0.03 * sin(t * 5 + d), nod: -1.42 + 0.03 * sin(t * 7 + d) });
  ninja.layer("cat", (t) => arch({ ...sway(t, 0), turn: -0.1, y: -0.1 - 0.03 * tired }), 13);
  oni.layer("cat", (t) => arch({ ...sway(t, 1), turn: 0.1, y: -0.34, z: -0.2 }), 11);
  ninja.feel(GLARE, 20);
  s.sound.play("mat", 0.8, ninja.pos);
  s.sound.play("thud", 0.7, oni.pos, { rate: 0.7 });
  hime.feel("shock", 14);
  const hair = (dt: number) => {
    // Everything he has that will stand up is standing up.
    puff += (1 - tired - puff) * min(1, dt * 6);
    s.wind.set(0, 8 * puff, -4 * puff);
  };
  s.each.add(hair);
  yield 0.45;
  s.say("t_yowl", ninja);
  yield secs("t_yowl") * 0.72;
  s.say("t_growl", oni);
  yield secs("t_growl") * 0.9;
  hime.feel(BLANK, 5);

  const hop = function* (n: number, way: 1 | -1): Script {
    const T0 = 0.29 + 0.08 * tired;
    for (let i = 0; i < n; i++) {
      const z = two.map(([a]) => a.pos.z);
      for (let t = 0; t < T0; ) {
        yield;
        t += s.dt;
        const k = min(1, t / T0);
        two.forEach(([a, d], j) => {
          a.pos.z = z[j] + d * way * 0.15 * k;
          a.pos.y = (0.15 + 0.04 * j) * (1 - 0.55 * tired) * 4 * k * (1 - k);
        });
      }
      s.sound.play("mat", 0.55, ninja.pos, { rate: 1.1 });
      s.sound.play("thud", 0.42, oni.pos, { rate: 0.85, vary: 0.08 });
      s.eye.kick(0.1);
      yield 0.075;
    }
  };
  const duel = s.run(
    (function* (): Script {
      for (;;) {
        yield* hop(4, 1);
        ninja.feel(HISS, 40);
        s.say("t_hiss", ninja);
        yield 0.28;
        s.say("t_spit", oni);
        yield max(0.75, secs("t_spit") * 0.8);
        ninja.feel(GLARE, 12);
        yield* hop(4, -1);
        yield 0.2;
      }
    })(),
  );
  yield 4 * 0.365 + 1.35;
  // Somebody will have to say something.
  see("her");
  s.subject = hime;
  hime.look(ninja);
  yield 0.62;
  hime.look(oni);
  yield 0.62;
  hime.look();
  yield 0.85;

  const card = s.hud.panel("later", "四半刻後");
  s.sound.play("bell", 0.7);
  tired = 1;
  hime.play({ ...poses.kneel, nod: 0.42, tilt: 0.14, lo: 0.2, lu: -0.62, lf: 0.5, ro: 0.2, ru: -0.62, rf: 0.5, li: 0.3, lr: 0.3 }, 0.01);
  hime.layer("doze", (t) => ({ nod: 0.42 + 0.07 * sin(t * 1.9), side: 0.03 * sin(t * 1.9 + 1) }), 60);
  hime.feel({ ...looks.sleep, mouth: 0.12 }, 60);
  see("wide");
  s.subject = { pos: mid, shown: true } as unknown as Actor;
  yield 1.35;
  card.gone();
  s.sound.play("snore", 0.5, hime.pos, { rate: 1.35 });
  // Still at it.
  yield 2.3;
  see("wake");
  s.subject = hime;
  yield 0.35;
  hime.layer("doze", null, 7);
  hime.play({ ...poses.kneel, nod: 0.02, lo: 0.2, lu: -0.62, lf: 0.5, ro: 0.2, ru: -0.62, rf: 0.5, li: 0.3, lr: 0.3 }, 0.2);
  hime.feel({ ...BLANK, open: 0.55 }, 9);
  yield 0.4;
  yield* s.speak("t_long", 0.18, hime);
  const palms: Part = { ...poses.kneel, nod: -0.06, lu: 0.08, lf: 0.78, ru: 0.08, rf: 0.78, li: 0, lr: 0, lh: 0, ri: 0, rr: 0, rh: 0, lt: 1.2, rt: 1.2 };
  hime.play({ ...palms, lo: 0.5, ro: 0.5 }, 0.12);
  yield 0.22;
  hime.play({ ...palms, lo: -0.02, ro: -0.02 }, 0.03);
  yield 0.05;
  s.stop(duel);
  s.sound.play("clap", 1, hime.pos, { rate: 1.05 });
  s.eye.kick(0.2);
  yield 0.2;
  // As any cat would.
  see("leap");
  tired = 0;
  puff = 1.4;
  s.subject = { pos: mid, shown: true } as unknown as Actor;
  ninja.feel({ ...looks.shock, open: 1.35, iris: 0.5 }, 60);
  const sprawl = (d: number, y: number) => arch({ y, z: -0.05, pitch: 0.5, bend: 0.5, nod: -0.8, turn: -0.35 * d, lo: 0.75, ro: 0.75, lf: 0.72, rf: 0.72, lb: 0.4, rb: 0.4, ax: 0.14, bx: 0.14, ap: -0.3, bp: -0.3 });
  ninja.layer("cat", sprawl(1, 0.02), 60);
  oni.layer("cat", sprawl(-1, -0.2), 60);
  s.sound.play("whoosh", 0.7, ninja.pos, { rate: 1.4 });
  s.slow(0.35, 0.5);
  s.real.run(s.real.after(0.24, () => s.snap("柏手を打つ、姫", me)));
  for (let t = 0; t < 0.36; t += s.dt) {
    const k = min(1, t / 0.4);
    ninja.pos.y = 0.8 * 4 * k * (1 - k);
    oni.pos.y = 0.55 * 4 * k * (1 - k);
    yield;
  }

  // Where were we.
  back();
  s.each.delete(hair);
  s.wind.set(0, 0, 0);
  for (const a of [ninja, oni]) a.layer("cat", null, 99);
  if (blade) blade.held = true;
  s.hud.film(false);
  s.sound.cue("blade", { now: true });
  s.subject = ninja;
  ninja.put([0.05, 11.1], 0);
  ninja.turn(0, 60);
  hime.put([0.82, 10.75], 0);
  hime.turn(0, 60);
  ninja.play("ready", 0.01);
  hime.play("clutch", 0.01);
  ninja.feel("keen", 60);
  hime.feel("fear", 60);
  ninja.look(oni);
  hime.look(oni);
}

export const movesWild: Gag[] = [
  {
    ...me,
    size: 1,
    beats: {
      // It is, one has to admit, a great deal faster.
      *"roof.dash"(s, play) {
        const { ninja } = s.cast,
          y = ninja.pos.y;
        yield* play();
        ninja.halt();
        ninja.play(four({ y: -0.12, pitch: 1.2, bend: 0.2, nod: -1.25 }), 0.09);
        yield 0.34;
        // First, as is well known, one wiggles.
        ninja.layer("wag", (t) => ({ roll: 0.17 * sin(t * 24), x: 0.045 * sin(t * 24), y: -0.02 }), 26);
        s.sound.play("silk", 0.5, ninja.pos, { rate: 1.5 });
        yield 0.62;
        ninja.layer("wag", null, 40);
        ninja.start([[0, y, 12], [0, y, 27.6]], { gait: gallop, speed: 7.4, acc: 30, stop: false });
        s.sound.play("tile", 0.7, ninja.pos, { rate: 0.9 });
        s.fx.dust(ninja.pos, 10, { spread: 1, dir: V(0, 0.3, -1.8) });
        s.run(
          (function* () {
            // Alongside: it is a beautiful action, in its way.
            yield () => ninja.pos.z > 11.25;
            const back = borrow(s, (q) => {
              q.at.set(2.9, y + 0.46, ninja.pos.z + 0.75);
              q.to.set(0, y + 0.5, ninja.pos.z + 0.1);
              q.fov = 38;
              q.roll = 0.05;
            });
            yield () => ninja.pos.z > 13.2;
            s.snap("四つ足の忍", me);
            yield () => ninja.pos.z > 15.9;
            back();
          })(),
        );
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["say_t_kora"],
    beats: {
      // It moved.
      *"corridor.hush"(s, play) {
        yield* play();
        const { ninja, princess: hime } = s.cast;
        s.hud.film(true);
        s.eye.cut(fixed([0.62, 0.46, 12.5], [0.04, 0.52, 9.95], 38, { creep: [-0.03, 0, -0.08], blur: 0.1 }));
        ninja.look([0.08, 0.02, 13.7]);
        ninja.feel({ ...looks.alert, open: 1.25, iris: 1.35, mouth: 0.02 }, 40);
        hime.play("demure", 0.1);
        yield 0.55;
        ninja.layer("cat", four({ y: -0.13, pitch: 1.24, bend: 0.22, nod: -1.3 }), 12);
        s.sound.play("mat", 0.5, ninja.pos);
        yield 0.35;
        ninja.layer("wag", (t) => ({ roll: 0.15 * sin(t * 21), x: 0.04 * sin(t * 21), y: -0.03 }), 26);
        yield 0.75;
      },
      *"corridor.burst"(s, play) {
        const { ninja, princess: hime } = s.cast,
          home = ninja.pos.clone(),
          tail = strap(s),
          neck = V(),
          fist = V();
        s.eye.cut(fixed([1.34, 0.72, 12.6], [-0.2, 0.56, 10.2], 52, { creep: [-0.03, 0, -0.04] }));
        ninja.layer("wag", null, 40);
        ninja.layer("cat", (t) => gallop.at((t / 0.3) % 1), 40);
        s.sound.play("wood", 0.8, ninja.pos, { rate: 1.2 });
        s.fx.dust(ninja.pos, 8, { spread: 0.8, dir: V(0, 0.2, -1.4) });
        s.say("t_kora", hime);
        hime.look(ninja);
        hime.feel({ ...looks.strain, open: 1, mouth: 0.6 }, 40);
        hime.play({ ...poses.tug, yaw: 0, pitch: -0.22, bend: -0.1, ro: 0.1, ru: 0.02, rf: 0.96, ri: 1, rr: 1, lo: 0.1, lu: -0.05, lf: 0.94, li: 1, lr: 1 }, 0.06);
        s.add(tail);
        // Held by the one end of him that was left behind.
        const keep = () => {
          ninja.p.where("chest", neck, 0, 0.2, -0.16);
          hime.p.where("handR", fist, 0, 0, 0.05);
          tail.position.copy(fist);
          fist.subVectors(neck, fist);
          tail.scale.set(1.2, fist.length(), 0.5);
          tail.quaternion.setFromUnitVectors(V(0, -1, 0), fist.normalize());
        };
        s.each.add(keep);
        yield* s.tween(0.3, (k) => (ninja.pos.z = home.z + 0.98 * k), "out");
        s.sound.play("rope", 0.6, ninja.pos, { rate: 1.3 });
        s.eye.kick(0.15);
        // Going very fast, and getting nowhere.
        for (let i = 0; i < 7; i++) {
          s.sound.play("wood", 0.4, ninja.pos, { rate: 1.5, vary: 0.1 });
          s.fx.dust(V(ninja.pos.x, 0.02, ninja.pos.z - 0.2), 2, { spread: 0.4, dir: V(0, 0.2, -1.2) });
          ninja.pos.z = home.z + 0.98 + 0.03 * (i % 2);
          if (i === 3) s.snap("これっ！", me);
          yield 0.09;
        }
        hime.play({ ...poses.tug, yaw: 0, pitch: -0.42, bend: -0.2, ro: 0.1, ru: 0.1, rf: 0.7, ri: 1, rr: 1, lo: 0.1, lu: 0.05, lf: 0.7, li: 1, lr: 1 }, 0.05);
        s.sound.play("silk", 0.7, ninja.pos, { rate: 0.8 });
        ninja.layer("cat", four({ y: -0.2, pitch: 1.3, lo: 0.5, ro: 0.5, lf: 0.9, rf: 0.9 }), 30);
        ninja.feel({ ...looks.shock, mouth: 0.2 }, 50);
        yield* s.tween(0.17, (k) => (ninja.pos.z = home.z + 0.98 * (1 - k)), "in");
        s.each.delete(keep);
        tail.removeFromParent();
        ninja.layer("cat", null, 60);
        ninja.pos.copy(home);
        yield* play();
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    lines: { gotcha: "t_teeth", hang: "t_hang" },
    audio: ["bell", "say_t_yowl", "say_t_growl", "say_t_hiss", "say_t_spit", "say_t_long"],
    stock: (s) => [strap(s)],
    beats: {
      // One is not to let go of her. Nothing had been said about hands.
      *"shaft.catch"(s, play, { hands }) {
        const { ninja, princess: hime } = s.cast;
        hands.k = hands.to = 0;
        const yaw = 1.72,
          f = V(sin(yaw), 0, cos(yaw));
        ninja.yaw = yaw;
        ninja.turn(yaw, 30);
        ninja.up.set(0, 0.62, 0).addScaledVector(f, 0.78).normalize();
        // Both arms are free. They are streaming out behind him.
        ninja.play({ ...poses.fall, pitch: 0, bend: -0.16, nod: -0.74, turn: 0, tilt: -0.16, lo: 0.42, lu: 0.25, lf: -0.9, li: 0, lr: 0, lh: 0, ro: 0.42, ru: 0.35, rf: -0.85, ri: 0, rr: 0, rh: 0, ay: 0.1, az: -0.2, ap: 1.1, by: 0.16, bz: -0.28, bp: 1.2 }, 0.001);
        ninja.feel({ ...looks.strain, open: 1, squint: 0, brow: -0.6, slant: 0.7, mouth: 0.5, wide: 1.25, teeth: 1, smile: -0.2 }, 60);
        hime.play("stand", 0.001);
        hime.look();
        hime.feel({ ...looks.calm, open: 1.12, iris: 0.86, mouth: 0, smile: -0.35, brow: 0.35 }, 60);
        for (const a of [ninja, hime]) (a.p.snap(), (a.p.blinks = false));
        held = nip(s, { off: V(0.36, -0.94, 0.12), yaw: -0.12, plumb: true });
        const drop = (dt: number) => void (ninja.pos.y -= 1.1 * dt);
        s.each.add(drop);
        s.eye.cut((q, t) => {
          q.at.set(3.6, ninja.pos.y + 0.5, 4.7);
          q.to.set(0.74, ninja.pos.y + 0.32, 4.95);
          q.fov = 50 - 2.5 * t;
          q.roll = -0.07;
        });
        s.real.run(s.real.after(0.6, () => s.snap("はなひまへん！", me)));
        yield* play();
        s.each.delete(drop);
      },
      // She is already being carried, thank you.
      *"shaft.carry"(s) {
        const { ninja, princess: hime } = s.cast;
        if (!held) return;
        Object.assign(held.hang, { yaw: 0, plumb: false }).off.set(-0.05, -0.46, 0.13);
        for (const a of [ninja, hime]) a.p.blinks = true;
        ninja.layer("bite", { nod: -0.12 }, 40);
        // For the whole of the way across.
        s.run(
          (function* () {
            for (let t = 0; t < 4.2; t += s.dt) {
              if (!held) return;
              hime.feel({ ...looks.calm, open: 1.12, iris: 0.86, mouth: 0, smile: -0.35, brow: 0.35, blush: 0.4 }, 60);
              yield;
            }
          })(),
        );
      },
      *"shaft.down"(s, play) {
        const { ninja } = s.cast;
        held?.free();
        held = undefined;
        ninja.layer("bite", null, 20);
        yield* play();
        // Bits of collar.
        ninja.layer("pah", (t) => ({ nod: 0.3 * max(0, sin(t * 11)) * Math.exp(-t * 1.5), turn: 0.4 }), 30);
        ninja.feel({ ...looks.strain, mouth: 0.4, teeth: 0 }, 30);
        yield 0.5;
        ninja.layer("pah", null, 20);
      },
      *"hall.blade"(s, play, kit) {
        yield* play();
        blade = kit.blade;
      },
      // The music has started. So has something else.
      *"hall.first"(s, play) {
        yield* standoff(s);
        yield* play();
      },
    },
  },
];
