// A drake who walks. Several of the makers have found that they need one.
import * as T from "three";
import type { Stage } from "../stage";

const { sin, cos, max, abs, PI } = Math;
/** Standing at the origin and facing z; `walk` takes him so far along on his own two feet. */
export function duck(s: Stage, size = 1) {
  const root = new T.Group(),
    body = s.props.make("drake"),
    feet = [1, -1].map((q) => {
      const f = s.props.make("web");
      f.position.set(0.045 * q, 0.075, 0);
      return f;
    });
  root.add(body, ...feet);
  root.scale.setScalar(size);
  let gone = 0;
  return {
    root,
    body,
    walk(d: number) {
      gone += d / size;
      const a = (gone * 2 * PI) / 0.21;
      body.rotation.z = 0.12 * sin(a);
      body.position.y = 0.01 * abs(sin(a));
      feet.forEach((f, i) => {
        f.rotation.x = 0.6 * sin(a + i * PI);
        f.position.y = 0.075 + 0.02 * max(0, cos(a + i * PI));
      });
    },
  };
}
