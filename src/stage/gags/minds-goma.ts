// 敵 × GOMA 2. The enemy has been approached, and is only too pleased to be of assistance.
import * as T from "three";
import { face, fixed } from "../camera";
import type { Script } from "../clock";
import { looks } from "../face";
import type { Gag } from "../gag";
import type { Part } from "../puppet";
import type { Stage } from "../stage";
import { pole, V } from "../acts/kit";
import { loom } from "../acts/hall";
import { poses } from "../moves";
import { samples, slab, watchWheel, wear } from "./kit";
import { disarm, grip, raise, regard, stiffen } from "./peace";

const me = { job: "minds", maker: "GOMA" } as const;
/** A gate on both palms, overhead. */
const atlas: Part = { y: -0.06, z: -0.02, bend: -0.06, nod: 0.12, ax: 0.14, bx: 0.14, az: 0.05, bz: -0.05, aw: 0.35, bw: 0.35, lo: 0.42, lu: 0.86, lf: 0.18, li: 0.2, lr: 0.2, lh: 0, ro: 0.42, ru: 0.86, rf: 0.18, ri: 0.2, rr: 0.2, rh: 0 };
/** Something held out in both hands, the way one hands back what is not one's own. */
const offer: Part = { y: -0.03, bend: 0.2, nod: 0.08, lo: 0.06, lu: -0.12, lf: 0.86, li: 0.3, lr: 0.3, lh: 0, lt: -0.9, ro: 0.06, ru: -0.12, rf: 0.86, ri: 0.3, rr: 0.3, rh: 0, rt: -0.9 };
const tidy = (f: number, i = 0.35): Part => ({ bend: 0.6, pitch: 0.14, y: -0.12, nod: 0.12, ro: 0.0, ru: -0.42, rf: f, ri: i, rr: i, rh: 0 });
/** The cloth they hid behind, pressed and folded, still pretending to be a wall. */
function folded(s: Stage) {
  const map = s.paint("folded-wall", 512, 256, (g) => {
    g.fillStyle = "#b9a27c";
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? "90,70,44" : "226,210,176"},${0.05 + Math.random() * 0.1})`;
      g.fillRect(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 9, 1 + Math.random() * 2);
    }
    g.fillStyle = "#4a2f1e";
    for (const x of [58, 398]) g.fillRect(x, 0, 52, 256);
    g.fillStyle = "#36211492";
    for (const x of [58, 398]) for (let i = 0; i < 4; i++) g.fillRect(x + 6 + i * 12, 0, 2, 256);
  });
  const pile = new T.Group(),
    m = s.matter({ map, roughness: 0.9 });
  for (let i = 0; i < 4; i++) pile.add(slab(m, [0.72 - 0.012 * i, 0.05, 0.4 - 0.008 * i], [0.006 * (i % 2 ? 1 : -1), 0.03 + 0.052 * i, 0]));
  return pile;
}
/** A knuckle on a gate a foot thick. */
function* knock(s: Stage, n: number): Script {
  for (let i = 0; i < n; i++) {
    s.sound.play("stick", 0.9, V(0.2, 1.3, 0.1), { rate: 0.62, vary: 0.04, wet: 0.25 });
    s.sound.play("thud", 0.35, V(0.2, 1.3, 0.1), { rate: 1.7, vary: 0.04 });
    yield 0.26;
  }
}

export const mindsGoma: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_k_go"],
    beats: {
      // The keys have slipped to the very end of the hook. One does not like to see that.
      *"cell.wake"(s, play, { loose }) {
        const { guard, ninja } = s.cast,
          hook = V();
        yield* play();
        const nose = () => guard.p.where("head", hook, -0.13, 0.4, 0.44);
        s.sound.play("keys", 0.4, guard.pos, { rate: 1.35 });
        yield* s.tween(0.22, (k) => Object.assign(loose, { x: 0.035 * k, y: -0.05 * k, roll: 0.85 * k }), "in");
        guard.look(nose().clone());
        guard.feel({ ...looks.alert, open: 1.0, gy: 0.2, brow: 0.5, mouth: 0.12 }, 16);
        s.eye.cut(face(guard, [-0.62, 0.02, 1.5], 31, { creep: [0, 0, -0.03], aim: [-0.06, -0.02, 0.2], blur: 0.12 }));
        yield 0.6;
        // Up comes the hand with the dumplings, and gives it a push with one finger.
        const reach = guard.p.grasp.R,
          low = guard.p.where("handR", V());
        reach.at.copy(low);
        yield* s.tween(0.5, (k) => {
          reach.k = Math.min(1, k * 3);
          reach.at.lerpVectors(low, nose().clone().add(V(-0.02, -0.2, 0.02)), k);
        }, "soft");
        s.run(s.tween(0.18, (k) => Object.assign(loose, { x: 0.035 * (1 - k), y: -0.05 * (1 - k) + 0.02 * Math.sin(Math.PI * k), roll: 0.85 * (1 - k) }), "out"));
        yield* s.tween(0.16, (k) => reach.at.copy(nose()).add(V(-0.02, -0.2 + 0.09 * Math.sin(Math.PI * k), 0.02)), "line");
        s.sound.play("keys", 0.5, guard.pos, { rate: 1.1 });
        s.sound.play("lock", 0.25, guard.pos, { rate: 1.6 });
        Object.assign(loose, { x: 0, y: 0, roll: 0 });
        guard.feel({ ...looks.soft, open: 0, happy: 0.8, smile: 0.9, blush: 0.5 }, 12);
        const sec = s.say("k_go", guard);
        guard.layer("go", { nod: 0.2 }, 6);
        yield 0.5;
        s.snap("鍵を、掛け直す", me);
        const from = reach.at.clone();
        s.run(s.tween(0.6, (k) => ((reach.k = 1 - k), reach.at.lerpVectors(from, low, k)), "soft"));
        yield Math.max(0.3, sec - 1.1);
        // Up there somebody bows, as far as one can bow with one's head down.
        s.subject = ninja;
        s.eye.cut(face(ninja, [-0.3, -0.6, -1.3], 34, { yaw: 0 }));
        ninja.feel({ ...looks.alert, open: 1.1, mouth: 0.05, wet: 0.2 }, 20);
        yield 0.5;
        ninja.layer("thanks", (t) => ({ nod: -0.4 - 0.4 * Math.sin(Math.PI * Math.min(1, t / 0.6)) }), 30);
        yield 0.75;
        ninja.layer("thanks", null, 9);
        reach.k = 0;
        guard.look();
        guard.layer("go", null, 6);
        s.subject = guard;
        s.eye.cut(face(guard, [-0.18, 0, 1.45], 30, { creep: [0, 0, -0.06], aim: [0, -0.04, 0] }));
      },
    },
  },
  {
    ...me,
    size: 2,
    audio: ["say_k_forgot"],
    beats: {
      // The hem has come away from the wall. He would not feel right, leaving it like that.
      *"hide.leave"(s, play, { veil, span, staff }) {
        const { guard } = s.cast,
          ear = V(-1.0, 0.34, span[1] - 0.04),
          cloth = new T.Mesh(new T.PlaneGeometry(0.46, 0.4, 8, 1).translate(-0.23, 0, 0), s.matter({ color: 0x8f7d5e, roughness: 0.95, side: T.DoubleSide }));
        const p = cloth.geometry.attributes.position,
          flat = p.clone();
        /** How far that corner has curled over. */
        const curl = (k: number) => {
          for (let i = 0; i < p.count; i++) {
            const a = -flat.getX(i) / 0.46,
              w = 2.3 * k * a;
            p.setXYZ(i, -(k > 0.01 ? Math.sin(w) / (2.3 * k) : a) * 0.46, flat.getY(i) * (1 - 0.35 * a * k), (k > 0.01 ? (1 - Math.cos(w)) / (2.3 * k) : 0) * 0.46);
          }
          p.needsUpdate = true;
          cloth.geometry.computeVertexNormals();
          cloth.visible = k > 0.02;
        };
        cloth.position.copy(ear);
        cloth.rotation.y = Math.PI / 2;
        curl(1);
        s.add(cloth);
        s.eye.cut(fixed([1.05, 0.88, 28.15], [-0.66, 0.6, 26.72], 41, { creep: [-0.02, 0, -0.03], blur: 0.05 }));
        guard.look(ear);
        guard.feel({ ...looks.alert, open: 0.95, brow: 0.5, mouth: 0.05 }, 9);
        yield 0.35;
        guard.start([[-0.22, 26.66]], { gait: "tiptoe", speed: 1.5, face: -Math.PI / 2 });
        yield () => !guard.moving;
        // This takes a free hand. The staff can stand by itself for a moment.
        staff.free();
        const prop = s.props.make("staff");
        prop.position.set(-1.2, 0.93, 27.6);
        prop.rotation.set(0, 0, 0.27);
        s.add(prop);
        guard.layer("tidy", tidy(0.8), 8);
        yield 0.45;
        s.sound.play("silk", 0.5, ear);
        yield* s.tween(0.45, (k) => curl(1 - k), "soft");
        for (let i = 0; i < 2; i++) {
          guard.layer("tidy", tidy(0.96, 0), 30);
          yield 0.09;
          s.sound.play("silk", 0.35, ear, { rate: 1.6 });
          veil.jolt = 0.5;
          guard.layer("tidy", tidy(0.78, 0), 24);
          yield 0.14;
        }
        s.snap("端を、直す", me);
        guard.feel({ ...looks.soft, open: 0, happy: 0.8, smile: 1, blush: 0.4 }, 9);
        guard.layer("tidy", null, 6);
        yield 0.55;
        // Sorry to have troubled you.
        guard.layer("bow", { bend: 0.5, nod: 0.3 }, 7);
        yield 0.6;
        guard.layer("bow", null, 7);
        guard.look();
        yield 0.3;
        cloth.removeFromParent();
        prop.removeFromParent();
        pole(s, guard);
        yield* play();
      },
      // They have left something behind.
      *"hide.alarm"(s, _play, { veil, under }) {
        const { guard, ninja, princess: hime } = s.cast;
        under(false);
        s.subject = guard;
        s.eye.cut(fixed([0.62, 1.0, 26.3], [-0.12, 0.94, 24.35], 36, { creep: [0, 0, -0.03], blur: 0.1 }));
        // Off comes the wall; then in half, and in half again.
        const pile = folded(s);
        pile.scale.setScalar(0.001);
        const l = V(),
          r = V();
        s.add(pile);
        s.each.add(() => {
          guard.p.grip("L").getWorldPosition(l);
          guard.p.grip("R").getWorldPosition(r);
          pile.position.addVectors(l, r).multiplyScalar(0.5).add(V(0, 0.03, 0));
          pile.rotation.y = guard.yaw;
        });
        guard.play({ ...poses.stand }, 0.05);
        guard.layer("pole", null, 30);
        guard.layer("lamp", null, 30);
        guard.layer("offer", offer, 14);
        yield 0.3;
        s.sound.play("silk", 0.8, guard.pos, { rate: 0.9 });
        veil.mesh.visible = false;
        for (let i = 0; i < 3; i++) {
          const w = 0.5 - 0.06 * i;
          s.run(s.tween(0.14, (k) => pile.scale.set(w + 0.4 * (1 - k), 0.5 + 0.12 * i, w + 0.5 * (1 - k)), "out"));
          s.sound.play("silk", 0.5, guard.pos, { rate: 1.3 + 0.2 * i });
          yield 0.2;
        }
        pile.scale.setScalar(0.62);
        guard.feel({ ...looks.alert, open: 1.05, brow: 0.6, mouth: 0.2 }, 20);
        guard.look(ninja);
        yield 0.35;
        s.sound.cue("escape", { now: true });
        s.sound.level(0.9, 0.2);
        s.hud.film(false);
        s.hud.sense(1);
        s.hud.goal("逃げろ！");
        s.say("run", ninja);
        ninja.feel("strain", 30);
        hime.feel("fear", 20);
        ninja.look();
        hime.look();
        ninja.put([-0.72, 26.6], 0.4);
        hime.put([-0.7, 26.0], 0.4);
        const grip = s.link(ninja, "R", hime, "L");
        ninja.play("stand");
        hime.play("stand");
        s.eye.cut(fixed([0.75, 0.92, 29.0], [-0.25, 0.86, 25.6], 50, { creep: [-0.05, 0, 0.1] }));
        ninja.start([[-0.3, 27.4], [-0.12, 29.6]], { gait: "dash", speed: 2.9, stop: false });
        hime.follow(ninja, 0.78, 0, "patter", 5.4);
        guard.look();
        guard.start([[0.4, 25.4], [0.42, 28.4]], { gait: "patter", speed: 2.6, stop: false });
        yield 0.35;
        s.say("k_forgot", guard);
        yield 0.35;
        s.snap("お忘れ物ですぞー！", me);
        yield () => ninja.pos.z > 28.5;
        grip.to = 0;
        yield 0.35;
        guard.layer("offer", null, 99);
      },
      // It has gone on his head, so as to have both hands free for looking.
      *"deadend.after"(s, play) {
        wear(s.cast.guard, "head", folded(s), [0, 0.56, 0], { size: 0.85 });
        yield* play();
      },
      *"shaft.guard"(s, play) {
        wear(s.cast.guard, "head", folded(s), [0, 0.56, 0], { size: 0.85 });
        s.run(s.after(0.9, () => s.snap("お忘れ物、回る", me)));
        yield* watchWheel(s, play);
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["say_k_first", "say_k_thanks", "say_k_lost"],
    stock: (s) => [...samples(s), folded(s)],
    beats: {
      // A gate the weight of a house is on its way down. Somebody is good enough to hold it.
      *"hall.gate"(s, _play, { door, under, prone, flat, blade }) {
        const { ninja, princess: hime, oni } = s.cast,
          mood = s.glow.uniforms.uMood.value,
          sill = V(0, 0, 27.1),
          haul: Part = { y: -0.13, z: -0.06, pitch: -0.36, bend: 0.2, nod: 0.02, turn: 0.6, ax: 0.05, bx: 0.05, az: 0.24, bz: 0.1, ap: -0.35, bp: -0.1, lo: 0.0, lu: -0.25, lf: 0.98, ro: 0.0, ru: -0.25, rf: 0.98, li: 1, lr: 1, lh: 0.8, ri: 1, rr: 1, rh: 0.8 };
        for (const j of under) s.stop(j);
        s.subject = hime;
        hime.put([0.04, 28.08], Math.PI + 0.3);
        hime.play(haul, 0.001);
        hime.look();
        hime.p.blinks = ninja.p.blinks = false;
        hime.feel({ ...looks.strain, mouth: 0.75, wet: 0.7 }, 60);
        ninja.put([0.16, 27.0], -0.16);
        ninja.play({ ...flat, nod: -0.95 }, 0.001);
        ninja.look();
        ninja.feel({ ...looks.shock, mouth: 0.4 }, 60);
        s.link(ninja, "R", hime, "L").k = 1;
        oni.shown = false;
        door.indoors = false;
        door.lift = 0.98;
        mood.x = 0.6;
        s.fx.smoke.clear();
        s.eye.cut(fixed([-2.75, 0.5, 28.25], [0.1, 0.62, 27.72], 44, { creep: [0.06, 0, 0] }));
        s.slow(0.13, 1.05);
        s.sound.play("gears", 0.9, V(0, 3, 27), { rate: 1.7 });
        let v = 0,
          held = false;
        const STOP = 0.5;
        const drop = (dt: number) => {
          v += 9.8 * dt;
          door.lift = Math.max(STOP, door.lift - v * dt);
          if (door.lift === STOP) (s.each.delete(drop), (held = true));
        };
        s.each.add(drop);
        yield () => held;
        // As far as his shoulder blades, and there it stays.
        s.sound.level(0, 0.03);
        s.sound.play("heavy", 0.9, sill, { rate: 1.3 });
        s.sound.play("armor", 0.8, sill, { rate: 0.9 });
        s.eye.kick(0.5);
        s.fx.dust(V(0, 2.8, 27.4), 16, { spread: 1.6, up: -0.7, alpha: 0.35 });
        s.run(
          (function* (): Script {
            for (let t = 0; t < 0.5; t += s.dt) {
              door.lift = STOP + 0.025 * Math.exp(-t * 7) * Math.sin(t * 40);
              yield;
            }
          })(),
        );
        for (const a of [ninja, hime]) a.feel({ ...looks.shock, open: 1.3, iris: 0.5, mouth: 0.12 }, 40);
        yield* s.pause(0.9);
        hime.play({ ...haul, pitch: -0.14, nod: -0.3, turn: 0 }, 0.18);
        ninja.play({ ...prone, nod: -0.62, turn: 0.35 }, 0.18);
        yield* s.pause(0.95);

        // Whoever it is has a good strong back.
        disarm(blade);
        s.subject = oni;
        oni.shown = true;
        oni.put([0, 26.92], 0);
        oni.play(atlas, 0.001);
        oni.look();
        const hands = grip(s, oni, (side) => sill.clone().set(0.46 * side, door.lift + 0.02, 27.06));
        const low = { k: 1 };
        oni.layer("strain", (t) => ({ side: 0.014 * Math.sin(t * 43), y: -0.17 * low.k }), 60);
        for (const a of [ninja, hime]) s.unlink(a);
        ninja.put([1.0, 28.0], -0.6);
        hime.put([-1.02, 28.35], Math.PI - 0.5);
        ninja.play({ ...prone, nod: -1.1, lo: 0.8, lu: 0.6, ro: 0.8, ru: 0.6 }, 0.01);
        hime.play({ y: -0.36, z: -0.1, pitch: -0.4, bend: 0.2, nod: -0.4, az: 0.42, bz: 0.36, ax: 0.1, bx: 0.1, ap: -0.9, bp: -0.9, lo: 0.8, lu: -0.3, lf: -0.4, ro: 0.8, ru: -0.3, rf: -0.4, li: 0, lr: 0, ri: 0, rr: 0 }, 0.01);
        ninja.look(oni);
        hime.look(oni);
        door.lift = 1.72;
        s.eye.cut(fixed([-0.12, 0.72, 31.1], [0.02, 1.24, 27.1], 45, { creep: [0.01, 0.02, -0.06] }));
        s.sound.play("creak", 0.8, sill, { rate: 0.6 });
        s.run(s.tween(0.9, (k) => ((door.lift = 1.72 + 0.42 * k), (low.k = 1 - k))));
        yield 1.25;
        const sec = s.say("k_first", oni);
        oni.layer("nod", { nod: 0.16, bend: 0.06 }, 6);
        yield 1.35;
        s.snap("お先に、どうぞ", me);
        // There is a way out, with his chin.
        oni.layer("nod", { nod: -0.1, turn: 0.22, tilt: -0.08 }, 7);
        yield sec - 1.35 + 0.25;
        oni.layer("nod", null, 5);

        // One gets up, dusts oneself down, and does the thing properly.
        ninja.play("stand", 0.2);
        hime.play("demure", 0.2);
        for (const a of [ninja, hime]) a.p.blinks = true;
        ninja.turn(-2.75, 9);
        hime.turn(2.75, 9);
        yield 0.5;
        hime.feel({ ...looks.soft, open: 0.8, blush: 0.6, brow: 0.5 }, 9);
        ninja.feel({ ...looks.calm, brow: 0.4 }, 9);
        const thanks = s.say("k_thanks", hime);
        yield 0.6;
        for (const a of [ninja, hime]) a.layer("bow", { bend: 0.5, nod: 0.34, pitch: 0.1 }, 7);
        yield thanks - 0.6 + 0.2;
        for (const a of [ninja, hime]) (a.layer("bow", null, 7), a.look());
        ninja.start([[1.15, 31.6]], { gait: "tiptoe", speed: 1.15 });
        hime.start([[-1.15, 31.9]], { gait: "tiptoe", speed: 1.15 });
        yield 1.25;
        hands.free();
        s.sound.level(1, 0.1);
      },
      // Whoever is out there now has been brought up to knock.
      *"cliff.door"(s, _play, { blade, hunt }) {
        const { ninja, princess: hime } = s.cast;
        disarm(blade);
        hunt.on = false;
        yield 0.35;
        yield* knock(s, 2);
        stiffen(s, 0.05);
        yield 1.35;
        yield* knock(s, 3);
        ninja.layer("slide", { turn: -0.32, tilt: 0.08 }, 5);
        yield 0.75;
        s.say("hii", hime);
        yield 0.62;
      },
      *"cliff.gate"(s) {
        const { ninja, princess: hime, oni } = s.cast,
          gate = s.node.gate;
        s.sound.cue(undefined, { out: 0.8 });
        yield 0.55;
        for (const a of [ninja, hime]) a.layer("flinch", { y: -0.1, bend: 0.24, nod: 0.1, lu: 0.3, ru: 0.3, lf: 0.5, rf: 0.5 }, 30);
        oni.shown = true;
        oni.put([0.05, -0.35], 0);
        oni.look();
        oni.play(atlas, 0.001);
        const hands = grip(s, oni, (side) => V(0.05 + 0.46 * side, gate.position.y + 0.02, 0.02)),
          low = { k: 1 };
        oni.layer("strain", () => ({ y: -0.2 * low.k, bend: 0.2 * low.k }), 60);
        s.run(s.tween(1.5, (k) => (low.k = 1 - k)));
        yield* raise(s, 0, 2.12, 1.5);
        yield 0.35;
        // He puts it up where it will stay, and goes back for something.
        yield* raise(s, 2.12, 2.75, 0.3);
        hands.free();
        oni.p.grasp.L.k = oni.p.grasp.R.k = 0;
        oni.layer("strain", null, 20);
        const cloth = folded(s);
        cloth.scale.setScalar(1.15);
        s.add(cloth);
        const l = V(),
          r = V();
        s.each.add(() => {
          oni.p.grip("L").getWorldPosition(l);
          oni.p.grip("R").getWorldPosition(r);
          cloth.position.addVectors(l, r).multiplyScalar(0.5);
          cloth.position.y += 0.05;
          cloth.rotation.set(0, oni.yaw, 0);
          cloth.visible = oni.shown && !oni.loose;
        });
        oni.play({ ...loom, bend: 0.1 }, 0.05);
        oni.layer("offer", offer, 14);
        for (const a of [ninja, hime]) (a.layer("flinch", null, 4), a.feel({ ...looks.alert, open: 1.2, mouth: 0.12 }, 9));
        // Short steps, and rather a lot of them: he would hate to have missed them.
        oni.start([[0.05, 5]], { gait: "patter", speed: 2.1 });
        yield 0.95;
      },
      *"cliff.end"(s) {
        const { ninja, princess: hime, oni } = s.cast;
        s.subject = oni;
        oni.put([0.05, 2.2], 0);
        oni.start([[0.05, 4.7]], { gait: "patter", speed: 2.1, from: 2.1 });
        s.eye.cut(fixed([-3.3, 0.34, 7.2], [-0.05, 1.32, 3.9], 42, { creep: [0, 0, 0.1] }));
        yield 1.35;
        s.eye.cut(face(oni, [0.45, -0.3, 2.9], 36, { yaw: 0, lag: 9, creep: [0, 0, -0.05], aim: [0, -0.34, 0] }));
        yield 0.3;
        const sec = s.say("k_lost", oni);
        yield 0.85;
        oni.layer("bow", { bend: 0.36, nod: 0.2, pitch: 0.12 }, 6);
        s.snap("お忘れ物ですよ", me);
        yield sec - 0.85 + 0.45;
        // Theirs, there is no denying it. They had been so sure that it was not coming back.
        const lit = regard(s);
        oni.shown = false; // or his parcel is in the way
        ninja.play("ready", 0.01);
        hime.play("clutch", 0.01);
        ninja.look([0, 1.6, 4.6]);
        hime.look([0, 1.6, 4.6]);
        ninja.feel({ ...looks.alert, open: 1.1, mouth: 0.05, blush: 0.4 }, 60);
        hime.feel({ ...looks.alert, open: 1.1, brow: 0.3, blush: 0.4 }, 60);
        yield 0.95;
        hime.look(ninja);
        ninja.look(hime);
        yield 0.95;
        oni.shown = true;
        lit();
      },
      // They leave without it. He was only trying to help.
      *"cliff.jump"(s, _play, { fall }) {
        const { oni } = s.cast;
        oni.put([0, 5.1], 0);
        oni.play({ y: -0.02, bend: 0.1, nod: 0.05 }, 0.01);
        oni.layer("bow", null, 99);
        s.eye.cut(fixed([-4.6, 0.8, 11.9], [0, 0.86, 7.4], 46, { creep: [0, -0.03, 0.04] }));
        yield 0.5;
        oni.layer("bow", { bend: 0.62, nod: 0.42, pitch: 0.2 }, 8);
        s.sound.play("silk", 0.7, oni.pos);
        yield 0.7;
        s.slow(0.35, 1.3);
        fall();
        yield 0.42;
        // He has looked up.
        oni.layer("bow", { bend: 0.1, nod: -0.2, tilt: 0.14 }, 9);
        yield 0.3;
      },
      *"cliff.rise"(s, play) {
        for (const l of ["offer", "bow"]) s.cast.oni.layer(l, null, 99);
        yield* play();
      },
    },
  },
];
