// Walks through the real game in a real browser: the control room on three devices, every scene
// of the finished build, the verdict, and what happens when the graphics card gives up.
//   npm run dev -- --port 5199 &  node tests/review.mjs [pc|phone|tablet] [--full]
// With --full nothing is skipped and the six minutes run in real time.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const dir = "output/playwright";
await mkdir(dir, { recursive: true });
const only = process.argv.slice(2).find((a) => !a.startsWith("--")),
  full = process.argv.includes("--full");
const scenes = ["roof", "cell", "corridor", "hide", "deadend", "shaft", "hall", "cliff", "away"];
const browser = await chromium.launch({ args: ["--use-angle=metal"] });
try {
  for (const [name, width, height] of [
    ["pc", 1280, 720],
    ["phone", 390, 844],
    ["tablet", 1180, 820],
  ]) {
    if (only && name !== only) continue;
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: name !== "pc" });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.stack));
    p.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
    const snap = async (key, fullPage = true) => {
      await p.screenshot({ path: `${dir}/${name}-${key}.jpg`, quality: 84, fullPage });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), key + " scrolls sideways");
    };
    await p.addInitScript({ path: "tests/tap.js" });
    await p.goto(process.env.GAME_URL ?? "http://localhost:5199/");
    await p.locator("#sound").click();
    assert.equal(await p.locator("#sound").getAttribute("aria-pressed"), "false");
    await p.locator("#sound").click();
    const go = () => p.locator(".go").first().click();
    await snap("title");
    await go();
    await snap("job");
    if (name === "phone") await p.locator('[data-m="3"]').click();
    if (name === "tablet") await p.locator('[data-m="2"]').click();
    if (name === "pc") await p.locator('[data-e="2"]').click();
    for (let j = 0; j < 4; j++) {
      // The quota is spent by now: only the free model is left to ask.
      if (j === 3 && name === "pc") assert.equal(await p.locator("button.row").count(), 1);
      if (name === "tablet" && j === 1) {
        await p.locator('[data-m="1"]').click();
        await p.locator('[data-e="0"]').click();
      }
      if (name === "tablet" && j === 2) await p.locator('[data-e="1"]').click();
      await go();
      if (name === "pc" && j === 0) {
        await p.waitForTimeout(1850);
        await snap("log");
        await p.getByText("成果を取り込む").waitFor();
        await snap("report");
      }
      while (await p.locator(".log").count()) await go();
    }
    await snap("ready");
    await go();
    await p.waitForSelector("canvas.live", { timeout: 40000 });
    await p.evaluate(() => (window.peak = 0));
    const started = Date.now(),
      seen = [];
    const act = () => p.locator("main > canvas").getAttribute("data-act");
    for (const scene of scenes) {
      await p.waitForFunction((a) => document.querySelector("canvas")?.dataset.act === a, scene, { timeout: full ? 90000 : 30000 });
      seen.push(scene);
      await p.waitForTimeout(full ? 6000 : 3200);
      assert.equal(await p.locator(".hud .doors").evaluate((e) => e.parentElement.classList.contains("shut")), false, scene + " stays behind closed doors");
      await snap("scene-" + scene, false);
      if (scene === "corridor") {
        // Sound switched off and on again in the middle of a scene comes back.
        await p.mouse.move(300, 300);
        await p.locator("#sound").click();
        const before = await p.evaluate(() => window.cues);
        await p.locator("#sound").click();
        await p.waitForFunction((n) => window.cues > n, before, { timeout: 5000 });
      }
      if (!full) {
        await p.mouse.move(200 + 10 * Math.random(), 260);
        await p.locator(".reins button").first().click();
      }
    }
    assert.deepEqual(seen, scenes);
    await p.getByText(/BEST END/).waitFor({ timeout: 60000 });
    const heard = await p.evaluate(() => ({ peak: window.peak, cues: window.cues }));
    console.log(name, ((Date.now() - started) / 1000).toFixed(1) + " s", "loudest sample", heard.peak.toFixed(2), "music and ambience started", heard.cues);
    assert(heard.cues > 8 && heard.peak > 0.01 && heard.peak <= 1);
    // Seen from start to end, the film leaves five of its own pictures on the verdict.
    if (full) assert.deepEqual((await p.locator(".verdict figure span").allTextContents()).sort(), ["竹槍", "回転扉", "鬼面", "大蝦蟇", "月夜"].sort());
    await snap("result");

    // Again, and this time the graphics card is taken away in the middle.
    await p.locator(".go").last().click();
    await p.waitForSelector("canvas.live");
    await p.waitForTimeout(600);
    assert.equal(await act(), "roof");
    await p.locator("main > canvas").evaluate((c) => c.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await p.getByText("上映中断").waitFor();
    await go();
    await go();
    assert.equal(await p.locator("progress").getAttribute("value"), "0");
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
