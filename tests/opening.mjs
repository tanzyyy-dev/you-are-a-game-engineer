// The first visit in a real browser, with the clocks running fast: switched on, the monologue, the client's
// current version from start to end, on to work, a hurried delivery, the film on the front page and
// back into it. Beside it: a browser that keeps nothing, and a graphics card lost in the opening.
//   npm run dev -- --port 5199 &  node tests/opening.mjs
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const dir = "output/playwright",
  url = process.env.GAME_URL ?? "http://localhost:5199/",
  KEY = "you-are-a-game-engineer";
await mkdir(dir, { recursive: true });
// As strict about sound as any browser is with a page it has never seen.
const browser = await chromium.launch({ args: ["--use-angle=metal", "--autoplay-policy=user-gesture-required"] });
/** Eight times the film's speed, six times everybody else's. */
const fast = () => {
  const frame = requestAnimationFrame,
    timer = setTimeout;
  window.requestAnimationFrame = (fn) => frame((ts) => fn(ts * 8));
  window.setTimeout = (fn, ms = 0, ...a) => timer(fn, ms / 6, ...a);
};
async function visit(options, ...before) {
  const p = await browser.newPage(options),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.stack));
  p.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
  p.on("console", (m) => m.type() === "error" && !/context lost/i.test(m.text()) && errors.push(m.text()));
  for (const s of [{ path: "tests/tap.js" }, fast, ...before]) await p.addInitScript(s);
  await p.goto(url);
  // Off, until somebody switches it on.
  await p.locator(".launch").waitFor();
  assert.equal(await p.locator(".go").count(), 1);
  assert.equal(await p.locator(".go").textContent(), "起動する→");
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the first screen scrolls sideways");
  const go = () => p.locator(".go").first().click(),
    thought = (text) => p.waitForFunction((t) => document.querySelector(".thought p")?.getAttribute("aria-label") === t, text, { timeout: 30000 }),
    memory = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY),
    shelf = () => p.locator(".shelf h2 small").textContent();
  return { p, errors, go, thought, memory, shelf };
}
/** Everybody at Low, and what they hand in. */
async function hurry({ p, go }) {
  for (let j = 0; j < 6; j++) {
    await p.locator('[data-pick$=".0"]').first().click();
    await go();
    while (await p.locator(".log").count()) await go();
  }
  await go();
  await p.waitForSelector("canvas.live", { timeout: 40000 });
  assert.equal(await p.locator("main > canvas").getAttribute("data-act"), "hasty.roof");
}
const lost = (p) => p.locator("main > canvas").evaluate((c) => c.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());

const visits = {
  async first() {
    const v = await visit({ viewport: { width: 1180, height: 820 }, hasTouch: true }),
      { p, go } = v;
    assert.equal(await p.locator(".shelf").count(), 0, "the shelf gives the opening away");
    await go();
    for (const t of ["私は優秀なAI。", "依頼人が送ってきた現行のゲームの作り直しが今回のミッションだ。", "まずは現行をみてみる。"]) {
      await p.evaluate(() => (window.peak = 0));
      await v.thought(t);
      await p.waitForFunction(() => window.peak > 0.2, null, { timeout: 3000 }); // and it is heard
    }
    await p.waitForSelector("canvas.live", { timeout: 40000 });
    assert.equal(await v.memory(), null, "the opening counts as seen before it is");
    await p.waitForSelector("#end.on", { state: "attached", timeout: 60000 });
    assert.match(await p.locator("#end").textContent(), /月下の二人/);
    for (const t of ["これは作り直しがいがある。", "ユーザーは、とにかくクオリティが高く、面白いゲームにと言っている。", "腕の見せどころだ。", "さあ、作業に取り掛かろう。"]) await v.thought(t);
    await p.locator(".meter").waitFor({ timeout: 20000 });
    assert.deepEqual(await v.memory(), { v: 1, opened: true, films: {} });
    // From now on there is a shelf, with one film on it, and it is straight to work.
    await p.reload();
    assert.equal(await v.shelf(), "1 / 15");
    assert.deepEqual(await p.locator("[data-film]").evaluateAll((l) => l.map((b) => b.dataset.film)), ["early"]);
    await go();
    await p.locator(".meter").waitFor({ timeout: 1000 });
    await hurry(v);
    // The whole of it is seen to in pairs.mjs; here, the way from room to room and the last one.
    for (const scene of ["roof", "cell", "corridor", "hall", "cliff"]) {
      await p.waitForFunction((a) => document.querySelector("canvas")?.dataset.act === a, "hasty." + scene, { timeout: 20000 });
      if (scene === "cliff") break;
      await p.waitForTimeout(400);
      await p.mouse.move(200 + 90 * Math.random(), 300);
      await p.getByText("次の間へ").click();
    }
    await p.getByText("全試験　合格").waitFor({ timeout: 40000 });
    await p.getByText("ムービーを解放").waitFor();
    await p.screenshot({ path: `${dir}/hurried-result.jpg`, quality: 84, fullPage: true });
    await go();
    assert.equal(await v.shelf(), "2 / 15");
    await p.reload();
    assert.equal(await v.shelf(), "2 / 15");
    assert.match(await p.locator('[data-film="draft"] img').getAttribute("src"), /^data:image\/jpeg/);
    await p.locator('[data-film="draft"]').click();
    assert.match(await p.locator("dialog").textContent(), /五つ以上を、Effort Low/);
    assert.equal(await p.locator("dialog tr").count(), 6);
    await p.screenshot({ path: `${dir}/shelf.jpg`, quality: 84 });
    await p.locator("dialog .go").first().click();
    await p.waitForSelector("canvas.live", { timeout: 40000 });
    await p.mouse.move(300, 300);
    await p.getByText("一覧へ戻る").click();
    assert.equal(await p.evaluate(() => document.activeElement.dataset.film), "draft");
    // Thinking better of it changes nothing; going through with it changes everything.
    await p.locator(".forget").click();
    assert.match(await p.locator("dialog").textContent(), /解放したムービー 1 本/);
    await p.screenshot({ path: `${dir}/forget.jpg`, quality: 84 });
    await p.getByText("やめる").click();
    assert.equal(await v.shelf(), "2 / 15");
    await p.locator(".forget").click();
    await p.getByText("消して、最初からにする").last().click();
    assert.equal(await p.locator(".shelf").count(), 0);
    assert.equal(await v.memory(), null);
    await p.locator(".launch").waitFor();
    await go();
    await v.thought("私は優秀なAI。");
    return v;
  },
  /** Nothing may be stored; on a phone; and in a hurry. */
  async forgetful() {
    const v = await visit({ viewport: { width: 390, height: 844 }, hasTouch: true }, () => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("denied", "SecurityError"); } })),
      { p, go } = v;
    await go();
    await v.thought("私は優秀なAI。");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the opening scrolls sideways");
    await p.getByText("作業に取り掛かる").click();
    await p.locator(".meter").waitFor({ timeout: 2000 });
    await hurry(v);
    await p.mouse.move(100, 300);
    await p.getByText("評価へ進む").click();
    await p.getByText("全試験　合格").waitFor();
    await go();
    assert.equal(await v.shelf(), "2 / 15");
    await go();
    await p.locator(".meter").waitFor({ timeout: 1000 });
    return v;
  },
  /** The client's version will not run here. That is no reason not to make a better one. */
  async broken() {
    const v = await visit({ viewport: { width: 1280, height: 720 } }),
      { p, go } = v;
    await go();
    await p.waitForSelector("canvas.live", { timeout: 60000 });
    await lost(p);
    await v.thought("これは作り直しがいがある。");
    await p.locator(".meter").waitFor({ timeout: 20000 });
    // From the shelf it says so, and stays there.
    await p.reload();
    await p.locator('[data-film="early"]').click();
    await p.locator("dialog .go").first().click();
    await p.waitForSelector("canvas.live", { timeout: 40000 });
    await lost(p);
    await p.getByText("途中で描画が止まりました").waitFor({ timeout: 5000 });
    return v;
  },
};
try {
  await Promise.all(
    Object.entries(visits).map(async ([name, visit]) => {
      const from = Date.now(),
        { p, errors } = await visit();
      assert.deepEqual(errors, [], name);
      await p.close();
      console.log(name, ((Date.now() - from) / 1000).toFixed(0) + " s");
    }),
  );
} finally {
  await browser.close();
}
