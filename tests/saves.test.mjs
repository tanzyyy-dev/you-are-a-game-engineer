// What the browser remembers between two visits, and what it refuses to believe.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { assign, crew, delivery, jobs } from "../src/job.ts";
import { KEY, films, forget, keep, opened, redo, remember } from "../src/saves.ts";

const store = new Map();
let room = Infinity;
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (k) => store.get(k) ?? null,
    removeItem: (k) => store.delete(k),
    setItem: (k, v) => {
      if (v.length > room) throw new Error("QuotaExceededError");
      store.set(k, v);
    },
  },
});
beforeEach(() => {
  room = Infinity;
  remember(); // whatever could not be kept before can be now
  store.clear();
});
const team = (...who) => who.reduce((all, w, i) => [...all, assign(all, jobs[i].id, w.slice(0, -1), +w.at(-1))], []);
const best = team("GOMA0", "NONO0", "RUSH2", "NONO0", "PRIMA1", "ZEN0"),
  hurried = team("GOMA0", "NONO0", "RUSH0", "NONO0", "PRIMA0", "ZEN0"),
  picture = "data:image/jpeg;base64,/9j/4AAQ";

test("the opening is new once", () => {
  assert.equal(opened(), false);
  remember();
  assert.equal(opened(), true);
  assert.deepEqual(films(), {});
});
test("a film is unlocked once, by whoever was the first to deliver it", () => {
  assert.equal(keep(best, true, 4, picture), true);
  assert.equal(keep(hurried, false), true);
  assert.deepEqual(Object.keys(films()).sort(), ["best", "draft"]);
  assert.deepEqual(films().best, { team: best.map((r) => [r.job, r.maker, r.effort]), closeup: true, shots: 4, still: picture });
  // Another team, the same ending: the first stays.
  const other = team("GOMA0", "NONO0", "WILD2", "NONO0", "PRIMA1", "ZEN0");
  assert.equal(delivery(other).ending, "best");
  assert.equal(keep(other, false, 2, picture + "AA"), false);
  assert.equal(films().best.still, picture);
  // Seen for longer than the first time: a better picture of the same thing.
  assert.equal(keep(other, false, 5, picture + "BB"), false);
  assert.deepEqual([films().best.still, films().best.closeup, films().best.team[2][1]], [picture + "BB", true, "RUSH"]);
  assert.equal(opened(), false);
});
test("the work can be done again exactly as it was, quota and all", () => {
  let seed = 11;
  const dice = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let k = 0; k < 3000; k++) {
    const order = [...jobs.slice(0, 5)].sort(() => dice(3) - 1).concat(jobs[5]),
      records = order.reduce((all, j) => [...all, assign(all, j.id, crew(j.id)[dice(4)], dice(3))], []);
    assert.deepEqual(redo(records.map((r) => [r.job, r.maker, r.effort])), records);
  }
});
test("what cannot have come about is not on the shelf, and does not take the rest along", () => {
  keep(best, true, 1, picture);
  const m = JSON.parse(store.get(KEY));
  m.films.POO = m.films.best; // a film this team never made
  m.films.draft = { team: [["script", "NOBODY", 0]] };
  m.films.halt = null;
  m.films.best.still = '" onerror="alert(1)';
  store.set(KEY, JSON.stringify(m));
  assert.deepEqual(Object.keys(films()), ["best"]);
  assert.equal(films().best.still, undefined);
  for (const junk of ["", "{", "null", "[]", '{"v":2,"opened":true}', '{"v":1}']) {
    store.set(KEY, junk);
    assert.equal(opened(), false, junk);
    assert.deepEqual(films(), {}, junk);
  }
});
test("everything can be forgotten, and nobody else's things go with it", () => {
  store.set("another-game", "1");
  remember();
  keep(best, true, 1, picture);
  forget();
  assert.deepEqual([opened(), films(), [...store.keys()]], [false, {}, ["another-game"]]);
  // Also where it was only ever kept in mind.
  room = 0;
  remember();
  assert.equal(opened(), true);
  forget();
  assert.equal(opened(), false);
});
test("where nothing can be stored, it lasts until the page is closed", () => {
  room = 0;
  remember();
  keep(best, true, 1, picture);
  assert.equal(store.size, 0);
  assert.equal(opened(), true);
  assert.deepEqual(Object.keys(films()), ["best"]);
});
