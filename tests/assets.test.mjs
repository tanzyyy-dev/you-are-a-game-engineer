import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const src = readFileSync("src/audio.ts", "utf8");
const block = (name, open, close) => {
  const i = src.indexOf("const " + name);
  return src.slice(src.indexOf(open, i) + 1, src.indexOf(close, src.indexOf(open, i)));
};
const keys = (s) => [...s.matchAll(/(\w+):/g)].map((m) => m[1]);
const words = (s) => [...s.matchAll(/"(\w+)"/g)].map((m) => m[1]);
const wanted = [
  ...keys(block("cues", "{", "}")),
  ...keys(block("beds", "{", "}")),
  ...words(block("singles", "[", "]")),
  ...words(block("lines", "[", "]")).map((l) => "say_" + l),
  ...[...block("variants", "{", "}").matchAll(/(\w+): (\d+)/g)].flatMap(([, k, n]) =>
    Array.from({ length: Number(n) }, (_, i) => k + (i + 1)),
  ),
].map((n) => n + ".mp3");
const shipped = readdirSync("public/audio").filter((f) => f.endsWith(".mp3"));
test("every sound the mixer asks for ships, and nothing unused does", () => {
  assert.deepEqual([...shipped].sort(), [...wanted].sort());
});
test("audio stays within its download budget", () => {
  const total = shipped.reduce((n, f) => n + statSync("public/audio/" + f).size, 0);
  assert(total < 5 * 1024 * 1024, String(total));
});
test("every line of dialogue has a subtitle and a cue", () => {
  const show = readFileSync("src/show.ts", "utf8");
  for (const l of words(block("lines", "[", "]"))) {
    assert.match(show, new RegExp(`\\n  ${l}: "`));
    assert.match(show, new RegExp(`say\\("${l}"\\)`));
  }
});
