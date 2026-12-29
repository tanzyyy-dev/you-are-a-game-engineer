// 屋敷 × WILD Free. Where the plans said bamboo, it has put something of about the same length.
import * as T from "three";
import { fixed } from "../camera";
import { looks } from "../face";
import type { Gag } from "../gag";
import { ease, poses } from "../moves";
import { damp, R, V } from "../acts/kit";
import type { Stage } from "../stage";
import { duck } from "./duck";
import { borrow, samples, slab, wear } from "./kit";

const me = { job: "house", maker: "WILD" } as const;
const TIP = 2.04,
  Y = V(0, 1, 0),
  // The one that will be looked at from close by: how high its head is, and how far its nose is ahead of its roots.
  HEAD = 1.98,
  NOSE = 0.313;
/** A sea bream on the hook, and it minds. Drawn from its mouth down; the tail opens things. */
const LIPS = 1.56,
  SIZE = 0.27;
let caught: T.Object3D | undefined,
  calm = 0;
let works: ReturnType<typeof treadmill> | undefined,
  flock: { flee: boolean } | undefined,
  hats: T.Object3D[] = [];
/** The sort that hamsters have, for something larger, who does not have to be asked. */
function treadmill(s: Stage) {
  const root = new T.Group(),
    drum = new T.Group(),
    RAD = 1.95,
    WIDE = 1.35,
    wood = s.matter({ color: 0x8a5a34, roughness: 0.75 }),
    dark = s.matter({ color: 0x4c2f1e, roughness: 0.8 }),
    N = 30;
  for (const x of [WIDE / 2, -WIDE / 2]) {
    const ring = new T.Mesh(new T.TorusGeometry(RAD, 0.075, 8, 56).rotateY(Math.PI / 2), dark);
    ring.position.x = x;
    ring.castShadow = ring.receiveShadow = true;
    drum.add(ring);
  }
  const slats = new T.InstancedMesh(new T.BoxGeometry(WIDE, 0.045, ((2 * Math.PI * RAD) / N) * 0.8), wood, N),
    m = new T.Matrix4();
  for (let i = 0; i < N; i++) slats.setMatrixAt(i, m.makeRotationX((i / N) * 2 * Math.PI).multiply(new T.Matrix4().makeTranslation(0, -RAD, 0)));
  slats.castShadow = slats.receiveShadow = true;
  slats.frustumCulled = false;
  drum.add(slats);
  // Spokes on the far side only, or one would not see who it is.
  for (let i = 0; i < 4; i++) {
    const bar = slab(dark, [0.1, 2 * RAD, 0.12], [-WIDE / 2, 0, 0]);
    bar.rotation.x = (i * Math.PI) / 4;
    drum.add(bar);
  }
  const shaft = slab(dark, [2.4, 0.2, 0.2], [-1.7, 0, 0]),
    bird = duck(s, 4.1);
  bird.root.position.set(0.02, -RAD + 0.03, 0.12);
  root.add(drum, shaft, bird.root);
  return {
    root,
    bird,
    walk(d: number) {
      drum.rotation.x += d / RAD;
      bird.walk(d);
    },
  };
}

export const houseWild: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["puni", "pop", "splash"],
    sounds: {
      // Nothing on it jingles.
      keys: (play, gain, at, o) => (caught ? play("puni", gain * 0.9, at, { rate: 1.6, vary: 0.15 }) : play("keys", gain, at, o)),
    },
    stock: (s) => [s.props.make("bream")],
    beats: {
      *"cell.set"() {
        caught = undefined;
        calm = 0;
      },
      // What comes off his belt is about the right weight.
      *"cell.catch"(s, play, { keys }) {
        yield* play();
        const fish = s.props.make("bream"),
          hung = new T.Group();
        for (const o of keys.children) o.visible = false;
        fish.scale.setScalar(0.2);
        fish.position.y = -LIPS * 0.2;
        hung.add(fish);
        hung.position.y = 0.05;
        hung.scale.setScalar(1 / 1.4);
        keys.add(hung);
        caught = fish;
        s.sound.play("splash", 0.35, s.cast.guard.pos, { rate: 2.2 });
        s.sound.play("pop", 0.6, s.cast.guard.pos, { rate: 0.8 });
        const flap = () => {
          if (!hung.children.length) return void s.each.delete(flap);
          // It goes for a while, has a think, and goes again.
          const on = calm || (Math.sin(s.time * 1.9) > -0.35 ? 1 : 0.12),
            a = Math.sin(s.time * 34) * 0.42 * on;
          hung.rotation.set(0.25 * Math.sin(s.time * 3.1) * on, 0, calm > 1 ? 0 : a);
          fish.rotation.z = calm > 1 ? 0 : -a * 1.3;
          if (calm < 2 && on > 0.5 && Math.random() < 0.09) {
            s.sound.play("puni", 0.28, s.cast.guard.pos, { rate: 1.9, vary: 0.2 });
            s.fx.sparks.emit(hung.getWorldPosition(V()).add(V(0, -0.22, 0)), V(R(-1, 1), R(0.2, 1), R(-1, 1)), { c: 0xcfe2ff, power: 2, life: 0.3, w: 0.006 });
          }
        };
        s.each.add(flap);
        s.run(s.after(1.5, () => s.snap("鍵、釣れる", me)));
      },
      // Tail first, half a turn to the left.
      *"cell.unlock"(s, play, { keys }) {
        yield* play();
        if (!caught) return;
        const { ninja } = s.cast,
          fish = caught;
        calm = 2;
        keys.visible = false;
        ninja.put([-0.3, 3.78], 0);
        ninja.look([-0.52, 0.86, 4.5]);
        ninja.feel({ ...looks.keen, squint: 0.3 }, 60);
        const back = borrow(s, fixed([-1.36, 0.84, 4.5], [-0.5, 0.7, 4.3], 38, { creep: [0.03, 0, 0], blur: 0.06 }));
        yield 0.12;
        // Held by the middle, with the tail pointing the way he points.
        const hand = ninja.p.where("handR", V(), 0, 0, 0.05),
          body = 0.5 * LIPS * SIZE;
        s.add(fish);
        fish.scale.setScalar(SIZE);
        const point = (z: number, a: number) => {
          fish.rotation.set(0, 0, 0);
          fish.rotateX(-Math.PI / 2);
          fish.rotateY(a);
          fish.position.set(hand.x, hand.y + 0.03, hand.z + body + z);
        };
        point(-0.06, 0);
        yield 0.3;
        yield* s.tween(0.16, (k) => point(-0.06 + 0.13 * k, 0), "out");
        s.sound.play("puni", 0.7, hand, { rate: 1.2 });
        s.run(s.tween(0.26, (k) => point(0.07, 1.4 * k), "soft"));
        yield 0.26;
        s.snap("尾びれで、開く", me);
        s.run(
          s.after(0.62, () => {
            back();
            fish.removeFromParent();
            ninja.put([-0.12, 3.72], 0);
          }),
        );
      },
    },
  },
  {
    ...me,
    size: 2,
    lead: true,
    props: { spear: "eel" },
    soft: ["spear"],
    audio: ["puni", "pop"],
    stock: (s) => ["eel", "eel1", "eel2"].map((n) => s.props.field(n, 1).root),
    beats: {
      *"corridor.burst"(s, play, { trap }) {
        const { spots, poles } = trap,
          end = spots.length - 1,
          striped = s.props.field("eel2", 12),
          nosy = s.props.field("eel1", 1),
          rare = new Map<number, number>();
        s.add(striped.root, nosy.root);
        // Like the real ones they all face the same way. A few cannot help looking round.
        spots.forEach((o: { q: T.Quaternion }, i: number) => {
          const curious = i === end || Math.random() < 0.3;
          o.q.setFromEuler(new T.Euler(R(-0.06, 0.06), curious ? Math.PI + R(-0.3, 0.3) : 0.35 + R(-0.35, 0.35), R(-0.06, 0.06)));
          if (i !== end && i % 6 === 2 && rare.size < 12) rare.set(i, rare.size);
        });
        // How far they have gone back down, whether they have found something to look at, and whether
        // the nosy one is the one we are looking out of.
        const low = { k: 0, to: 0, gaze: 0, eyes: false },
          none = V(),
          at = V(),
          full = V(1, 1, 1),
          q = new T.Quaternion(),
          turn = new T.Quaternion();
        let t = -1;
        s.each.add((dt) => {
          if (t < 0) return;
          t += dt;
          for (const f of [poles, striped, nosy]) {
            const k = f === nosy ? 0.03 : 1; // that one is concentrating
            f.uniforms.uTime.value = s.time * 1.5;
            f.uniforms.uGust.value.set(0.2 * k * Math.sin(s.time * 0.9), 0.16 * k * Math.sin(s.time * 0.63 + 1));
          }
          low.k = damp(low.k, low.to, low.to ? 26 : 3.2, dt);
          spots.forEach((o: { x: number; z: number; t: number; h: number; q: T.Quaternion }, i: number) => {
            const a = t - o.t;
            if (a < 0) return;
            const k = ease.out(Math.min(1, a / 0.055)),
              bob = 0.022 * Math.sin(s.time * 2.3 + i * 1.7) + 0.05 * Math.exp(-a * 5) * Math.sin(a * 30);
            at.set(o.x, o.h * k * (1 - low.k) - TIP - low.k * 0.05 + bob * (1 - low.k), o.z);
            q.copy(o.q);
            if (low.gaze) q.slerp(turn.setFromAxisAngle(Y, 0.1 * Math.sin(i)), low.gaze);
            const j = rare.get(i);
            poles.put(i, at, q, j === undefined && i !== end ? full : none);
            if (j !== undefined) striped.put(j, at, q, full);
            if (i === end) nosy.put(0, at, q, low.eyes ? none : full);
          });
        });
        trap.eels = low;
        s.run(
          (function* () {
            yield;
            t = 0;
          })(),
        );
        yield* play();
      },
      *"corridor.nose"(s, _play, { trap }) {
        const { ninja } = s.cast,
          one = trap.spots.at(-1),
          eels = trap.eels;
        const both = () => s.eye.cut(fixed([1.2, 1.02, 10.44], [-0.16, 0.99, 10.24], 34, { creep: [-0.05, 0, 0], blur: 0.2 }));
        both();
        ninja.play({ ...poses.frozen, nod: 0 }, 0.08);
        ninja.look([-0.13, 1.0, 12.4]);
        yield 0.55;
        const n = ninja.p.where("head", V(), 0, 0.2, 0.36);
        // Its head goes where it is told, however it is held.
        const hold = (at: T.Vector3, gap: number, a = 0) => {
          one.q.setFromEuler(new T.Euler(0, Math.PI, a));
          one.x = at.x - HEAD * Math.sin(a);
          one.h = at.y + TIP - HEAD * Math.cos(a);
          one.z = at.z + NOSE + gap;
        };
        hold(n, 0.12);
        trap.last(one.z);
        s.sound.play("spears", 0.55, ninja.pos, { rate: 1.5 });
        s.sound.play("pop", 0.7, ninja.pos, { rate: 0.8 });
        s.hit(0.05, 0.5);
        ninja.play({ ...poses.frozen, z: -0.03, bend: -0.16 }, 0.03);
        const stare = { ...looks.shock, open: 1.3, iris: 0.5, mouth: 0, wide: 0.7, smile: -0.2, round: 0, pale: 0.5 };
        ninja.feel(stare, 60);
        yield 0.8;
        // What he sees. It puts its head on one side.
        ninja.shown = false;
        s.eye.cut(fixed([n.x, n.y + 0.035, n.z - 0.24], [n.x, n.y + 0.005, n.z + 0.4], 36, { blur: 0.1 }));
        yield 0.55;
        s.sound.play("puni", 0.35, ninja.pos, { rate: 0.8, wet: 0.1 });
        yield* s.tween(0.22, (k) => hold(n, 0.12, 0.42 * k));
        yield 0.5;
        // What it sees. So does he.
        ninja.shown = true;
        eels.eyes = true;
        s.eye.cut(fixed([n.x, n.y + 0.06, n.z + 0.92], [n.x, n.y + 0.03, n.z], 38, { blur: 0.16 }));
        yield 0.4;
        ninja.play({ ...poses.frozen, z: -0.03, bend: -0.12, tilt: 0.42 }, 0.12);
        ninja.feel({ ...looks.calm, open: 1.1, iris: 0.85, brow: 0.5, mouth: 0.02, smile: 0, round: 0.3 }, 9);
        yield 0.75;
        eels.eyes = false;
        ninja.p.where("head", n, 0, 0.2, 0.36);
        hold(n, 0.1, 0.3);
        both();
        yield 0.35;
        s.snap("見つめ合う", me);
        yield 0.1;
        s.run(s.tween(0.16, (k) => hold(n, 0.1 - 0.11 * k, 0.3), "out"));
        yield 0.12;
        s.sound.play("puni", 0.9, ninja.pos, { rate: 1.5, wet: 0.1 });
        ninja.feel({ ...looks.shock, open: 1.3, iris: 0.7, mouth: 0.1, round: 1, wide: 0.6, blush: 1, pale: 0 }, 60);
        yield 0.2;
        yield* s.tween(0.3, (k) => hold(n, 0.11 * k - 0.01, 0.3 * (1 - k)));
        yield 0.45;
      },
      // She screams. That is quite enough for a garden eel.
      *"corridor.cross"(s, play, { trap }) {
        const { ninja } = s.cast,
          low = trap.eels;
        const shy = low && s.run(
          (function* () {
            yield () => ninja.pos.y > 1.5;
            yield 0.1;
            low.to = 1;
            s.sound.play("pop", 0.6, V(0, 0.5, 13), { rate: 0.6 });
            for (const o of trap.spots) if (Math.random() < 0.4) s.fx.dust(V(o.x, 0.02, o.z), 1, { size: 0.05, alpha: 0.3, spread: 0.2 });
            yield () => ninja.pos.y < 0.2;
            low.gaze = 1;
            yield 0.35;
            low.to = 0;
          })(),
        );
        yield* play();
        s.stop(shy || undefined);
      },
    },
  },
  {
    ...me,
    size: 3,
    audio: ["quack1", "quack2", "quack3", "flap1", "flap2", "flap3"],
    stock: (s) => [s.props.make("drake"), s.props.make("web"), s.props.many("mallard", 1).root, ...samples(s)],
    beats: {
      // Something has to turn all this.
      *"shaft.set"(s) {
        const mill = treadmill(s);
        mill.root.position.set(-2.55, 0.62, 5.6);
        s.add(mill.root);
        works = mill;
        for (const k of ["g1", "g3"]) if (s.node[k]) s.node[k].visible = false;
        s.each.add((dt) => mill.walk(1.12 * dt));
      },
      // He is going the same way as they are. He has been for some time.
      *"shaft.step"(s, play) {
        const { ninja, princess: hime } = s.cast,
          back = borrow(s, (q) => {
            q.at.set(2.2, 1.02, ninja.pos.z + 0.35);
            q.to.set(-1.6, 0.6, ninja.pos.z + 1.25);
            q.fov = 54;
          });
        // Alongside.
        const mill = works!.root,
          z = mill.position.z;
        mill.position.z = 4.75;
        yield 0.55;
        s.sound.play("quack1", 0.6, mill.position, { rate: 0.6, vary: 0 });
        yield 0.3;
        ninja.look(V(-2.5, 0.2, 4.0));
        yield 0.35;
        hime.look(V(-2.5, 0.2, 4.0));
        yield 0.3;
        s.snap("動力", me);
        yield 0.35;
        ninja.look();
        yield* play();
        s.run(
          (function* () {
            yield () => ninja.pos.z > 3.85;
            hime.look();
            back();
            mill.position.z = z;
          })(),
        );
      },
      // It was supposed to be smoke.
      *"hall.smoke"(s, play) {
        const { ninja, princess: hime, oni } = s.cast,
          crowd = s.lens.tier.crowd ? 44 : 20,
          many = s.props.many("mallard", crowd),
          one = V(1, 1, 1),
          at = V(),
          away = V(),
          e = new T.Euler(),
          q = new T.Quaternion();
        s.add(many.root);
        flock = { flee: false };
        const herd = flock;
        const birds = Array.from({ length: crowd }, (_, i) => ({ x: R(-2.5, 2.5), z: R(8.6, 13.4), yaw: R(-0.5, 0.5), a: R(0, 6), v: R(0.42, 0.75), size: R(1.15, 1.5), up: i < 7 ? 0.6 + 0.24 * i : 0 }));
        let next = 0;
        s.each.add((dt) => {
          next -= dt;
          if (next < 0) {
            next = herd.flee ? 0.14 : R(0.25, 0.6);
            const b = birds[Math.floor(Math.random() * crowd)];
            s.sound.play(`quack${1 + Math.floor(Math.random() * 3)}`, 0.4, at.set(b.x, 0.3, b.z), { vary: 0.16 });
          }
          birds.forEach((b, i) => {
            b.a += dt * b.v * 19;
            let want = 0.5 * Math.sin(s.time * 0.5 + i);
            if (herd.flee) want = Math.PI + 0.3 * Math.sin(i);
            // Round people's feet, and round the lens.
            for (const [p, r] of [[oni.pos, 0.95], [ninja.pos, 0.55], [hime.pos, 0.55], [s.eye.shot.at, 0.85]] as const) {
              away.set(b.x - p.x, 0, b.z - p.z);
              const d = away.length();
              if (d < r) {
                b.x += (away.x / (d + 0.01)) * (r - d) * Math.min(1, 6 * dt);
                b.z += (away.z / (d + 0.01)) * (r - d) * Math.min(1, 6 * dt);
              }
            }
            b.yaw += (want - b.yaw) * Math.min(1, 2.2 * dt);
            const v = b.v * (herd.flee ? 4.5 : 1);
            b.x = T.MathUtils.clamp(b.x + Math.sin(b.yaw) * v * dt, -2.9, 2.9);
            b.z += Math.cos(b.yaw) * v * dt;
            if (!herd.flee && b.z > 14.8) b.z -= 6.4;
            b.up = Math.max(0, b.up - 1.1 * dt);
            q.setFromEuler(e.set(0, b.yaw, 0.13 * Math.sin(b.a)));
            many.put(i, at.set(b.x, b.up + 0.012 * Math.abs(Math.sin(b.a)), b.z), q, one.setScalar(b.z < 1 ? 0 : b.size));
          });
        });
        s.sound.play("flap1", 0.8, V(0, 1, 11));
        s.sound.play("quack2", 0.9, V(0, 0.4, 11.4), { rate: 0.9 });
        s.fx.chips.emit(V(0, 1, 11.4), V(0, 1, 0), [0.03, 0.01, 0.07], { life: 0.4, c: 0xf6f3ea });
        // Nobody will notice two more.
        oni.shown = false;
        s.subject = ninja;
        const waddle = (t: number) => ({ y: -0.24, bend: 0.3, nod: -0.24, ap: 0.4, bp: 0.4, roll: 0.13 * Math.sin(t * 9), lo: 0.55, lu: -0.4, lf: -0.4, lb: -0.6, li: 0, lr: 0, lh: 0, ro: 0.55, ru: -0.4, rf: -0.4, rb: -0.6, ri: 0, rr: 0, rh: 0 });
        hats = [ninja, hime].map((a) => {
          const d = duck(s, 1.35);
          wear(a, "head", d.root, [0, 0.52, -0.02], { size: 1.35 });
          return d.root;
        });
        ninja.put([-0.42, 10.7], 0.05);
        hime.put([0.5, 10.25], -0.05);
        for (const a of [ninja, hime]) {
          a.play("stand", 0.01);
          a.layer("duck", waddle, 60);
          a.feel({ ...looks.calm, open: 0.9, brow: 0.2, mouth: 0, round: 0.6, smile: 0 }, 60);
          a.look();
        }
        ninja.start([[-0.3, 12.6]], { gait: "tiptoe", speed: 0.62, from: 0.6 });
        hime.start([[0.62, 12.15]], { gait: "tiptoe", speed: 0.62, from: 0.6 });
        s.eye.cut(fixed([0.15, 0.46, 14.0], [0.03, 0.62, 11.0], 42, { creep: [0, 0, 0.05], blur: 0.05 }));
        yield 1.35;
        s.snap("鴨にまぎれて", me);
        s.sound.play("quack3", 0.6, hime.pos, { rate: 1.2 });
        hime.layer("say", (t) => ({ nod: -0.24 - 0.2 * Math.sin(Math.min(1, t * 3) * Math.PI) }), 30);
        yield 1.35;
        for (const a of [ninja, hime]) {
          a.halt();
          for (const l of ["duck", "say"]) a.layer(l, null, 99);
        }
        oni.shown = true;
        yield* play();
      },
      *"hall.run"(s, play) {
        if (flock) flock.flee = true;
        for (const h of hats) h.removeFromParent();
        hats = [];
        yield* play();
      },
    },
  },
];
