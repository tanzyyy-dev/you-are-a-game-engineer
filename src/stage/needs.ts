// Everything the escape can be heard to do, in roughly the order it is first needed: the
// curtain can rise while the rest is still on its way.
import book from "./lines.json" with { type: "json" };
import spare from "./gags/lines.json" with { type: "json" };
import { takes } from "../audio.ts";

/** What the script says, and what gets said instead when the script has been through other hands. */
export { book, spare };
export const sounds = [
  // The roof, before anyone speaks.
  "prologue", "night", ...takes(["tile", "mat"]), "say_vow", "silk", "clap", "gust", "drum", "whoosh",
  // The mansion.
  "flame", "hall", "snore", "keys", "pop", "lock", "cage", ...takes(["wood"]), "explore", "danger", "creak", "sense", "draught",
  "pebble", "burst", "stick", "spears", "snap", "panel", "sweep", "heavy", "escape", "lever", "revolve", "thud", "gears", "rope", "crash",
  // The warrior, the gate and the way out.
  "duel", "ignite", "draw", ...takes(["armor", "clash", "gravel"]), "blade", "poof", "fall", "gate", "hope", "river", "splash", "croak", "land",
  "slurp", "ending",
  ...Object.keys(book).map((l) => "say_" + l).filter((l) => l !== "say_vow"),
];

/** The opening's figures and rooftop, fetched while the team is still at work. */
export const opening = [
  ...["ninja", "princess"].flatMap((n) => [`${n}.bin`, `${n}_c.webp`, `${n}_n.webp`, `${n}_m.webp`]),
  "props.bin",
  ...[".bin", "_moon.webp", "_lamp.webp", "_ao.webp"].map((e) => `sets/roof${e}`),
].map((f) => "/stage/" + f);
