// The opening: a castle under an enormous moon, and one small figure in a hurry.
import { follow, move } from "../camera";
import type { Script } from "../clock";
import { clip, poses } from "../moves";
import type { Stage } from "../stage";
import { rise, shut, V } from "./kit";
import { roof as place } from "./places";

const TOP = 0.115; // the crown of the ridge

export function* roof(s: Stage): Script {
  const ninja = s.cast.ninja;
  yield* s.enter(place);
  s.hud.film(true);
  s.wind.set(-2.2, 0.3, -1.2);
  s.sound.bed("night", 0.55);
  s.sound.cue("prologue", { now: true });
  ninja.put([1.9, 3.4, -4.2], 0);
  s.subject = ninja;
  s.eye.cut(move([[2.7, 1.3, -4.4], [-4.4, 9.4, 20], 46], [[1.45, 0.72, -1.7], [-1.7, 2.65, 9], 44], 4.4));
  yield* rise(s, 1.5);
  yield 2.0;

  // Someone lands on the ridge without waking a tile. Almost.
  ninja.shown = true;
  ninja.p.snap();
  s.sound.play("whoosh", 0.45, ninja.pos);
  yield* ninja.leap([0, TOP, 2.5], 0.5, 0.62, clip([[0, "leap"], [0.3, "tuck", "in"], [0.62, "fall", "out"]]));
  ninja.play("land", 0.03);
  s.sound.play("tile", 0.5, ninja.pos, { rate: 1.1 });
  s.eye.kick(0.32);
  s.fx.dust(ninja.pos, 8, { spread: 1, alpha: 0.24 });
  const slip = s.props.make("tile");
  s.add(slip);
  s.run(
    s.tween(1.5, (k) => {
      slip.position.set(0.3 + 3.2 * k * k, -0.16 - 2.0 * k * k, 2.7 + 0.3 * k);
      slip.rotation.set(0.1, 1.57 + k * 5, -0.58);
    }, "line"),
  );
  yield 0.55;
  s.sound.play("clap", 0.6);
  s.hud.title("忍、参る。", "からくり屋敷　姫救出の巻");
  ninja.play({ ...poses.ready, y: -0.09, bend: 0.2 }, 0.3);
  ninja.turn(-0.12, 4);
  yield 2.6;
  yield* s.beat("roof.title");

  // His face, with the moon on it.
  s.eye.cut(move([[-0.62, 1.3, 4.25], [0.02, 1.3, 2.5], 27], [[-0.5, 1.27, 4.0], [0.02, 1.31, 2.5], 26], 3.4, { blur: 0.3 }));
  ninja.play({ ...poses.stand, lo: 0.36, ro: 0.36, bend: 0.05 }, 0.2);
  ninja.turn(-0.22, 8);
  ninja.look([-0.7, 1.5, 9]);
  ninja.feel("calm");
  yield 0.5;
  s.say("vow", ninja);
  yield 1.35;
  ninja.feel("keen", 9);
  yield 1.5;
  yield* s.linger();
  ninja.turn(0, 14);
  ninja.look();
  ninja.play("crouch", 0.09);
  yield 0.28;

  // Hand the player the reins.
  s.hud.film(false);
  s.hud.place(0, "大屋根");
  s.hud.goal("姫の囚われた座敷牢へ急げ");
  s.eye.cut(follow(ninja, { back: 3.0, up: 1.18, side: 0.42, look: 1.02, ahead: 3.2, fov: 54, yaw: 0, lag: 10 }));
  s.sound.play("silk", 0.6, ninja.pos);
  s.sound.play("tile", 0.45, ninja.pos, { rate: 1.25 });
  ninja.start([[0, TOP, 12], [0, TOP, 27.6]], { gait: "dash", speed: 5.4, acc: 16, stop: false });
  s.fx.dust(ninja.pos, 6, { spread: 0.8, dir: V(0, 0.2, -1.4) });
  yield* s.beat("roof.dash");
  yield () => ninja.pos.z > 11.2;
  s.sound.play("tile", 0.4, ninja.pos, { rate: 1.32 });
  // Head on: cloth streaming, tiles flying past.
  s.lens.rush = 0.16;
  s.eye.cut((q, t) => {
    q.at.set(0.95 - 0.35 * t, 0.52 + TOP, ninja.pos.z + 2.7 - 0.25 * t);
    q.to.set(0.02, 0.86 + TOP, ninja.pos.z);
    q.fov = 46;
    q.roll = -0.05;
  });
  yield () => ninja.pos.z > 19.2;
  s.lens.rush = 0;
  s.eye.cut(follow(ninja, { back: 2.7, up: 0.95, side: -0.5, look: 1.06, ahead: 3.4, fov: 56, yaw: 0, lag: 12 }));
  yield () => ninja.pos.z > 23.4;
  s.hud.ask("跳", "月へ跳ぶ", 0.72);
  yield () => ninja.pos.z > 27.3;
  s.hud.press();

  // Up off the golden fish, and out.
  s.sound.play("tile", 0.6, ninja.pos, { rate: 1.4 });
  yield* ninja.leap([0, 1.36, 29.35], 0.25, 0.26, clip([[0, "leap"], [0.26, "tuck"]]));
  s.sound.play("gust", 0.7);
  s.eye.kick(0.3);
  s.hud.film(true);
  // Across the face of the moon.
  const m = V(-0.27, 0.3, 0.92).normalize(),
    r = V().crossVectors(V(0, 1, 0), m).normalize();
  const eye = V(2, 2.6, 36),
    c = eye.clone().addScaledVector(m, 9.2);
  s.place = { ...place, fill: 0.12, lift: 0.015 };
  s.eye.cut((q, t) => {
    q.at.copy(eye);
    q.to.copy(c).addScaledVector(r, 0.25 - 0.22 * t);
    q.fov = 29 - 0.7 * t;
  });
  s.wind.copy(r).multiplyScalar(5);
  ninja.put(c.clone().addScaledVector(r, -3.5).add(V(0, -1.9, 0)), Math.atan2(r.x, r.z));
  ninja.play(clip([[0, "leap"], [0.34, "tuck"], [0.78, { ...poses.leap, spin: Math.PI * 2 }, "line"], [1.3, { ...poses.leap, spin: Math.PI * 2, pitch: 0.42, lo: 0.7, lu: 0.1, lf: -0.7 }]]), 0.02);
  s.sound.play("drum", 0.7);
  s.run(ninja.leap(c.clone().addScaledVector(r, 3.6).add(V(0, -2.1, 0)), 1.75, 1.3));
  yield 0.52;
  const slow = s.slow(0.16, 2);
  yield* s.beat("roof.moon", () => s.pause(1.25));
  slow.until = 0;
  yield 0.42;
  yield* shut(s);
  s.place = place;
}
