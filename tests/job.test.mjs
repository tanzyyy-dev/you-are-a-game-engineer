import test from "node:test";
import assert from "node:assert/strict";
import { assign, crew, delivery, efforts, jobs, makers, open } from "../src/job.ts";
import { session } from "../src/work.ts";

/** Give the jobs out as listed: [job, maker, effort]… */
const team = (...picks) => picks.reduce((all, p) => [...all, assign(all, ...p)], []);
const usual = (...picks) => team(...jobs.map((j, i) => [j.id, ...picks[i]]));
const choices = jobs.map((j) => crew(j.id).flatMap((m) => [0, 1, 2].map((e) => [m, e])));
/** The same teams every time, but plenty of them, and with the jobs in any order the game allows. */
function* teams(n) {
  let seed = 7;
  const dice = (k) => (seed = (seed * 48271) % 2147483647) % k;
  while (n--) {
    const records = [];
    while (records.length < jobs.length) {
      const left = open(records),
        j = left[dice(left.length)],
        c = choices[jobs.indexOf(j)];
      records.push(assign(records, j.id, ...c[dice(c.length)]));
    }
    yield records;
  }
}

test("ten makers share six jobs, four to a job, and each paying one appears twice", () => {
  const seen = {};
  for (const j of jobs) {
    assert.equal(crew(j.id).length, 4);
    assert.equal(crew(j.id).at(-1), "WILD");
    assert.deepEqual(crew(j.id, true), ["WILD"]);
    for (const m of crew(j.id)) seen[m] = (seen[m] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(seen).sort(), Object.keys(makers).sort());
  for (const [m, n] of Object.entries(seen)) assert.equal(n, m === "WILD" ? 6 : 2, m);
});

test("any choice in any order completes within the quota, and only the free one works on when it is gone", () => {
  let ran = 0;
  for (const records of teams(60000)) {
    let used = 0;
    assert.equal(records.at(-1).job, "finish");
    assert.equal(new Set(records.map((r) => r.job)).size, 6);
    for (const r of records) {
      assert(r.used === used + r.cost && r.used <= 100);
      if (used === 100) assert.deepEqual([r.maker, r.effort, r.cost, r.dry], ["WILD", 1, 0, false]);
      if (r.maker === "WILD") assert.equal(r.cost, 0);
      if (r.dry) assert(r.used === 100 && r.weight <= 2 && r.maker !== "WILD");
      assert(r.weight >= 0 && r.weight <= 3);
      used = r.used;
    }
    assert(records.filter((r) => r.dry).length <= 1);
    ran += records.some((r) => r.dry);
    const { ending, parts, blame } = delivery(records),
      last = records.at(-1);
    assert(["best", "draft", "halt", "curtain"].includes(ending) || ending in makers, ending);
    // Nothing breaks off unless the last job was hurried, and then somebody's name is on it.
    if (ending === "halt" || ending === "curtain") assert(last.effort === 0 && !last.dry && records.some((r) => r.maker === blame && r.weight));
    else assert.equal(blame, undefined);
    assert.equal(ending === "best", records.every((r) => !r.weight && !r.dry) && ending !== "draft");
    assert.equal(Object.keys(parts).length, 6);
  }
  assert(ran > 5000);
});

test("the film as it was meant to be can be had in thirty-two ways, all of them affordable", () => {
  const plain = jobs.map((j, i) => choices[i].filter(([m, e]) => j.crew[m][e] === 0));
  let ways = [[]];
  for (const c of plain) ways = ways.flatMap((w) => c.map((x) => [...w, x]));
  assert.equal(ways.length, 32);
  const used = ways.map((w) => {
    const records = usual(...w);
    assert.equal(delivery(records).ending, "best");
    return records.at(-1).used;
  });
  assert.equal(Math.min(...used), 50);
  assert.equal(Math.max(...used), 98);
  // Neither the dearest nor the hardest thinking gets there.
  assert.notEqual(delivery(usual(["MIX", 2], ["VIVID", 2], ["VIVID", 2], ["ZEN", 2], ["PRIMA", 2], ["ZEN", 2])).ending, "best");
});

test("the forecast is honest except where somebody's habit gets in the way", () => {
  const cost = (...p) => assign([], ...p).cost;
  for (const j of jobs)
    for (const m of crew(j.id))
      for (const e of [0, 1, 2]) {
        const r = assign([], j.id, m, e);
        assert.equal(r.predicted, makers[m].forecast[e]);
        if (!["ZEN", "MORE", "NONO"].includes(m)) assert.equal(r.cost, r.predicted, m);
      }
  assert.equal(cost("minds", "ZEN", 2), 42);
  assert.equal(cost("minds", "ZEN", 1), 22);
  assert.equal(cost("house", "NONO", 2), 4);
  assert.deepEqual([0, 1, 2].map((e) => cost("finish", "MORE", e)), [8, 16, 26]);
  // One of them reads whatever everybody else has left behind.
  const late = team(["script", "GOMA", 0], ["house", "NONO", 0], ["sound", "WILD", 0], ["minds", "GOMA", 0], ["moves", "RUSH", 0], ["finish", "MIX", 1]);
  assert.equal(late.at(-1).cost, makers.MIX.forecast[1] + 4);
});

test("whoever left the deepest mark takes the last bow, and the later job breaks a tie", () => {
  const end = (...p) => delivery(usual(...p)).ending;
  // The examples in PHASE6.md.
  assert.equal(end(["MIX", 2], ["VIVID", 2], ["VIVID", 2], ["ZEN", 2], ["RUSH", 0], ["ZEN", 0]), "VIVID");
  assert.equal(end(["MIX", 2], ["POO", 2], ["RUSH", 0], ["GOMA", 1], ["POO", 2], ["MORE", 1]), "POO");
  assert.equal(end(["GOMA", 1], ["VIVID", 2], ["RUSH", 1], ["ZEN", 1], ["PRIMA", 2], ["MORE", 1]), "PRIMA");
  assert.equal(end(["GOMA", 0], ["NONO", 0], ["WILD", 2], ["NONO", 0], ["PRIMA", 1], ["ZEN", 0]), "best");
  // Hurry five of the six and the first draft goes out instead.
  assert.equal(end(["GOMA", 0], ["POO", 0], ["RUSH", 0], ["ZEN", 0], ["PRIMA", 0], ["ZEN", 0]), "draft");
  assert.equal(end(["GOMA", 0], ["POO", 0], ["RUSH", 0], ["ZEN", 0], ["PRIMA", 0], ["ZEN", 1]), "draft");
  assert.notEqual(end(["GOMA", 0], ["POO", 0], ["RUSH", 0], ["ZEN", 0], ["PRIMA", 1], ["ZEN", 1]), "draft");
});

test("crammed full and handed in unseen, it stops half-way or never opens", () => {
  const end = (...p) => delivery(usual(...p)),
    full = [["MIX", 2], ["POO", 2], ["RUSH", 0], ["GOMA", 1], ["POO", 2]];
  // Example C in PHASE6.md: the same film as B, with the last job hurried.
  assert.deepEqual([end(...full, ["MORE", 1]).ending, end(...full, ["MORE", 0]).ending], ["POO", "curtain"]);
  assert.equal(end(...full, ["MORE", 0]).blame, "POO");
  const less = [["MIX", 2], ["POO", 1], ["RUSH", 0], ["GOMA", 0], ["POO", 1]];
  assert.equal(less.reduce((n, [m, e], i) => n + jobs[i].crew[m][e], 0), 11);
  assert.equal(end(...less, ["ZEN", 0]).ending, "halt");
  assert.equal(end(...less, ["ZEN", 1]).ending, "POO");
  assert.equal(end(["MIX", 1], ...less.slice(1), ["ZEN", 0]).ending, "POO");
});

test("a job that runs dry keeps what was done, and the free one finishes it", () => {
  const records = usual(["MIX", 2], ["VIVID", 2], ["VIVID", 2], ["ZEN", 2], ["PRIMA", 2], ["ZEN", 2]);
  assert.deepEqual(records.map((r) => r.maker), ["MIX", "VIVID", "VIVID", "ZEN", "WILD", "WILD"]);
  assert.deepEqual(records.map((r) => r.dry), [false, false, false, true, false, false]);
  assert.equal(records[3].weight, 2);
  assert.equal(records[3].cost, 100 - records[2].used);
});

test("the log names who came before, finds the fault before the cure, and ends with the bill", () => {
  const spoken = new Set();
  for (const [i, j] of jobs.entries())
    for (const m of crew(j.id))
      for (const e of [0, 1, 2]) {
        const before = i ? [assign([], jobs[i - 1].id, crew(jobs[i - 1].id)[0], 0)] : [],
          r = assign(before, j.id, m, e),
          rows = session(r, before[0]),
          tags = rows.map((x) => x.tag);
        if (before[0]) assert(rows[0].text.includes(makers[before[0].maker].name));
        assert(tags.indexOf("検出") < tags.indexOf("修正") && tags.indexOf("修正") < tags.indexOf("PASS") && tags.indexOf("PASS") < tags.indexOf("報告"));
        assert.equal(tags.includes("確認"), e > 0);
        assert.equal(tags.includes("再検"), e === 2);
        assert.equal(tags.at(-1), "精算");
        assert(rows.at(-1).text.includes(efforts[e]) && rows.at(-1).text.includes(r.cost + "%"));
        for (const x of rows) assert(x.text && !x.text.includes("undefined"), j.id + m + e + x.tag);
        // Every habit announces itself in words of its own; without it, the report says something else.
        spoken.add(j.id + rows.find((x) => x.tag === "報告").text);
      }
  const plain = jobs.flatMap((j) => crew(j.id).filter((m) => j.crew[m].includes(0))).length;
  assert.equal(spoken.size, 24 + plain);
});

test("running dry shows in the log, and so does what the client asked of the camera", () => {
  const dry = usual(["MIX", 2], ["VIVID", 2], ["VIVID", 2], ["ZEN", 2], ["PRIMA", 2], ["ZEN", 2]);
  const tags = session(dry[3], dry[2]).map((x) => x.tag);
  assert(tags.indexOf("上限") < tags.indexOf("交代") && tags.indexOf("交代") < tags.indexOf("PASS") && tags.includes("引継"));
  const close = session(dry[5], dry[4], true),
    wide = session(dry[5], dry[4], false);
  assert.match(close[1].text, /顔に寄る/);
  assert.match(wide[1].text, /切っ先/);
  assert.deepEqual(close.slice(2), wide.slice(2));
});
