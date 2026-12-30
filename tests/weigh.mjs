// What the page weighs, film after film, by the measure a phone goes by: iOS ends a page whose own
// memory and whose pictures on the graphics card come to some two gigabytes. In WebKit, with the
// screen and the picture quality of a phone. Only on a Mac, where the system will say.
// While the films run nothing is swept up on their behalf, since nobody does that on a phone either.
// Only at the very end, to tell what is really held on to from what has not been cleared up yet.
//   npm run build, serve dist, GAME_URL=http://localhost:8080/any/ node tests/weigh.mjs [films]
// WEBKIT=/path/to/pw_run.sh for another WebKit than the one Playwright would like to have.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { webkit } from "playwright";
const url = process.env.GAME_URL ?? "http://localhost:5199/",
  wanted = Number(process.argv.slice(2).find((a) => !a.startsWith("-")) ?? 5),
  jobs = ["script", "house", "moves", "minds", "sound", "finish"],
  crew = ["GOMA", "NONO", "RUSH", "NONO", "PRIMA", "ZEN"],
  reel = (effort) => ({ team: jobs.map((j, i) => [j, crew[i], effort[i]]), closeup: true, shots: 3 }),
  films = { best: reel([0, 0, 2, 0, 1, 0]), draft: reel([0, 0, 0, 0, 0, 0]) };
/** The processes of this browser: one for the page, one for the graphics card. */
const engines = () =>
  execFileSync("ps", ["-axo", "pid=,comm="]).toString().split("\n").filter((l) => /ms-playwright\/webkit.*(WebContent|WebKit\.GPU)/.test(l)).map((l) => l.trim().split(" ")[0]);
const others = new Set(engines()),
  browser = await webkit.launch(process.env.WEBKIT ? { executablePath: process.env.WEBKIT } : {}),
  complaints = [];
function weigh() {
  let sum = 0;
  for (const pid of engines().filter((e) => !others.has(e))) sum += Number(/Footprint: (\d+) B/.exec(execFileSync("footprint", ["-p", pid, "-f", "bytes"]).toString())?.[1] ?? 0);
  return Math.round(sum / 1e6);
}
try {
  const p = await browser.newPage({ viewport: { width: 402, height: 714 }, screen: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true });
  p.on("pageerror", (e) => complaints.push(e.stack));
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && complaints.push(m.text()));
  await p.addInitScript((f) => {
    const ask = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/pointer: coarse/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : ask(q));
    localStorage.setItem("you-are-a-game-engineer", JSON.stringify({ v: 1, opened: true, films: f }));
  }, films);
  await p.goto(url);
  // No handle on the canvas: that alone would keep it, and all that is in it, alive.
  const act = () => p.evaluate(() => document.querySelector("canvas")?.dataset.act),
    tops = [];
  for (let n = 0; n < wanted; n++) {
    const film = ["best", "early", "draft"][n % 3];
    await p.locator(`[data-film="${film}"]`).click();
    await p.locator("dialog .go").first().click();
    await p.waitForFunction(() => !!document.querySelector("canvas.live"), null, { timeout: 90000 });
    let top = 0;
    for (;;) {
      await p.waitForTimeout(film === "early" ? 1200 : 200);
      top = Math.max(top, weigh());
      const now = await act();
      if (!now) break;
      await p.mouse.move(100 + 50 * Math.random(), 200);
      await p.locator(".reins button").first().click();
      await p.waitForFunction((a) => document.querySelector("canvas")?.dataset.act !== a, now, { timeout: 40000 });
    }
    if (await p.locator("canvas").count()) {
      await p.mouse.move(120, 210);
      await p.getByText("一覧へ戻る").click();
    }
    await p.waitForTimeout(1500);
    console.log(`film ${n + 1} (${film}): ${top} MB at most, ${weigh()} MB afterwards`);
    tops.push(top);
  }
  await p.requestGC();
  await p.waitForTimeout(1000);
  const held = weigh();
  console.log(`${held} MB held on to`);
  assert.deepEqual(complaints, []);
  assert(held < 800, `${held} MB held on to after the last film`);
  assert(Math.max(...tops) < 1600, `${Math.max(...tops)} MB is too much for a phone`);
  console.log("light enough");
} finally {
  await browser.close();
}
