// Playing a film faster must not have everybody talk like a mouse.
import test from "node:test";
import assert from "node:assert/strict";

const RATE = 48000;
let Pitch;
Object.assign(globalThis, { sampleRate: RATE, AudioWorkletProcessor: class {}, registerProcessor: (_, c) => (Pitch = c) });
await import("../src/pitch.worklet.js");

/** What comes out when `heard(i)` goes in, block by block. */
function through(heard, speed, seconds = 1) {
  const p = new Pitch(),
    all = [];
  for (let i = 0; i < seconds * RATE; i += 128) {
    const block = Float32Array.from({ length: 128 }, (_, j) => heard(i + j)),
      out = [new Float32Array(128), new Float32Array(128)];
    assert(p.process([[block, block]], [out], { speed: [typeof speed === "number" ? speed : speed(i / RATE)] }));
    assert.deepEqual(out[0], out[1]);
    all.push(...out[0]);
  }
  return all;
}
/** How strongly one frequency is in it, as the height of its wave. */
function height(x, hz) {
  let a = 0,
    b = 0;
  x.forEach((v, i) => {
    const w = (2 * Math.PI * hz * i) / RATE;
    a += v * Math.cos(w);
    b += v * Math.sin(w);
  });
  return (2 * Math.hypot(a, b)) / x.length;
}
const tone = (hz) => (i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / RATE);

for (const speed of [1.5, 2])
  for (const hz of [110, 440, 1300])
    test(`${hz} Hz played ${speed} times as fast comes back as ${hz} Hz`, () => {
      const x = through(tone(hz * speed), speed).slice(RATE / 4, RATE / 4 + RATE / 2);
      assert(height(x, hz) > 0.45, `only ${height(x, hz).toFixed(3)} of 0.5 left`);
      assert(height(x, hz * speed) < 0.01, "the high one is still there");
      assert(Math.max(...x.map(Math.abs)) < 0.55, "louder than it was");
    });
test("changing the speed in the middle does not crack", () => {
  const x = through(tone(220), (t) => (t < 0.5 ? 1.5 : 2)).slice(RATE / 4);
  let most = 0;
  for (let i = 1; i < x.length; i++) most = Math.max(most, Math.abs(x[i] - x[i - 1]));
  assert(most < 0.5 * ((2 * Math.PI * 220) / RATE) * 1.6, "a step of " + most.toFixed(3));
});
test("silence stays silent, also when nothing is connected", () => {
  assert(through(() => 0, 2, 0.2).every((v) => v === 0));
  const p = new Pitch(),
    out = [new Float32Array(128), new Float32Array(128)];
  assert(p.process([[]], [out], { speed: [2] }));
});
