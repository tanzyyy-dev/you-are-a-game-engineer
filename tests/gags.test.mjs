// What the ten of them do to the film, as far as that can be checked without watching it.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";
import { files } from "../src/audio.ts";
import { assign, crew, delivery, jobs, makers } from "../src/job.ts";
import { book, sounds, spare } from "../src/stage/needs.ts";

// The gags bring styles and three.js along, so they are loaded the way the game loads them.
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: "custom", logLevel: "error" });
after(() => vite.close());
const { gags, crewed, heard } = await vite.ssrLoadModule("/src/stage/gags/index.ts");
const { finales } = await vite.ssrLoadModule("/src/stage/gags/finale.ts");
const { stopped } = await vite.ssrLoadModule("/src/stage/gags/sorry.ts");
const { hasty } = await vite.ssrLoadModule("/src/stage/gags/hasty.ts");
const { order, programme } = await vite.ssrLoadModule("/src/stage/acts/index.ts");
const { conditions, verdict } = await vite.ssrLoadModule("/src/verdict.ts");
const { audible } = await vite.ssrLoadModule("/src/stage/gag.ts");
const failures = Object.keys(makers).flatMap((blame) => ["halt", "curtain"].flatMap((ending) => stopped({ ending, blame })));
const best = ["GOMA0", "NONO0", "RUSH2", "NONO0", "PRIMA1", "ZEN0"];
const deliver = (who) => delivery(who.reduce((all, w, i) => [...all, assign(all, jobs[i].id, w.slice(0, -1), +w.at(-1))], []));
/** Handed in the moment it runs. */
const rushed = hasty(deliver(["GOMA0", "NONO0", "RUSH0", "NONO0", "PRIMA0", "ZEN0"]));
/** The gags, whatever comes out of the water at the end, what is said when nothing does, and the film without a floor. */
const all = [...gags, ...Object.values(finales).flat(), ...failures, ...rushed];
/** Everyone as the client would have wished, except for one. */
const but = (job, who) => deliver(best.map((b, i) => (jobs[i].id === job ? who : b)));
const code = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(dir + "/" + f, "utf8")).join("\n");
const shipped = new Set(readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)));

/** Recorded for the gags of PHASE6.md that are still to come. A name leaves this list when its gag arrives. */
const waiting = [];

test("the film the client had in mind has nobody's gags in it", () => {
  const d = deliver(best);
  assert.equal(d.ending, "best");
  assert.deepEqual(crewed(d), []);
  assert.deepEqual(heard(), sounds);
});
test("wherever a habit shows at all, its best gag is on board; where it does not, none is", () => {
  for (const g of gags.filter((x) => x.lead))
    for (const e of [0, 1, 2]) {
      // One more job at Low than the others already are makes it a hurried film. Not here.
      const was = but(g.job, g.maker + e),
        d = was.ending === "draft" ? { ...was, ending: g.maker } : was,
        { weight } = d.parts[g.job],
        on = crewed(d);
      assert.equal(on.includes(g), weight > 0, `${g.job} ${g.maker}${e}`);
      assert.deepEqual(on.filter((x) => x.size > weight && x !== g && !x.finale), [], `${g.job} ${g.maker}${e}`);
    }
});
test("every pairing of job and maker has one gag that must turn up", () => {
  const pairs = jobs.flatMap((j) => crew(j.id).map((m) => `${j.id} ${m}`));
  assert.equal(pairs.length, 24);
  assert.deepEqual(gags.filter((g) => g.lead).map((g) => `${g.job} ${g.maker}`).sort(), pairs.sort());
});
test("the film does not depend on the order in which the work was handed out", () => {
  const team = { script: "MIX", house: "VIVID", moves: "RUSH", minds: "ZEN", sound: "POO", finish: "WILD" },
    hand = (order) => delivery(order.reduce((sofar, id) => [...sofar, assign(sofar, id, team[id], 1)], [])),
    usual = jobs.map((j) => j.id);
  assert.deepEqual(crewed(hand([...usual.slice(0, -1).reverse(), "finish"])), crewed(hand(usual)));
});
test("what comes out of the water is a matter of who left the deepest mark", () => {
  for (const [who, list] of Object.entries(finales)) {
    const d = { ...deliver(best), ending: who };
    assert.deepEqual(crewed(d), list, who);
    assert(list.every((g) => g.finale && g.maker === who), who);
  }
  assert.deepEqual(Object.keys(finales).sort(), Object.keys(makers).sort());
  // Three of their jobs at full Effort, and nobody else out of line.
  const d = deliver(["GOMA0", "POO2", "RUSH2", "NONO0", "POO2", "ZEN0"]);
  assert.equal(d.ending, "POO");
  assert(crewed(d).includes(finales.POO[0]));
});
test("a film that fails is a shorter one, with somebody to answer for it, and the client has something to say to every ending", () => {
  const d = (ending, blame) => ({ ...deliver(best), ending, blame });
  assert.deepEqual(programme("best"), order);
  assert.deepEqual(programme("curtain"), ["curtain"]);
  assert.deepEqual(programme("halt"), ["roof", "cell", "corridor", "hide", "deadend", "shaft", "sorry"]);
  assert.equal(failures.length, 20);
  const seen = new Set();
  for (const who of Object.keys(makers)) {
    for (const ending of ["halt", "curtain"]) {
      const [g, ...more] = crewed(d(ending, who));
      assert(g.finale && g.maker === who && !more.length && heard(d(ending, who)).includes("say_j_" + who.toLowerCase()), who);
      assert.deepEqual(verdict(d(ending, who)).said.length, 1);
    }
    seen.add(verdict(d(who)).title);
  }
  for (const ending of ["best", "draft", "halt", "curtain"]) seen.add(verdict(d(ending, "POO")).title);
  assert.equal(seen.size, 14);
  // On the front page each of them says what it took.
  assert.equal(new Set(["best", "draft", "halt", "curtain", ...Object.keys(makers)].map(conditions)).size, 14);
});
test("a film that was hurried has scenes of its own, and nobody's habits in it", () => {
  const d = deliver(["MORE0", "POO0", "RUSH0", "GOMA0", "PRIMA0", "ZEN2"]);
  assert.equal(d.ending, "draft");
  assert.deepEqual(crewed(d).map((g) => [g.job, g.maker, g.finale]), [["finish", "ZEN", true]]);
  assert.deepEqual(programme("draft"), ["hasty.roof", "hasty.cell", "hasty.corridor", "hasty.hall", "hasty.cliff"]);
  assert(programme("draft").every((a) => !order.includes(a)));
});
test("the films listed in PHASE6.md end as it says there, and the first seven show every gag there is", () => {
  const rows = [...readFileSync("PHASE6.md", "utf8").matchAll(/^\| (?:大トリ )?(\S+) \| `\/\?film=([A-Z0-9,]+)` \|/gm)],
    failed = { 上映中止: "halt", 幕が開かない: "curtain", 急ぎの納品: "draft" },
    seen = new Set();
  for (const [i, [, name, team]] of rows.entries()) {
    const d = deliver(team.split(","));
    assert.equal(d.ending, failed[name] ?? name, team);
    if (i < 7) for (const g of crewed(d)) seen.add(g);
  }
  assert.equal(new Set(rows.map((r) => r[1])).size, 13);
  assert.deepEqual(gags.filter((g) => !seen.has(g)).map((g) => `${g.job} ${g.maker} ${g.size}`), []);
});
test("a gag only asks for lines, sounds, things and moments that exist", () => {
  const header = (f) => { const b = gunzipSync(readFileSync(f)); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).meshes.map((m) => m.name.split(/[.:/]/)[0]); };
  const props = new Set(["props", "gags"].flatMap((n) => header(`public/stage/${n}.bin`))),
    acts = code("src/stage/acts"),
    beats = new Set([...acts.matchAll(/s\.beat\("([\w.]+)"/g)].map((m) => m[1]));
  for (const [, set] of acts.matchAll(/^ {2}set: "(\w+)"/gm)) beats.add(set + ".set");
  const film = acts + code("src/stage/gags") + readFileSync("src/stage/hud.ts", "utf8");
  for (const g of all) {
    const who = `${g.finale ? "finale" : g.job} ${g.maker} ${g.size}`;
    assert(g.finale || crew(g.job).includes(g.maker), who);
    for (const n of Object.keys(g.stills ?? {})) assert(acts.includes(`s.snap("${n}"`), `${who}: ${n}`);
    for (const w of Object.keys(g.words ?? {})) assert(film.includes(`"${w}"`), `${who}: ${w}`);
    for (const b of g.outer ?? []) assert(g.beats?.[b], `${who}: ${b}`);
    for (const [was, now] of Object.entries(g.lines ?? {})) assert(book[was] && spare[now], `${who}: ${was} → ${now}`);
    for (const [was, now] of Object.entries(g.props ?? {})) assert(props.has(was) && props.has(now), `${who}: ${was} → ${now}`);
    for (const b of Object.keys(g.beats ?? {})) assert(beats.has(b), `${who}: ${b}`);
    for (const a of audible([g])) assert(shipped.has(a), `${who}: ${a}`);
    for (const f of Object.values(g.guise ?? {})) assert(existsSync(`public/stage/${f}.bin`), `${who}: ${f}`);
  }
  // Each brings its own: that somebody else on the team may have the same thing along is no help.
  for (const f of readdirSync("src/stage/gags").filter((f) => f.endsWith(".ts"))) {
    const text = readFileSync("src/stage/gags/" + f, "utf8"),
      [, job, maker] = text.match(/const me = \{ job: "(\w+)", maker: "(\w+)" \}/) ?? [],
      finale = f.match(/^finale-(\w+)\.ts$/)?.[1].toUpperCase(),
      own = f === "finale.ts" ? Object.values(finales).flat() : f === "sorry.ts" ? failures : f === "hasty.ts" ? rushed : finale ? (finales[finale] ?? all) : f === "theatre.ts" ? [] : gags.filter((g) => g.job === job && g.maker === maker),
      have = new Set([...sounds, ...audible(own)].flatMap((s) => [s, s.replace(/\d$/, "")]));
    for (const [, s] of text.matchAll(/sound\.play\("(\w+)"/g)) assert(have.has(s), `${f}: ${s}`);
    for (const [, l] of text.matchAll(/(?:\b(?:say|speak)\(|line: )"(\w+)"/g)) assert(book[l] || (spare[l] && have.has("say_" + l)), `${f}: ${l}`);
  }
});
test("every recorded gag line can be read and mouthed", () => {
  for (const [id, l] of Object.entries(spare)) {
    assert(l.text && l.who, id);
    assert(Math.abs(l.loud.length / 30 - l.sec) < 0.1 && l.loud.length === l.vowel.length, id);
  }
});
test("every sound that ships is played by somebody, or is on the list of those still waiting", () => {
  const used = new Set([...files, ...sounds, ...audible(all), ...Object.keys(JSON.parse(readFileSync("src/opening.json", "utf8"))).map((l) => "say_" + l)]),
    lines = Object.keys(spare).map((l) => "say_" + l);
  assert.deepEqual([...shipped].sort(), [...new Set([...used, ...lines, ...waiting])].sort());
  assert.deepEqual(waiting.filter((w) => used.has(w)), []);
});
