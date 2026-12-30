// Every habit in the same film with every other one, in as few films as that takes, then every
// job that ran dry, then everybody at their mildest. Nothing is drawn and nothing is heard: this is for scripts that wait for each
// other, a camera nobody gives back, windows nobody closes, sounds nobody had fetched and voices
// that talk at once.
//   npm run dev -- --port 5199 &  PAGES=4 node tests/pairs.mjs [first] [how many] [-v]
// With --skip, seven films by somebody who keeps pressing 次の間へ: whatever was going on in the
// room that was left must not be seen in the next one.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { crew, jobs, makers } from "../src/job.ts";
import { book, spare } from "../src/stage/needs.ts";

const [first = 0, many = 99] = process.argv.slice(2).filter((a) => !a.startsWith("-")).map(Number),
  wordy = process.argv.includes("-v"),
  hasty = process.argv.includes("--skip");
/** Always the same ones, so that a film which fails can be asked for again. */
let seed = 7;
const roll = (n) => ((seed = (seed * 48271) % 2147483647), seed % n);
const choices = [...jobs.map((j) => crew(j.id)), ["best", "halt", "curtain", ...Object.keys(makers)]],
  names = [...jobs.map((j) => j.id), "ending"];
function cover() {
  const left = new Set();
  choices.forEach((a, i) => choices.slice(i + 1).forEach((b, k) => a.forEach((_, x) => b.forEach((_, y) => left.add([i, x, i + 1 + k, y].join())))));
  const met = (row) => row.flatMap((x, i) => row.slice(i + 1).map((y, k) => [i, x, i + 1 + k, y].join())).filter((p) => left.has(p));
  const rows = [];
  while (left.size) {
    let top, most = [];
    for (let i = 0; i < 3000; i++) {
      const row = choices.map((c) => roll(c.length)),
        m = met(row);
      if (m.length > most.length) [top, most] = [row, m];
    }
    for (const p of most) left.delete(p);
    if (top) rows.push(Object.fromEntries(top.map((x, i) => [names[i], choices[i][x]])));
  }
  return rows;
}
const films = [
  ...cover().map(({ ending, ...who }) => ({ parts: Object.fromEntries(Object.entries(who).map(([j, maker]) => [j, { maker, weight: 3, dry: false }])), ending, blame: who[jobs[roll(6)].id] })),
  // Whoever ran dry, with somebody else's great gag on top; and that somebody everywhere else.
  ...jobs.flatMap((j) => crew(j.id).filter((m) => m !== "WILD").map((maker) => ({
    parts: Object.fromEntries(jobs.map((k) => [k.id, k === j ? { maker, weight: 2, dry: true } : { maker: "WILD", weight: 2, dry: false }])),
    ending: "WILD",
  }))),
  // Handed in the moment it ran: scenes of its own, and none of the habits.
  { parts: Object.fromEntries(jobs.map((j) => [j.id, { maker: crew(j.id)[0], weight: 0, dry: false }])), ending: "draft" },
  ...[0, 1, 2, 3].map((n) => ({ parts: Object.fromEntries(jobs.map((j) => [j.id, { maker: crew(j.id)[n], weight: 1, dry: false }])), ending: "best" })),
];
const title = ({ parts, ending }) => jobs.map((j) => parts[j.id].maker + (parts[j.id].dry ? "*" : "")).join(" ") + " → " + ending;

const lines = { ...book, ...spare },
  url = process.env.GAME_URL ?? "http://localhost:5199/",
  browser = await chromium.launch({ args: ["--use-angle=metal"] });
let bad = 0;
const usual = {};
try {
  // Each of the four has a different six of the great gags, at full strength.
  const loud = [0, 1, 2, 3, 0, 1].map((k, n) => ({ parts: Object.fromEntries(jobs.map((j) => [j.id, { maker: crew(j.id)[k], weight: 3, dry: false }])), ending: ["PRIMA", "VIVID", "halt", "MORE", "ZEN", "best"][n], blame: "POO" })).concat({ parts: films.at(-5).parts, ending: "draft" }),
    list = hasty ? loud : films.slice(first, first + many),
    queue = [{ parts: {}, ending: "best" }, ...list].flatMap((film, i) => [{ film, i }, ...(hasty ? [0, 1].map((leave) => ({ film, i, leave, when: Array.from({ length: 9 }, () => 0.02 + roll(900) / 1000) })) : [])]),
    whole = {};
  /** A film, with the lights off. */
  async function run({ film, i, leave, when }) {
    const p = await browser.newPage({ viewport: { width: 320, height: 180 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.stack));
    await p.route("**/pairs.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/style.css"><body class="demo"><main></main>` }));
    await p.goto(url + "pairs.html");
    // Out of every other room, some way in.
    const rooms = whole[i]?.acts.some((a) => a.act in usual) ? usual : Object.fromEntries((whole[i]?.acts ?? []).map((a) => [a.act, a.sec])), // some films have none of the usual ones
      exits = leave === undefined ? {} : Object.fromEntries(Object.entries(rooms).filter((_, k) => k % 2 === leave).map(([act, sec], k) => [act, when[k] * sec])),
      // Every other film as a slower device would have it.
      seen = await p.evaluate(play, { film, tier: i % 2 ? 0 : 4, exits });
    await p.close();
    if (!i && leave === undefined) for (const a of seen.acts) usual[a.act] = a.sec;
    if (leave === undefined) whole[i] = seen;
    else
      for (const [k, a] of seen.acts.entries()) {
        const { act, look, sec } = whole[i].acts[k],
          left = `${act}, after leaving ${seen.acts[k - 1]?.act} at ${exits[seen.acts[k - 1]?.act]?.toFixed(1)} s`;
        for (const who of Object.keys(a.look ?? {})) if (look?.[who] && look[who] !== a.look[who]) errors.push(`${left}: ${who} looks different\n     ${look[who]}\n     ${a.look[who]}`);
        if (!exits[act] && Math.abs(a.sec - sec) > 1.5) errors.push(`${left}: ${a.sec} s instead of ${sec}`);
      }
    return { film, i, leave, errors, ...seen };
  }
  /** In the page. */
  async function play({ film, tier, exits }) {
    const load = (f) => import(/* @vite-ignore */ f);
    // The same three.js the film uses, under the name the server gave it.
    const three = (await (await fetch("/src/stage/stage.ts")).text()).match(/"([^"]*deps\/three\.js[^"]*)"/)[1];
    const [T, { Stage }, { Hud }, { tiers }, { perform, programme }, { crewed, heard }] = await Promise.all([three, "/src/stage/stage.ts", "/src/stage/hud.ts", "/src/stage/lens.ts", "/src/stage/acts/index.ts", "/src/stage/gags/index.ts"].map(load));
    const host = document.querySelector("main"),
      gl = new T.WebGLRenderer({ antialias: false });
    gl.setSize(320, 180);
    host.append(gl.domElement);
    // The interface's own timers keep the film's time.
    const real = window.setTimeout.bind(window),
      timers = new Map();
    let now = 0,
      id = 1e6;
    window.setTimeout = (f, ms = 0) => (timers.set(++id, { f, at: now + ms }), id);
    window.clearTimeout = (t) => timers.delete(t);
    const nap = (ms) => new Promise((r) => real(r, ms));
    const said = [],
      wrong = [],
      seen = [],
      cast = film.parts.script ? film : undefined,
      fetched = new Set(heard(cast)),
      absent = new Set(),
      // A name may stand for several takes of the same thing.
      need = (name) => fetched.has(name) || fetched.has(name + "1") || absent.add(name),
      quiet = new Proxy({}, {
        get: (_, k) => (...a) => {
          if (a[0] && ["say", "play", "cue", "bed"].includes(k)) need(k === "say" ? "say_" + a[0] : a[0]);
          if (a[0] && k === "say") said.push([+s.real.time.toFixed(2), a[0]]);
          return 1;
        },
      }),
      hud = new Hud(host),
      s = new Stage(gl, hud, quiet, "/stage", 0);
    s.gags = cast ? crewed(cast) : [];
    s.quality(320, 180, tiers[tier]);
    s.resize(1280, 720);
    for (const g of s.gags) for (const [kind, name] of g.figures ?? []) s.soon(kind, name);
    await s.open();
    s.reset();
    s.failed = s.real.failed = (why) => wrong.push(String(why?.stack ?? why).slice(0, 700));
    const step = 1 / 30;
    for (const act of programme(film.ending)) {
      let over = false,
        dark = 0,
        darkest = 0;
      const from = s.real.time,
        gone = wrong.length;
      let look;
      s.run((function* () { yield* perform(s, act); over = true; })());
      while (!over && s.real.time - from < (exits[act] ?? 170) && wrong.length === gone) {
        while (s.busy) (s.advance(0), await nap(3));
        s.advance(step);
        now += step * 1000;
        for (const [k, t] of timers) if (t.at <= now) (timers.delete(k), t.f());
        dark = s.lens.fade < 0.03 ? dark + step : 0;
        darkest = Math.max(darkest, dark);
        // What a figure keeps from one room to the next, unless somebody sees to it.
        if (!look && s.real.time - from >= 1)
          look = Object.fromEntries(Object.entries(s.cast).map(([n, a]) => [n, [
            "blinks " + a.p.blinks,
            ...(a.p.meshes ?? []).map((m) => `${m.name} ${m.visible ? "" : "hidden "}${m.material.color?.getHexString()} ${m.material.emissiveIntensity}`),
            ...Object.entries(a.p.bones ?? {}).filter(([, b]) => Math.abs(b.scale.x - 1) + Math.abs(b.scale.y - 1) > 0.3).map(([k, b]) => `${k} x${b.scale.x.toFixed(1)}`),
          ].join(", ")]));
      }
      seen.push({ act, sec: +(s.real.time - from).toFixed(1), over: over || act in exits, look, dark: +darkest.toFixed(1), camera: !!s.eye.other, panels: [...document.querySelectorAll(".hud .panel")].map((e) => e.className), slow: +s.rate.toFixed(3) });
      if (!over) s.reset();
    }
    return { acts: seen, said, wrong, absent: [...absent], gags: s.gags.map((g) => `${g.job}.${g.maker}.${g.size}`) };
  }
  const report = ({ film, i, leave, acts, said, wrong, absent, errors, gags }) => {
    const talk = said.map(([t, id]) => ({ t, id, sec: lines[id]?.sec ?? 0 })),
      twice = talk.flatMap((a, k) => (k && talk[k - 1].t + talk[k - 1].sec - a.t > 0.3 ? [`${talk[k - 1].id}/${a.id} ${(talk[k - 1].t + talk[k - 1].sec - a.t).toFixed(1)}`] : [])),
      faults = [
        ...errors,
        ...wrong,
        ...absent.map((n) => `${n} had not been fetched`),
        ...acts.filter((a) => !a.over).map((a) => `${a.act} did not end`),
        ...acts.filter((a) => a.dark > 3.2).map((a) => `${a.act}: ${a.dark} s of darkness`),
        ...(leave === undefined ? acts : []).filter((a) => a.camera).map((a) => `${a.act}: the camera was not given back`),
        ...(leave === undefined ? acts : []).filter((a) => a.panels.length).map((a) => `${a.act}: still on the glass: ${a.panels}`),
      ];
    bad += faults.length;
    console.log(`${i ? (hasty ? 0 : first) + i - 1 : "-"}  ${i ? title(film) : "as ordered"}${leave === undefined ? "" : ", in a hurry"}  ${acts.reduce((t, a) => t + a.sec, 0).toFixed(0)} s`);
    if (wordy) console.log("   " + acts.map((a) => `${a.act} ${a.sec}${usual[a.act] ? ` (+${(a.sec - usual[a.act]).toFixed(1)})` : ""}${a.dark > 2 ? ` dark ${a.dark}` : ""}`).join(", ") + "\n   " + gags.join(" "));
    if (twice.length) console.log("   at once: " + twice.join(", "));
    for (const f of faults) console.log("   FAULT " + f);
  };
  report(await run(queue.shift()));
  // The whole of each film first: the hurried ones are held against it.
  queue.sort((a, b) => (a.leave ?? -1) - (b.leave ?? -1));
  await Promise.all(Array.from({ length: +(process.env.PAGES ?? 2) }, async () => {
    for (let q = queue.shift(); q; q = queue.shift()) report(await run(q));
  }));
  if (!hasty) console.log(films.length, "films in all");
  assert.equal(bad, 0);
} finally {
  await browser.close();
}
