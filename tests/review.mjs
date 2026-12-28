import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const dir = "output/playwright";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=metal"] });
try {
  for (const [name, width, height] of [
    ["pc", 1120, 704],
    ["phone", 390, 844],
    ["tablet", 820, 1100],
  ]) {
    if (process.argv[2] && name !== process.argv[2]) continue;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: name !== "pc",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    const snap = async (key) => {
      await p.screenshot({
        path: dir + "/" + name + key + ".jpg",
        quality: 84,
        fullPage: true,
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    await p.addInitScript({ path: "tests/tap.js" });
    await p.goto("http://localhost:5183/");
    await p.locator("#sound").click();
    assert.equal(
      await p.locator("#sound").getAttribute("aria-pressed"),
      "false",
    );
    await p.locator("#sound").click();
    const go = () => p.locator(".go").first().click();
    await snap("title");
    await go();
    await snap("job");
    if (name === "phone") await p.locator('[data-m="3"]').click();
    if (name === "tablet") await p.locator('[data-m="2"]').click();
    if (name === "pc") await p.locator('[data-e="2"]').click();
    for (let j = 0; j < 4; j++) {
      if (j === 3 && name === "pc")
        assert.equal(await p.locator("button.row").count(), 1);
      if (name === "tablet" && j === 1) {
        await p.locator('[data-m="1"]').click();
        await p.locator('[data-e="0"]').click();
      }
      await go();
      if (name === "pc" && j === 0) {
        await p.waitForTimeout(1850);
        await snap("log");
        await p.getByText("成果を取り込む").waitFor();
        await snap("report");
      }
      if (j === 2) {
        await go();
        await snap("directive");
        if (name === "tablet")
          await p.getByText("刃を追う", { exact: true }).click();
      }
      while (await p.locator(".log").count()) await go();
    }
    await p
      .getByText(
        name === "tablet"
          ? /撮影指示　刃を追う/
          : /撮影指示　忍の踏み込みに寄る/,
      )
      .waitFor();
    await snap("ready");
    await go();
    await p.waitForSelector("canvas.live", { timeout: 15000 });
    await p.evaluate(() => (window.peak = 0));
    const base = Date.now();
    const lines = new Set();
    // One frame from every scene, timed from the first visible picture.
    for (const s of [
      3, 7.5, 9.8, 11.4, 13, 16, 19.4, 22, 26.5, 31, 35.5, 37.5, 38.6, 41.2,
      44.5, 47.5, 52, 55, 58, 61, 66, 69, 77, 80, 84, 88, 94,
    ]) {
      await p.waitForTimeout(Math.max(0, base + s * 1000 - Date.now()));
      await snap(String(s).padStart(4, "0"));
      lines.add(await p.locator("#sub").textContent());
      if (s === 22 && name === "tablet") {
        await p.locator("#sound").click();
        const before = await p.evaluate(() => window.cues);
        await p.locator("#sound").click();
        await p.waitForFunction((n) => window.cues > n, before, { timeout: 4000 });
      }
      if (s === 94) assert.match(await p.locator("#end").textContent(), /月下の二人/);
    }
    for (const said of [/お迎えに/, /お怪我/, /あなたが/, /ありがとう/, /帰りましょう/])
      assert([...lines].some((l) => said.test(l)), String(said));
    await p.getByText(/BEST END/).waitFor();
    const peak = await p.evaluate(() => window.peak);
    console.log(name, Date.now() - base, "sampled audio peak", peak);
    assert((await p.evaluate(() => window.cues)) > 8);
    assert(peak > 0.01 && peak < 1);
    await snap("result");
    await p.locator(".go").last().click();
    await p.waitForSelector("canvas.live");
    await p.waitForTimeout(600);
    await p
      .locator("main > canvas")
      .evaluate((c) =>
        c.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(),
      );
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
