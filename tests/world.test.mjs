import test from "node:test";
import assert from "node:assert/strict";
import { World, premiere } from "../src/early/world.ts";
function run(rules = {}, change = () => {}) {
  const w = new World(rules),
    trail = [];
  let ticks = 0;
  for (; ticks < 60 * 100 && !w.result; ticks++) {
    change(w);
    w.tick(1 / 60);
    trail.push(...w.events.splice(0));
  }
  assert(w.result);
  return { w, trail, ticks };
}
test("scout withdraws alone, regroup before crossing, escort waits until brake", () => {
  const { w, trail } = run({}, (q) => {
    if (q.mode === "scout" || q.mode === "retreat")
      assert(Math.abs(q.lady.x) < 0.4);
    if (!q.stopped) assert(q.lady.d < 25.5);
    if (q.hero.d > 33) assert.equal(q.door, 1);
  });
  assert.equal(w.result, "escape");
  for (const e of [
    "inspect",
    "retreat",
    "unlock",
    "hide",
    "dash",
    "brake",
    "call",
  ])
    assert(trail.includes(e));
  assert(!trail.includes("alarm"));
  assert(!w.lady.hurt && !w.hero.hurt);
});
test("observed obstruction changes shortest path and can deny escape", () => {
  const direct = run({ gateOpen: true }),
    west = run({ spikes: false }),
    sealed = run({ secret: false });
  assert(!direct.w.visited.has("west") && !direct.w.visited.has("east"));
  assert.equal(direct.w.result, "escape");
  assert(west.w.visited.has("store") && !west.w.visited.has("east"));
  assert.equal(west.w.result, "escape");
  assert.equal(sealed.w.result, "blocked");
});
test("escort speed and guard change the safe window", () => {
  assert.notEqual(run({ escortSpeed: 1.8 }).ticks, run().ticks);
  assert.equal(run({ guardSpeed: 4 }).w.result, "blocked");
  const seen = run({}, (q) => {
    if (q.mode === "cross" && q.lady.d > 16.7) {
      q.guard.x = 0.04;
      q.guard.d = q.lady.d;
    }
  });
  assert.equal(seen.w.result, "caught");
  assert(seen.w.lady.hurt);
});
test("hazards are live even outside a successful playthrough", () => {
  assert.equal(run({ bladeRate: 0 }).w.result, "blocked");
  assert.equal(run({ bladeRate: 3 }).w.result, "escape");
  assert.equal(run({ reach: 4 }).w.result, "injured");
  const hit = run({}, (q) => {
    if (q.spikes > 0.6) {
      q.hero.x = -6;
      q.hero.d = 9;
    }
  });
  assert.equal(hit.w.result, "injured");
});
test("escort clears the brake pedestal and both pass inside the exit posts", () => {
  for (const rules of [
    {},
    { gateOpen: true },
    { spikes: false },
    { escortSpeed: 1.8 },
  ]) {
    let crossings = 0;
    const { w } = run(rules, (q) => {
      for (const a of [q.hero, q.lady]) {
        if (Math.abs(a.d - 33) < 0.39) {
          assert(Math.abs(a.x) < 0.82);
          crossings++;
        }
        if (Math.abs(a.d - 30.77) < 0.55) assert(Math.abs(a.x - 1.57) > 0.7);
      }
    });
    assert(crossings > 0);
    assert.equal(w.result, "escape");
  }
});

test("a sentry reaching the shinobi first is repelled, not a capture", () => {
  let ambush = true;
  const { w, trail } = run({}, (q) => {
    if (ambush && q.mode === "cross" && q.hero.d > 17.2) {
      ambush = false;
      q.guard.x = q.hero.x;
      q.guard.d = q.hero.d;
    }
  });
  assert(trail.includes("alarm") && trail.includes("fight"));
  assert.equal(w.result, "escape");
});

test("the screening sentry hears the gravel, is outfought, and both still escape", () => {
  const { w, trail, ticks } = run(premiere, (q) => {
    if (q.duel >= 0) {
      const gap = (a, b) => Math.hypot(a.x - b.x, a.d - b.d);
      assert(gap(q.guard, q.hero) < gap(q.guard, q.lady));
    }
  });
  const order = ["cross", "noise", "alarm", "duel", "parry", "dodge", "fight"];
  const seen = order.map((e) => trail.indexOf(e));
  assert(seen.every((at, i) => at >= 0 && (i === 0 || at > seen[i - 1])));
  assert.equal(trail.filter((e) => e === "fight").length, 1);
  assert.equal(w.result, "escape");
  assert(!w.lady.hurt && !w.hero.hurt);
  assert(ticks < 60 * 62);
});
test("a listening sentry can still reach the princess first", () => {
  const { w } = run(premiere, (q) => {
    if (q.alerted && q.duel < 0) q.hero.x = -4;
  });
  assert.equal(w.result, "caught");
});
