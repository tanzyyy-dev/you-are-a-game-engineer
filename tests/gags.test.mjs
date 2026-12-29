// What the ten of them do to the film, as far as that can be checked without watching it.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";
import { files } from "../src/audio.ts";
import { assign, crew, delivery, jobs } from "../src/job.ts";
import { book, sounds, spare } from "../src/stage/needs.ts";

// The gags bring styles and three.js along, so they are loaded the way the game loads them.
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: "custom", logLevel: "error" });
after(() => vite.close());
const { gags, crewed, heard } = await vite.ssrLoadModule("/src/stage/gags/index.ts");
const { audible } = await vite.ssrLoadModule("/src/stage/gag.ts");

const best = ["GOMA0", "NONO0", "RUSH2", "NONO0", "PRIMA1", "ZEN0"];
const deliver = (who) => delivery(who.reduce((all, w, i) => [...all, assign(all, jobs[i].id, w.slice(0, -1), +w.at(-1))], []));
/** Everyone as the client would have wished, except for one. */
const but = (job, who) => deliver(best.map((b, i) => (jobs[i].id === job ? who : b)));
const code = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(dir + "/" + f, "utf8")).join("\n");
const shipped = new Set(readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)));

/** Recorded for the gags of PHASE6.md that are still to come. A name leaves this list when its gag arrives. */
const waiting = `bell board box chime flap1 flap2 flap3 flush goat moo peep1 peep2 peep3 quack1 quack2 quack3 r_bofu r_boom r_don r_gero r_gii r_goro r_hyu r_kacha r_kin r_pata r_pechi r_shu r_ta1 r_ta2 r_ta3 r_zapa r_zubo refuse rooster song_oni sparkle toot1 toot2 toot3 tootbig tootlong`.split(" ");

test("the film the client had in mind has nobody's gags in it", () => {
  const d = deliver(best);
  assert.equal(d.ending, "best");
  assert.deepEqual(crewed(d), []);
  assert.deepEqual(heard(), sounds);
});
test("wherever a habit shows at all, its best gag is on board; where it does not, none is", () => {
  const leads = gags.filter((g) => g.lead);
  assert(leads.length >= 7);
  for (const g of leads)
    for (const e of [0, 1, 2]) {
      const d = but(g.job, g.maker + e),
        { weight } = d.parts[g.job],
        on = crewed(d);
      assert.equal(on.includes(g), weight > 0, `${g.job} ${g.maker}${e}`);
      assert.deepEqual(on.filter((x) => x.size > weight && x !== g), [], `${g.job} ${g.maker}${e}`);
    }
});
test("a gag only asks for lines, sounds, things and moments that exist", () => {
  const header = (f) => { const b = gunzipSync(readFileSync(f)); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).meshes.map((m) => m.name.split(/[.:/]/)[0]); };
  const props = new Set(["props", "gags"].flatMap((n) => header(`public/stage/${n}.bin`))),
    acts = code("src/stage/acts"),
    beats = new Set([...acts.matchAll(/s\.beat\("([\w.]+)"/g)].map((m) => m[1]));
  for (const [, set] of acts.matchAll(/^ {2}set: "(\w+)"/gm)) beats.add(set + ".set");
  for (const g of gags) {
    const who = `${g.job} ${g.maker} ${g.size}`;
    assert(crew(g.job).includes(g.maker), who);
    for (const [was, now] of Object.entries(g.lines ?? {})) assert(book[was] && spare[now], `${who}: ${was} → ${now}`);
    for (const [was, now] of Object.entries(g.props ?? {})) assert(props.has(was) && props.has(now), `${who}: ${was} → ${now}`);
    for (const b of Object.keys(g.beats ?? {})) assert(beats.has(b), `${who}: ${b}`);
    for (const a of audible([g])) assert(shipped.has(a), `${who}: ${a}`);
    for (const f of Object.values(g.guise ?? {})) assert(existsSync(`public/stage/${f}.bin`), `${who}: ${f}`);
  }
  const have = new Set([...sounds, ...audible(gags)].flatMap((s) => [s, s.replace(/\d$/, "")]));
  for (const [, s] of code("src/stage/gags").matchAll(/sound\.play\("(\w+)"/g)) assert(have.has(s), s);
  for (const [, l] of code("src/stage/gags").matchAll(/(?:\b(?:say|speak)\(|line: )"(\w+)"/g)) assert(book[l] || (spare[l] && have.has("say_" + l)), l);
});
test("every recorded gag line can be read and mouthed", () => {
  for (const [id, l] of Object.entries(spare)) {
    assert(l.text && l.who, id);
    assert(Math.abs(l.loud.length / 30 - l.sec) < 0.1 && l.loud.length === l.vowel.length, id);
  }
});
test("every sound that ships is played by somebody, or is on the list of those still waiting", () => {
  const used = new Set([...files, ...sounds, ...audible(gags)]),
    lines = Object.keys(spare).map((l) => "say_" + l);
  assert.deepEqual([...shipped].sort(), [...new Set([...used, ...lines, ...waiting])].sort());
  assert.deepEqual(waiting.filter((w) => used.has(w)), []);
});
