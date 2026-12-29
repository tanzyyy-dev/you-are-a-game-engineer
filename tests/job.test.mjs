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
import { session } from "../src/work.ts";
test("handoff follows the actual assignee and each diagnosis precedes repair", () => {
  for (let j = 0; j < jobs.length; j++) {
    const orders = new Set();
    for (const m of models.keys())
      for (const e of efforts.keys()) {
        const last = j ? assign(0, (m + 1) % 4, e, j - 1) : undefined;
        const r = assign(last?.used ?? 0, m, e, j);
        const rows = session(j, r, last);
        if (last) assert(rows[0].text.includes(models[last.m][1]));
        const tags = rows.map((x) => x.tag);
        assert(
          tags.indexOf("検出") < tags.indexOf("修正") &&
            tags.indexOf("修正") < tags.indexOf("PASS"),
        );
        assert.equal(tags.includes("再検"), e === 2);
        assert.equal(tags.includes("確認"), e > 0);
        assert.equal(tags.at(-1), "精算");
        if (e === 1) orders.add(tags.join());
      }
    assert.equal(orders.size, 4);
  }
});

test("camera direction survives the handoff without affecting quota", () => {
  const prev = assign(75, 0, 2, 2);
  const free = assign(prev.used, 0, 2, 3);
  assert.equal(free.m, 3);
  const close = session(3, free, prev, true);
  const wide = session(3, free, prev, false);
  assert.match(close[1].text, /顔に寄る/);
  assert.match(wide[1].text, /切っ先/);
  assert.deepEqual(close.at(-1), wide.at(-1));
});

import { delivery } from "../src/job.ts";
test("only a team that is hurried nearly throughout hands in the first draft", () => {
  const team = (...e) => delivery(e.map((e) => ({ e })));
  assert.equal(team(1, 1, 1, 1), "finished");
  assert.equal(team(2, 2, 2, 2), "finished");
  assert.equal(team(0, 0, 1, 1), "finished");
  assert.equal(team(0, 0, 2, 0), "hurried");
  assert.equal(team(0, 0, 0, 0), "hurried");
});
