// Scripts are generators. Yield seconds to wait, a condition to wait for, or nothing for
// one frame. Everything runs on one clock, so slow motion and still frames stay exact.
import { ease, type Ease } from "./moves";

export type Script = Generator<number | (() => boolean) | void, void, void>;
export type Job = { g: Script; wait: number; frame: boolean; until?: () => boolean; done: boolean };

export class Clock {
  time = 0;
  dt = 0;
  private jobs: Job[] = [];

  run(g: Script): Job {
    const j: Job = { g, wait: 0, frame: false, done: false };
    this.jobs.push(j);
    this.push(j);
    return j;
  }
  stop(j?: Job) {
    if (j) j.done = true;
  }
  clear() {
    for (const j of this.jobs) j.done = true;
    this.jobs = [];
  }
  tick(dt: number) {
    this.dt = dt;
    this.time += dt;
    for (const j of [...this.jobs]) {
      if (j.done) continue;
      if (j.frame) {
        j.frame = false;
        j.wait = 0;
      } else j.wait -= dt;
      this.push(j);
    }
    this.jobs = this.jobs.filter((j) => !j.done);
  }
  /** A script broke. Unless somebody has a better idea, so does everything. */
  failed: (why: unknown, script: Script) => void = (why) => {
    throw why;
  };
  private push(j: Job) {
    for (let guard = 0; !j.done && guard < 400; guard++)
      try {
        if (j.until) {
          if (!j.until()) return;
          j.until = undefined;
          j.wait = 0;
        } else if (j.wait > 1e-9) return;
        const r = j.g.next();
        if (r.done) j.done = true;
        else if (typeof r.value === "function") j.until = r.value;
        else if (typeof r.value === "number") j.wait += r.value; // the remainder carries over
        else {
          j.frame = true;
          return;
        }
      } catch (why) {
        j.done = true;
        this.failed(why, j.g);
      }
  }
  *all(...list: Script[]): Script {
    const js = list.map((g) => this.run(g));
    yield () => js.every((j) => j.done);
  }
  *tween(seconds: number, f: (k: number) => void, e: Ease = "soft"): Script {
    let t = 0;
    f(ease[e](0));
    while (t < seconds) {
      yield;
      t += this.dt;
      f(ease[e](Math.min(1, t / seconds)));
    }
  }
  *after(seconds: number, f: () => void): Script {
    yield seconds;
    f();
  }
}
