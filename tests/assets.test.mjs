import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { files } from "../src/audio.ts";
import { book, opening, sounds } from "../src/stage/needs.ts";
const read = (f) => readFileSync(f, "utf8");
const size = (f) => statSync(f).size;
// The film as it was ordered; what the team does to it is looked after in gags.test.mjs.
const code = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".ts") && !f.startsWith("gags")).map((f) => read(dir + "/" + f)).join("\n");
const found = (text, re) => new Set([...text.matchAll(re)].map((m) => m[1]));
const finished = code("src/stage"),
  hurried = code("src/early");
const shipped = readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4));

test("every sound either build asks for ships", () => {
  assert.deepEqual([...files, ...sounds].filter((f) => !shipped.includes(f)), []);
});
test("the opening has its voice and its picture, and neither keeps anybody waiting", () => {
  const lines = JSON.parse(read("src/opening.json")),
    script = read("src/opening.ts");
  assert.deepEqual([...found(script, /^ {2}(ai_\w+): \{ text: /gm)], Object.keys(lines));
  assert.deepEqual([...found(script, /think\("(\w+)"/g)], Object.keys(lines));
  for (const l of Object.keys(lines)) assert(shipped.includes("say_" + l), l);
  assert(Object.keys(lines).reduce((n, l) => n + size(`public/audio/say_${l}.mp3`), 0) < 400 * 1024);
  assert(size("public/moonlit.webp") < 80 * 1024);
});
test("the finished build fetches every sound its scenes play", () => {
  const have = new Set(sounds.map((s) => s.replace(/\d$/, "")));
  for (const name of found(finished, /sound\.(?:play|cue|bed)\("(\w+)"/g)) assert(have.has(name), name);
  for (const name of found(finished, /tread: "(\w+)"/g)) assert(have.has(name), name);
});
test("each build's sound stays within its download budget", () => {
  for (const [list, most] of [[files, 5], [sounds, 6]]) {
    const total = list.reduce((n, f) => n + size(`public/audio/${f}.mp3`), 0);
    assert(total < most * 1024 * 1024, String(total));
  }
});
test("every recorded line is spoken once written, and every spoken line is recorded", () => {
  const spoken = found(finished, /(?:\b(?:say|speak)\(|line: )"(\w+)"/g);
  assert.deepEqual([...spoken].sort(), Object.keys(book).sort());
  for (const [id, l] of Object.entries(book)) {
    assert(l.text && l.who, id);
    // The mouth is drawn thirty times a second for as long as the line lasts.
    assert(Math.abs(l.loud.length / 30 - l.sec) < 0.1 && l.loud.length === l.vowel.length, id);
  }
});
test("every line of the hurried build has a subtitle and a cue", () => {
  for (const l of files.filter((f) => f.startsWith("say_")).map((f) => f.slice(4))) {
    assert.match(hurried, new RegExp(`\\n  ${l}: "`));
    assert.match(hurried, new RegExp(`say\\("${l}"\\)`));
  }
});

/** The gzipped header in front of every mesh file. */
function header(file) {
  const b = gunzipSync(readFileSync(file));
  return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString());
}
test("every room, figure and prop the scenes name has been built", () => {
  const dir = "public/stage/",
    sets = found(finished, /^ {2}set: "(\w+)"/gm);
  assert.equal(sets.size, 8);
  for (const set of sets) for (const e of [".bin", "_moon.webp", "_lamp.webp", "_ao.webp"]) assert(existsSync(`${dir}sets/${set}${e}`), set + e);
  for (const who of ["ninja", "princess", ...found(finished, /s\.(?:call|soon)\("(\w+)"/g)]) for (const e of [".bin", "_c.webp", "_n.webp", "_m.webp"]) assert(existsSync(dir + who + e), who + e);
  const props = new Set(header(dir + "props.bin").meshes.map((m) => m.name.split(/[.:/]/)[0])),
    wanted = found(finished, /props\.(?:make|many|field)\("(\w+)"/g);
  assert(wanted.size > 10, String(wanted.size));
  for (const p of wanted) assert(props.has(p), p);
  // Rooms are made of named materials, and each of those wears a shared texture.
  const known = new Map([...read("src/stage/set.ts").matchAll(/^ {2}(\w+): \{ tex: "(\w+)"/gm)].map((m) => [m[1], m[2]]));
  assert(known.size > 10, String(known.size));
  for (const f of readdirSync(dir + "sets").filter((f) => f.endsWith(".bin"))) for (const m of header(dir + "sets/" + f).meshes) assert(known.has(m.mat), f + " " + m.mat);
  for (const t of known.values()) assert(existsSync(`${dir}tex/${t}_c.webp`), t);
});
test("the picture fits its download budget and the curtain does not wait for all of it", () => {
  // Who and what only turns up in a gag is fetched only when that gag is on.
  const extra = /^(kamo|coil|duck|box|gags)[._]/,
    all = readdirSync("public/stage", { recursive: true, withFileTypes: true }).filter((f) => f.isFile()),
    sum = (list) => list.reduce((n, f) => n + size(`${f.parentPath}/${f.name}`), 0);
  assert(sum(all.filter((f) => !extra.test(f.name))) < 32 * 1024 * 1024);
  assert(sum(all.filter((f) => extra.test(f.name))) < 6 * 1024 * 1024);
  assert(opening.reduce((n, f) => n + size("public/" + f), 0) < 7 * 1024 * 1024);
});
test("nothing is asked for from the root of the site, because the game lives in a folder of it", () => {
  // Vite rewrites such addresses in stylesheets and in index.html, but cannot see them in a script.
  for (const f of readdirSync("src", { recursive: true }).filter((f) => f.endsWith(".ts")))
    assert.doesNotMatch(read("src/" + f), /["'`(]\/(audio|stage|portfolio|print\.svg)/, f);
});
