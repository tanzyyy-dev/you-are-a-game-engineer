import test from "node:test";
import assert from "node:assert/strict";
import { assign, efforts, jobs, models, estimate } from "../src/job.ts";
test("every sequence completes with capped usage and forced free fallback", () => {
  let count = 0;
  function visit(used, j) {
    if (j === jobs.length) {
      count++;
      return;
    }
    for (const m of models.keys())
      for (const e of efforts.keys()) {
        const r = assign(used, m, e, j);
        assert.ok(r.used >= used && r.used <= 100);
        assert.equal(r.used, used + r.cost);
        assert.equal(r.m, used === 100 ? 3 : m);
        assert.equal(r.predicted, estimate(r.m, e, j));
        if (r.m === 3) assert.equal(r.cost, 0);
        assert.ok(r.artifact);
        visit(r.used, j + 1);
      }
  }
  visit(0, 0);
  assert.equal(count, 20736);
});
test("high effort path exhausts quota before integration", () => {
  let used = 0;
  for (let j = 0; j < 3; j++) used = assign(used, 0, 2, j).used;
  assert.equal(used, 100);
  assert.equal(assign(used, 0, 2, 3).m, 3);
  assert.ok(assign(0, 0, 2, 0).cost > estimate(0, 2, 0));
  assert.ok(assign(0, 1, 1, 0).cost < estimate(1, 1, 0));
});
