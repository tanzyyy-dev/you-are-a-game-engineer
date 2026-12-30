// What a film leaves behind. A phone ends the page once it weighs too much, so whatever was fetched,
// decoded or handed to the graphics card for one film has to be gone before the next one: every
// picture closed, everything on the card deleted by name (a browser may keep a dead context for a
// long time), and no more sound held on to than one film needs.
//   npm run dev -- --port 5199 &  node tests/memory.mjs [-v]
// With --all, every ending there is, through all of its rooms (about a minute).
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { assign, crew, delivery, jobs } from "../src/job.ts";
const url = process.env.GAME_URL ?? "http://localhost:5199/",
  all = process.argv.includes("--all"),
  films = {};
/** Somebody who delivers each of them; always the same ones. */
let seed = 7;
const roll = (n) => ((seed = (seed * 48271) % 2147483647), seed % n);
for (let i = 0; i < 1e5 && Object.keys(films).length < 14; i++) {
  const records = [];
  for (const j of jobs) {
    const free = crew(j.id, (records.at(-1)?.used ?? 0) >= 100);
    records.push(assign(records, j.id, free[roll(free.length)], i % 3 ? roll(3) : +!roll(6)));
  }
  films[delivery(records).ending] ??= { team: records.map((r) => [r.job, r.maker, r.effort]), closeup: true, shots: 3 };
}
assert.equal(Object.keys(films).length, 14);
const browser = await chromium.launch({ args: ["--use-angle=metal"] });
/** In the page, before anything else: keep the books. */
function books(films) {
  localStorage.setItem("you-are-a-game-engineer", JSON.stringify({ v: 1, opened: true, films }));
  const kept = (window.kept = { pictures: new Set(), left: [], size: [0, 0] });
  const make = window.createImageBitmap;
  window.createImageBitmap = async (...a) => {
    const b = await make(...a);
    kept.pictures.add(b);
    return b;
  };
  const close = ImageBitmap.prototype.close;
  ImageBitmap.prototype.close = function () {
    kept.pictures.delete(this);
    close.call(this);
  };
  // Everything on the card by its size, and who put it there. A texture is counted once, however many
  // of its smaller versions there are.
  const G = WebGL2RenderingContext.prototype,
    now = {},
    wide = { [G.RGBA16F]: 8, [G.RGBA32F]: 16, [G.R8]: 1, [G.RED]: 1, [G.DEPTH_COMPONENT32F]: 4 };
  const wrap = (name, f) => {
    const old = G[name];
    G[name] = function (...a) {
      const r = old.apply(this, a);
      f.call(this, r, ...a);
      return r;
    };
  };
  const book = (gl, o, size, note) => o && (gl.kept ??= new Map()).set(o, { size, note, by: new Error().stack });
  const deals = [["Texture", "bindTexture", 1], ["Buffer", "bindBuffer", 1], ["Renderbuffer", "bindRenderbuffer", 1]];
  for (const [kind, bind, at] of deals) {
    wrap(bind, function (_, ...a) {
      now[kind] = a[at];
    });
    wrap("delete" + kind, function (_, o) {
      this.kept?.delete(o);
    });
  }
  wrap("texStorage2D", function (_, target, levels, format, w, h) {
    book(this, now.Texture, w * h * (wide[format] ?? 4) * (target === G.TEXTURE_CUBE_MAP ? 6 : 1), `texture ${w}×${h}`);
  });
  wrap("texStorage3D", function (_, target, levels, format, w, h, d) {
    book(this, now.Texture, w * h * d * (wide[format] ?? 4), `texture ${w}×${h}×${d}`);
  });
  wrap("texImage2D", function (_, target, level, format, ...a) {
    if (a.length > 3 && !level) book(this, now.Texture, a[0] * a[1] * (wide[format] ?? 4), `texture ${a[0]}×${a[1]}`);
  });
  wrap("renderbufferStorage", function (_, t, format, w, h) {
    book(this, now.Renderbuffer, w * h * (wide[format] ?? 4), `surface ${w}×${h}`);
  });
  wrap("renderbufferStorageMultisample", function (_, t, n, format, w, h) {
    book(this, now.Renderbuffer, w * h * n * (wide[format] ?? 4), `surface ${w}×${h}×${n}`);
  });
  wrap("bufferData", function (_, t, data) {
    book(this, now.Buffer, data?.byteLength ?? data ?? 0, "buffer");
  });
  // The moment a context is given up, whatever is still in it stays in it.
  const ext = G.getExtension;
  G.getExtension = function (name) {
    const e = ext.call(this, name);
    if (name === "WEBGL_lose_context" && e && !e.kept) {
      e.kept = true;
      const lose = e.loseContext.bind(e);
      e.loseContext = () => {
        kept.left = [...(this.kept ?? new Map()).values()];
        kept.size = [this.canvas.width, this.canvas.height];
        lose();
      };
    }
    return e;
  };
  // Decoded sound, for as long as anybody can still reach it.
  const all = (kept.buffers = []),
    decode = OfflineAudioContext.prototype.decodeAudioData;
  OfflineAudioContext.prototype.decodeAudioData = async function (...a) {
    const b = await decode.apply(this, a);
    all.push([new WeakRef(b), b.length * b.numberOfChannels * 4]);
    return b;
  };
}
const complaints = [];
/** Watch some of them in one visit, leaving each after so many rooms, or while the next is on its way. */
async function visit(name, list, touch) {
  const p = await browser.newPage(touch ? { viewport: { width: 402, height: 714 }, screen: { width: 402, height: 874 }, hasTouch: true, isMobile: true } : { viewport: { width: 640, height: 360 } });
  p.on("pageerror", (e) => complaints.push(name + " " + e.stack));
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && complaints.push(name + " " + m.text()));
  await p.addInitScript(books, films);
  await p.goto(url);
  const cdp = await p.context().newCDPSession(p);
  for (const [n, [film, rooms]] of list.entries()) {
    const say = `${name}, film ${n + 1} (${film}, ${rooms} rooms)`;
    await p.locator(`[data-film="${film}"]`).click();
    await p.locator("dialog .go").first().click();
    await p.waitForFunction(() => !!document.querySelector("canvas.live"), null, { timeout: 90000 }); // a handle on it would keep it alive
    for (let i = 0; i < rooms; i++) {
      const act = await p.evaluate(() => document.querySelector("canvas")?.dataset.act);
      if (!act) break; // that was the last one
      await p.waitForTimeout(500);
      await p.mouse.move(100 + 9 * i, 200);
      await p.locator(".reins button").first().click();
      await p.waitForFunction((a) => document.querySelector("canvas")?.dataset.act !== a, act, { timeout: 40000 });
    }
    if (await p.locator("canvas").count()) {
      await p.waitForTimeout(rooms % 2 ? 60 : 900);
      await p.mouse.move(90, 210);
      await p.getByText("一覧へ戻る").click();
    }
    // Whatever was still on its way arrives, and is turned away.
    await p.waitForTimeout(2500);
    await cdp.send("HeapProfiler.collectGarbage");
    const { left, open, size, sound } = await p.evaluate(() => ({
      left: window.kept.left,
      open: window.kept.pictures.size,
      size: window.kept.size,
      sound: Math.round(window.kept.buffers.reduce((n, [b, size]) => n + (b.deref() ? size : 0), 0) / 1e6),
    }));
    const card = left.reduce((n, x) => n + x.size, 0) / 1e6;
    console.log(`${say}: ${open} pictures open, ${card.toFixed(1)} MB on the card, canvas ${size.join("×")}, ${sound} MB of sound`);
    if (process.argv.includes("-v"))
      for (const x of left.sort((a, b) => b.size - a.size).slice(0, 12)) console.log("  ", (x.size / 1e6).toFixed(2), x.note, x.by.split("\n").slice(3).map((l) => /at (\S+).*\/(\w+\.ts)/.exec(l)?.slice(1).join(" ")).filter(Boolean).slice(0, 4).join(" < "));
    if (open) complaints.push(`${say}: ${open} pictures were never closed`);
    if (card > 1) complaints.push(`${say}: ${card.toFixed(1)} MB left on the card`);
    if (Math.max(...size) > 1) complaints.push(`${say}: the canvas still is ${size}`);
    if (sound > 150) complaints.push(`${say}: ${sound} MB of sound`);
  }
  await p.close();
}
try {
  const most = Object.keys(films).map((f) => [f, 99]);
  if (all) await Promise.all([0, 1, 2, 3].map((k) => visit("visit " + (k + 1), most.filter((_, i) => i % 4 === k), k % 2 === 0)));
  else await Promise.all([visit("phone", [["best", 3], ["early", 0], ["draft", 2]], true), visit("pc", [["draft", 1], ["best", 6]], false)]);
  assert.deepEqual(complaints, []);
  console.log("nothing left behind");
} finally {
  await browser.close();
}
