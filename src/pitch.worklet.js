// Runs on the audio thread. When the film plays faster, every sound in it does too, which would
// have everybody talk like a mouse; this brings the voices back down without slowing them.
//
// The way it does so is an old one: cut what comes in into short overlapping pieces, play each of
// them slower, and place each so that it carries on the wave of the one before.
/* global registerProcessor, sampleRate, AudioWorkletProcessor */
const HOP = Math.round(sampleRate * 0.014), // from one piece to the next
  REACH = Math.round(sampleRate * 0.0075), // how far a piece may be moved to fit
  SIZE = 1 << 15,
  MASK = SIZE - 1;

class Pitch extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "speed", defaultValue: 1, minValue: 1, maxValue: 4, automationRate: "k-rate" }];
  }
  constructor() {
    super();
    this.in = [new Float32Array(SIZE), new Float32Array(SIZE)];
    this.mono = new Float32Array(SIZE);
    this.head = 0; // samples received so far
    this.out = [new Float32Array(HOP), new Float32Array(HOP)];
    this.left = 0; // of the present hop, still to be handed over
    this.idle = true;
    this.on = 0; // where the present piece would go on, in samples received
    this.want = new Float32Array(HOP >> 2);
    this.window = Float32Array.from({ length: HOP }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / HOP));
  }
  /** One channel at a place between two samples. */
  read(b, p) {
    const i = Math.floor(p),
      f = p - i,
      a = b[(i - 1) & MASK],
      c = b[i & MASK],
      d = b[(i + 1) & MASK],
      e = b[(i + 2) & MASK];
    return c + 0.5 * f * (d - a + f * (2 * a - 5 * c + 4 * d - e + f * (3 * (c - d) + e - a)));
  }
  next(speed) {
    const step = 1 / speed,
      { mono, want, on } = this,
      n = want.length,
      // Late enough for everything the new piece may need to have arrived.
      base = this.head - 2 * HOP * step - REACH - 4;
    for (let j = 0; j < n; j++) want[j] = mono[(on + j * 4 * step) & MASK];
    let best = 0,
      most = -Infinity;
    const score = (d) => {
      let sum = 0,
        power = 1e-6;
      for (let j = 0; j < n; j++) {
        const v = mono[(base + d + j * 4 * step) & MASK];
        sum += v * want[j];
        power += v * v;
      }
      sum /= Math.sqrt(power);
      if (sum > most) [most, best] = [sum, d];
    };
    for (let d = -REACH; d <= REACH; d += 6) score(d);
    const near = best;
    for (let d = near - 5; d <= near + 5; d++) if (d !== near) score(d);
    const from = base + best;
    for (let c = 0; c < 2; c++) {
      const b = this.in[c],
        o = this.out[c];
      for (let i = 0; i < HOP; i++) {
        const w = this.window[i];
        o[i] = this.read(b, on + i * step) * (1 - w) + this.read(b, from + i * step) * w;
      }
    }
    this.on = from + HOP * step;
    this.left = HOP;
  }
  process([input], [output], { speed }) {
    if (speed[0] === 1) {
      this.idle = true;
      return true;
    }
    if (this.idle) {
      // Nothing of what was heard the last time.
      for (const b of [...this.in, ...this.out, this.mono]) b.fill(0);
      this.on = this.head;
      this.idle = false;
    }
    const size = output[0].length,
      l = input[0],
      r = input[1] ?? l;
    for (let i = 0; i < size; i++) {
      const k = this.head++ & MASK,
        a = l ? l[i] : 0,
        b = r ? r[i] : 0;
      this.in[0][k] = a;
      this.in[1][k] = b;
      this.mono[k] = a + b;
      if (!this.left) this.next(speed[0]);
      const j = HOP - this.left--;
      output[0][i] = this.out[0][j];
      if (output[1]) output[1][i] = this.out[1][j];
    }
    return true;
  }
}
registerProcessor("pitch", Pitch);
