// How fast a film plays, by the clock on the wall: the first room of a hurried delivery and the
// client's current version at one, one and a half and two times the speed, with what comes out of
// the speakers. Then the control itself, on three devices.
//   npm run dev -- --port 5199 &  node tests/speed.mjs
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const dir = "output/playwright",
  url = process.env.GAME_URL ?? "http://localhost:5199/";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=metal"] });
const complaints = [];
async function visit(name, width, height, films = {}) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: name !== "pc" });
  p.on("pageerror", (e) => complaints.push(name + " " + e.stack));
  p.on("response", (r) => r.status() >= 400 && complaints.push(r.status() + " " + r.url()));
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && complaints.push(name + " " + m.text()));
  await p.addInitScript({ path: "tests/tap.js" });
  await p.addInitScript((f) => localStorage.getItem("you-are-a-game-engineer") ?? localStorage.setItem("you-are-a-game-engineer", JSON.stringify({ v: 1, opened: true, films: f })), films);
  // When each room began, and at what rate every sound was started.
  await p.addInitScript(() => {
    window.acts = {};
    window.rates = [];
    const look = () => {
      const c = document.querySelector("canvas.live"),
        a = c?.dataset.act ?? (c && "early");
      if (a) window.acts[a] ??= performance.now();
      if (document.querySelector("#sub")?.textContent) window.acts.word ??= performance.now();
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.rates.push(this.playbackRate.value);
      return start.apply(this, a);
    };
  });
  await p.goto(url);
  return p;
}
const jobs = ["script", "house", "moves", "minds", "sound", "finish"],
  draft = { draft: { team: ["GOMA", "NONO", "RUSH", "NONO", "PRIMA", "ZEN"].map((w, i) => [jobs[i], w, 0]), closeup: true, shots: 3 } };
async function open(p, film) {
  await p.locator(`[data-film="${film}"]`).click();
  await p.locator("dialog .go").first().click();
  await p.waitForSelector("canvas.live", { timeout: 60000 });
}
async function set(p, label) {
  await p.mouse.move(200 + 90 * Math.random(), 200);
  await p.locator(".pace button", { hasText: new RegExp(`^${label}$`) }).click();
  assert.equal(await p.locator('.pace [aria-pressed="true"]').textContent(), label);
}
const times = {};
try {
  // The clocks only need a steady twenty pictures a second.
  const run = async (label, film, from, to) => {
    const p = await visit("pc", 960, 540, draft);
    if (label !== "1倍") {
      // Chosen in one film, it holds for the next.
      await open(p, "early");
      await set(p, label);
      await p.getByText("一覧へ戻る").click();
      await p.evaluate(() => (window.acts = {}));
    }
    await open(p, film);
    assert.equal(await p.locator('.pace [aria-pressed="true"]').textContent(), label);
    await p.waitForFunction((a) => window.acts[a], to, { timeout: 90000 });
    const [t, peak, rates] = await p.evaluate(([a, b]) => [(window.acts[b] - window.acts[a]) / 1000, window.peak, window.rates], [from, to]);
    times[film + label] = t;
    assert(peak > 0.05 && peak <= 1, `${film} ${label} peaks at ${peak}`);
    assert(Math.max(...rates) >= parseFloat(label), "nothing was started any faster");
    console.log(film, label, t.toFixed(2) + " s", "loudest", peak.toFixed(2));
    await p.close();
  };
  await Promise.all([
    ...["1倍", "1.5倍", "2倍"].map((l) => run(l, "draft", "hasty.roof", "hasty.cell")),
    // Up to the first word anybody says.
    ...["1倍", "2倍"].map((l) => run(l, "early", "early", "word")),
  ]);
  for (const [l, k] of [["1.5倍", 1.5], ["2倍", 2]]) {
    const is = times["draft1倍"] / times["draft" + l];
    assert(Math.abs(is / k - 1) < 0.05, `${l} is really ${is.toFixed(2)}`);
  }
  const is = times["early1倍"] / times["early2倍"];
  assert(Math.abs(is / 2 - 1) < 0.05, `the client's version runs at ${is.toFixed(2)}`);

  const devices = [["pc", 1280, 720], ["phone", 390, 844], ["tablet", 1180, 820], ["upright", 820, 1180], ["small", 844, 390]];
  await Promise.all(devices.map(async ([name, width, height]) => {
    const p = await visit(name, width, height, draft);
    for (const film of ["draft", "early"]) {
      await open(p, film);
      await p.waitForTimeout(1500);
      await set(p, film === "draft" ? "2倍" : "1.5倍");
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${dir}/speed-${name}-${film}.jpg`, quality: 84 });
      const boxes = await p.locator(".reins button, #sound").evaluateAll((l) => l.map((b) => b.getBoundingClientRect().toJSON()));
      for (const [i, a] of boxes.entries()) {
        assert(a.left >= 0 && a.right <= width && a.bottom <= height && a.height >= 28, `${name}: a button is off the screen or too small`);
        for (const b of boxes.slice(i + 1)) assert(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1, `${name}: two buttons on top of each other`);
      }
      if (film === "early") {
        // What is said stays readable while the buttons are there.
        await p.waitForFunction(() => document.querySelector("#sub").textContent, null, { timeout: 20000 });
        await p.mouse.move(240, 220);
        await p.waitForFunction(() => document.querySelector(".reins.on"));
        const [said, top] = await p.evaluate(() => {
          const r = document.createRange();
          r.selectNodeContents(document.querySelector("#sub"));
          return [r.getBoundingClientRect().bottom, document.querySelector(".pace").getBoundingClientRect().top];
        });
        assert(said <= top, `${name}: the buttons cover what is being said`);
      }
      // Having been clicked is no reason to stay.
      await p.waitForFunction(() => !document.querySelector(".reins").matches(".on, :focus-within"), null, { timeout: 5000 });
      if (film === "draft") {
        // Sound switched off and on again at this speed, and back to the usual one.
        await p.mouse.move(300, 300);
        await p.locator("#sound").click();
        await p.locator("#sound").click();
        await p.evaluate(() => (window.peak = 0));
        await p.waitForFunction(() => window.peak > 0.02, null, { timeout: 8000 });
        await set(p, "1倍");
      }
      await p.mouse.move(320, 300);
      await p.locator(".reins > button").last().click();
      await p.locator(".shelf").waitFor();
    }
    await p.close();
  }));
  assert.deepEqual(complaints, []);
} finally {
  await browser.close();
}
