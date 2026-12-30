// Walks through the real game in a real browser: the control room on three devices, every scene
// of the finished build, the verdict, and what happens when the graphics card gives up. Then a
// team that spends everything it has, and a film with every gag of the corridor in it.
// Then the two teams whose film is stopped: one half-way down the shaft, one before the curtain.
//   npm run dev -- --port 5199 &  node tests/review.mjs [pc|phone|tablet|team|stopped] [--full]
// With --full nothing is skipped and the six minutes run in real time.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const dir = "output/playwright";
await mkdir(dir, { recursive: true });
const only = process.argv.slice(2).find((a) => !a.startsWith("--")),
  full = process.argv.includes("--full");
/** Who has to be asked for what, for the client to get what the client had in mind. */
const best = ["GOMA.0", "NONO.0", "RUSH.2", "NONO.0", "PRIMA.1", "ZEN.0"];
const scenes = ["roof", "cell", "corridor", "hide", "deadend", "shaft", "hall", "cliff", "away"];
const browser = await chromium.launch({ args: ["--use-angle=metal"] });
/** Somebody who has been here before: what a first visit is like is looked after in opening.mjs. */
const visit = async (options) => {
  const p = await browser.newPage(options);
  await p.addInitScript(() => localStorage.getItem("you-are-a-game-engineer") ?? localStorage.setItem("you-are-a-game-engineer", '{"v":1,"opened":true,"films":{}}'));
  return p;
};
/** Everything the page complains about, except the loss of the graphics card, which is asked for below. */
const complaints = (p) => {
  const list = [];
  p.on("pageerror", (e) => list.push(e.stack));
  p.on("response", (r) => r.status() >= 400 && list.push(r.status() + " " + r.url()));
  p.on("console", (m) => m.type() === "error" && !/context lost/i.test(m.text()) && list.push(m.text()));
  return list;
};
try {
  for (const [name, width, height] of [
    ["pc", 1280, 720],
    ["phone", 390, 844],
    ["tablet", 1180, 820],
  ]) {
    if (only && name !== only) continue;
    const p = await visit({ viewport: { width, height }, hasTouch: name !== "pc" });
    const errors = complaints(p);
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
    for (const [j, pick] of best.entries()) {
      assert(await p.locator(".go").isDisabled(), "the job goes out before anybody has been chosen");
      await p.locator(`[data-pick="${pick}"]`).click();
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
    assert(await p.locator(".veil").isVisible(), "nothing covers the screen while the stage is on its way");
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
  if (!only || only === "team") {
    const p = await visit({ viewport: { width: 1280, height: 720 } }),
      errors = complaints(p);
    const url = process.env.GAME_URL ?? "http://localhost:5199/",
      go = () => p.locator(".go").first().click();
    // Always the dearest: the money runs out, and the one who asks for none carries on.
    await p.goto(url);
    await go();
    let spent = false;
    for (let j = 0; j < 6; j++) {
      const open = p.locator("[data-pick]:not([disabled])"),
        prices = await open.evaluateAll((l) => l.map((b) => parseInt(b.textContent)));
      if (prices.length === 1) {
        assert.equal(await open.getAttribute("data-pick"), "WILD.1");
        if (!spent) await p.screenshot({ path: `${dir}/team-spent.jpg`, quality: 84, fullPage: true });
        spent = true;
      }
      await open.nth(prices.indexOf(Math.max(...prices))).click();
      await go();
      while (await p.locator(".log").count()) await go();
    }
    assert(spent, "the dearest team there is stays within the quota");
    await p.getByText("納品準備完了").waitFor();
    // Six of the corridor's gags in one film: none of them may stop it.
    await p.goto(url + "?film=MIX2,POO2,PRIMA2,NONO0,PRIMA1,MORE2");
    await go();
    for (const scene of scenes) {
      await p.waitForFunction((a) => document.querySelector("canvas")?.dataset.act === a, scene, { timeout: 90000 });
      if (scene === "corridor") continue; // from the first board to the last, with everything they do to it
      await p.waitForTimeout(1500);
      await p.mouse.move(200 + 10 * Math.random(), 260);
      await p.locator(".reins button").first().click();
    }
    await p.locator(".verdict figure").waitFor({ timeout: 60000 });
    console.log("team", (await p.locator(".verdict figure span").allTextContents()).join(" / "));
    await p.screenshot({ path: `${dir}/team-result.jpg`, quality: 84, fullPage: true });
    assert.deepEqual(errors, []);
    await p.close();
  }
  if (!only || only === "stopped") {
    // Both at once: each is a page of its own and mostly waits.
    await Promise.all(
      [
        ["curtain", ["MIX.2", "POO.2", "RUSH.0", "GOMA.1", "POO.2", "MORE.0"], ["curtain"], "幕、開かず。"],
        ["halt", ["MIX.2", "POO.1", "RUSH.0", "GOMA.0", "POO.1", "ZEN.0"], [...scenes.slice(0, 6), "sorry"], "姫、落下中に上映中止。"],
      ].map(async ([name, team, programme, title]) => {
        const p = await visit({ viewport: { width: 1180, height: 820 }, hasTouch: true }),
          errors = complaints(p),
          go = () => p.locator(".go").first().click();
        await p.goto(process.env.GAME_URL ?? "http://localhost:5199/");
        await go();
        for (const pick of team) {
          await p.locator(`[data-pick="${pick}"]`).click();
          await go();
          while (await p.locator(".log").count()) await go();
        }
        await go();
        for (const scene of programme) {
          await p.waitForFunction((a) => document.querySelector("canvas")?.dataset.act === a, scene, { timeout: 90000 });
          // The room it stops in, and what is said about it afterwards, are left to run.
          if (["shaft", "sorry", "curtain"].includes(scene)) continue;
          await p.waitForTimeout(1500);
          await p.mouse.move(200 + 10 * Math.random(), 260);
          await p.locator(".reins button").first().click();
        }
        await p.waitForTimeout(12000);
        await p.screenshot({ path: `${dir}/stopped-${name}.jpg`, quality: 84 });
        await p.getByText(title).waitFor({ timeout: 90000 });
        await p.locator(".verdict figure").first().waitFor();
        await p.screenshot({ path: `${dir}/stopped-${name}-result.jpg`, quality: 84, fullPage: true });
        console.log("stopped", name, (await p.locator(".verdict figure span").allTextContents()).join(" / "));
        await p.locator(".go").last().click(); // and once more from the top
        await p.waitForSelector("canvas.live");
        assert.deepEqual(errors, []);
        await p.close();
      }),
    );
  }
} finally {
  await browser.close();
}
