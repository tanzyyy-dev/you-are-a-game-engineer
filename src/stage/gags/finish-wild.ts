// 仕上げ × WILD Free. It was asked to follow what matters. There were seven of them, crossing.
import * as T from "three";
import type { Actor } from "../actor";
import type { Script } from "../clock";
import type { Gag } from "../gag";
import { duck } from "./duck";
import type { Stage } from "../stage";
import { clamp, damp, R, V, type Sword } from "../acts/kit";
import { borrow } from "./kit";

const me = { job: "finish", maker: "WILD" } as const;
const { sin, cos, PI, max } = Math;
/** Where the floor is going to come apart, as far as anybody with short legs is concerned. */
const EDGE = -0.03,
  FAR = 0.24,
  LANE = 5.55;
type Bird = {
  root: T.Group;
  body: T.Object3D;
  feet: T.Object3D[];
  x: number;
  y: number;
  up: number; // how fast it is rising
  gap: number; // how far behind the one in front it likes to be
  step: number;
  turn: number; // away from the way it is going
  look: number;
  tip: number;
  over: boolean; // on the far side of it
  wait: number; // until when it stands still
};
class Family {
  readonly root = new T.Group();
  readonly all: Bird[];
  /** The house is in two halves now. */
  split = false;
  /** What a lens would do best to follow. */
  readonly at = V(-0.55, 0, LANE);
  /** Everybody has a moment of their own; hers comes last. */
  private nerve = 0;
  constructor(private s: Stage) {
    const bird = (kind: string, gap: number, x: number): Bird => {
      const root = new T.Group(),
        body = s.props.make(kind),
        feet = kind === "drake" ? [1, -1].map((q) => ((f) => (f.position.set(0.045 * q, 0.075, 0), f))(s.props.make("web"))) : [];
      root.add(body, ...feet);
      root.scale.setScalar(kind === "drake" ? 1.12 : R(1.02, 1.16));
      this.root.add(root);
      return { root, body, feet, x, y: 0, up: 0, gap, step: R(0, 6), turn: 0, look: 0, tip: 0, over: false, wait: 0 };
    };
    let x = -1.5;
    const young = [0.32, 0.2, 0.19, 0.21, 0.2, 0.42].filter((_, i) => s.lens.tier.crowd || i > 2);
    this.all = [["drake", 0], ...young.map((gap) => ["duckling", gap])].map(([kind, gap]) => bird(kind as string, gap as number, (x -= gap as number)));
    this.root.position.z = LANE;
    s.add(this.root);
  }
  /** Everyone, off the floor. */
  alarm(now: number) {
    this.split = true;
    this.all.forEach((b, i) => {
      b.up = i ? R(0.9, 1.2) : 0.7;
      b.wait = now + 0.75 + 0.1 * i;
      if (b.x > EDGE) b.over = true;
    });
    this.all[0].look = -1.9;
  }
  get last() {
    return this.all[this.all.length - 1];
  }
  peep(b: Bird, gain = 0.4) {
    this.s.sound.play(`peep${1 + Math.floor(Math.random() * 3)}`, gain, V(b.x, 0.1, LANE), { vary: 0.15 });
  }
  update(dt: number, now: number) {
    const { all, last } = this;
    all.forEach((b, i) => {
      const front = all[i - 1];
      let v = i ? clamp((front.x - b.gap - b.x) * 6, 0, 0.75) : last.over ? 0.42 : this.split ? 0.15 : 0.36;
      if (now < b.wait) v = 0;
      const aloft = b.y > 0 || b.up > 0;
      if (this.split && !b.over && now >= b.wait) {
        if (b === last && b.x > EDGE - 0.12 && !this.nerve) {
          // It is a long way down, if one is that size.
          this.nerve = now;
          b.wait = now + 0.95;
          v = 0;
        } else if (b === last && this.nerve && now < this.nerve + 1.45) {
          v = -0.24; // three steps back
        } else if (b.x > EDGE - 0.02 && !aloft) {
          b.over = true;
          b.up = b === last ? 1.75 : R(1.15, 1.35);
          this.peep(b, b === last ? 0.8 : 0.35);
          if (b === last) b.look = 0;
        } else if (b === last && this.nerve) v = 0.95;
      }
      if (b.over && b.x < FAR && aloft) v = max(v, 0.85);
      b.x += v * dt;
      if (aloft) {
        b.y += b.up * dt;
        b.up -= 8.5 * dt;
        if (b.y <= 0) {
          b.y = b.up = 0;
          if (b === last && b.over) this.s.fx.dust(V(b.x, 0.02, LANE), 3, { size: 0.04, alpha: 0.3, spread: 0.2 });
        }
      }
      b.step += (v * dt * 2 * PI) / (i ? 0.075 : 0.19);
      const w = aloft ? 0 : clamp(Math.abs(v) * 6, 0, 1);
      if (i === 0 && now > b.wait + 0.4 && this.split) b.look = last.over ? 0 : -0.55;
      b.turn = damp(b.turn, b.look, 7, dt);
      const peek = b === last && this.nerve && !b.over && now < this.nerve + 0.95;
      b.tip = damp(b.tip, peek ? 0.5 : aloft ? clamp(-b.up * 0.35, -0.5, 0.4) : 0, 11, dt);
      b.root.position.set(b.x, b.y, i ? 0.03 * sin(i * 2.3) : 0);
      b.root.rotation.y = PI / 2 + 0.16 + b.turn;
      b.body.rotation.set(b.tip, 0.07 * cos(b.step) * w, (i ? 0.2 : 0.11) * sin(b.step) * w);
      b.body.position.y = (i ? 0.013 : 0.008) * Math.abs(sin(b.step)) * w;
      b.feet.forEach((f, j) => {
        const a = b.step + j * PI;
        f.rotation.x = aloft ? 0.8 : 0.6 * sin(a) * w;
        f.position.y = 0.075 + 0.02 * max(0, cos(a)) * w;
      });
      if (i && Math.random() < dt * 0.35) this.peep(b, 0.22);
    });
    // Between the first and the last of them, and at the end only the last.
    const want = this.nerve && !last.over ? last.x + 0.16 : last.over ? (all[0].x + last.x) / 2 : all[0].x * 0.62 + last.x * 0.38;
    this.at.x = damp(this.at.x, clamp(want, -0.7, 0.95), 1.9, dt);
  }
}
let blade: Sword | undefined;

export const finishWild: Gag[] = [
  {
    ...me,
    size: 1,
    audio: ["say_y_ninja"],
    beats: {
      // From behind the grass, so as not to disturb it.
      *"cell.hang"(s, play) {
        yield* play();
        const { ninja } = s.cast,
          tuft = new T.Group();
        for (let i = 0; i < 5; i++) {
          const g = s.props.make("susuki");
          g.position.set([-0.33, -0.22, 0.3, 0.41, 0.24][i], [-0.98, -1.08, -1.0, -1.12, -1.16][i], -0.62 - 0.06 * i);
          g.rotation.set(0.05, i * 1.7, [0.16, -0.1, -0.2, 0.1, 0.12][i]);
          g.scale.setScalar(0.62);
          tuft.add(g);
        }
        s.scene.add(tuft);
        const keep = () => {
          s.eye.cam.updateWorldMatrix(true, false);
          tuft.position.copy(s.eye.cam.position);
          tuft.quaternion.copy(s.eye.cam.quaternion);
          tuft.children.forEach((g, i) => (g.rotation.x = 0.05 + 0.03 * sin(s.time * 1.3 + i)));
        };
        s.each.add(keep);
        const back = borrow(s, (q, t) => {
          q.at.set(-0.9, 0.62, 0.62).add(V(0.02 * t, 0.01 * t, 0.02 * t));
          q.to.set(1.0, 2.62, 2.72);
          q.fov = 33 - 0.7 * t;
          q.focus = 3.4;
          q.blur = 0.35;
        });
        s.run(s.tween(4.2, (k) => (ninja.pos.y = 2.86 - 0.1 * k)));
        yield 0.35;
        s.run(s.after(2.6, () => s.snap("野生の忍", me)));
        yield* s.speak("y_ninja", 0.2);
        s.each.delete(keep);
        tuft.removeFromParent();
        back();
      },
    },
  },
  {
    ...me,
    size: 2,
    outer: ["deadend.turn"],
    audio: ["say_y_lone", "say_y_back", "quack1", "quack2"],
    stock: (s) => ["drake", "web"].map((n) => s.props.make(n)),
    beats: {
      // The wall is about to turn. But look who is here.
      *"deadend.turn"(s, play) {
        const bird = duck(s, 1.3),
          at = V(-0.55, 0, 7.55),
          // Out from behind them, past the lens, and home.
          path = new T.CatmullRomCurve3([at.clone(), V(-0.3, 0, 6.7), V(0.35, 0, 5.9), V(0.55, 0, 4.7), V(-0.1, 0, 3.5), V(-0.6, 0, 1.4)]),
          way = V();
        s.add(bird.root);
        let run = 0;
        const total = path.getLength(),
          walk = (dt: number) => {
            run = Math.min(total, run + 0.72 * dt);
            path.getPointAt(run / total, at);
            path.getTangentAt(run / total, way);
            bird.root.position.copy(at);
            bird.root.rotation.y = Math.atan2(way.x, way.z);
            bird.walk(0.72 * dt);
          };
        walk(0);
        const eye = V().copy(s.eye.shot.at),
          to = V().copy(s.eye.shot.to),
          home = to.clone(),
          fov = s.eye.shot.fov;
        // It has a will of its own, this camera.
        let drawn = 0;
        const back = borrow(s, (q) => {
          const goal = V().copy(at).setY(0.24).lerp(home, 1 - drawn);
          to.lerp(goal, 0.075);
          q.at.copy(eye);
          q.to.copy(to);
          q.fov = fov - 13 * drawn;
        });
        s.each.add(walk);
        s.sound.play("quack1", 0.7, at);
        yield 0.35;
        s.run(s.tween(0.8, (k) => (drawn = k)));
        yield 0.45;
        const said = s.say("y_lone"),
          own = s.gags.some((g) => g.job === "moves" && g.beats?.["deadend.turn"]);
        yield 0.9;
        // Meanwhile, going by the sound of it, something very clever.
        if (!own) s.run(play());
        yield 1.0;
        s.snap("鴨", me);
        yield Math.max(0.2, said - 1.9) + 0.35;
        s.sound.play("quack2", 0.5, at);
        yield 0.35;
        s.run(s.tween(1.1, (k) => (drawn = 1 - k)));
        yield 1.25;
        if (own) {
          back();
          yield* play();
        } else {
          yield* s.speak("y_back", 0.3);
          back();
        }
        s.each.delete(walk);
        bird.root.removeFromParent();
      },
    },
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["say_y_ducks", "say_y_safe", "quack1", "peep1", "peep2", "peep3"],
    stock: (s) => ["drake", "web", "duckling"].map((n) => s.props.make(n)),
    beats: {
      *"hall.blade"(s, play, kit) {
        blade = kit.blade;
        yield* play();
      },
      // The battle that decides everything. It can be made out, if one looks past the ducks.
      *"hall.first"(s, play): Script {
        yield* play();
        const f = new Family(s),
          from = s.eye.cuts,
          // The light has to serve somebody.
          star = { pos: f.at, shown: true } as unknown as Actor;
        let was = s.real.time;
        birds = f;
        s.each.add(() => {
          const now = s.real.time;
          // They are not in slow motion. Nobody has told them.
          f.update(Math.min(0.05, now - was), now);
          was = now;
        });
        s.subject = star;
        release = borrow(s, (q) => {
          q.at.set(f.at.x * 0.86 + 0.16, 0.27, LANE - 2.2);
          q.to.set(f.at.x, 0.32, LANE);
          q.fov = 34;
          q.focus = 2.16;
          q.blur = 0.75;
        });
        // Two of them and an ogre, about to begin. Somebody else had the same idea. Everybody hush.
        s.sound.level(0.06, 0.12);
        yield* s.pause(0.5);
        s.sound.play("quack1", 0.5, f.at);
        yield* s.pause(0.45);
        yield* s.speak("y_ducks", 0.05);
        s.sound.level(1, 0.1);
        s.run(
          (function* (): Script {
            yield () => s.eye.cuts >= from + 1;
            s.real.run(s.real.after(1.75, () => s.snap("鴨の親子", me)));
            yield () => s.eye.cuts >= from + 2 && !!blade && blade.dir.y < -0.1;
            f.alarm(s.real.time);
            s.sound.play("quack1", 0.7, f.at, { rate: 1.15 });
          })(),
        );
      },
      // The pillar can wait. So can he.
      *"hall.silence"(s, play): Script {
        const f = birds;
        if (f) {
          const { ninja, princess: hime, oni } = s.cast,
            watch = () => {
              for (const a of [ninja, hime, oni]) a.look([f.last.x, 0.3, LANE]);
            };
          s.each.add(watch);
          const late = s.real.time + 7;
          yield () => f.last.over || s.real.time > late;
          yield* s.pause(0.75);
          yield* s.speak("y_safe", 0.25);
          s.each.delete(watch);
          ninja.look([2.2, 3, 10]);
          hime.look();
          oni.look(ninja);
          release?.();
          s.subject = ninja;
          birds = undefined;
        }
        yield* play();
      },
    },
  },
];
let birds: Family | undefined, release: (() => void) | undefined;
