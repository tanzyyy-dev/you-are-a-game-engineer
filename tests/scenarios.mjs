// The hurried build's other endings. Intercepts the dev server in this browser only; players
// get no such switches.  npm run dev -- --port 5199 &  node tests/scenarios.mjs [--dom-only]
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("output/playwright", { recursive: true });
const domOnly = process.argv.includes("--dom-only");
const browser = await chromium.launch({
  args: domOnly ? ["--disable-gpu"] : ["--use-angle=metal"],
});
try {
  for (const [label, config, expected] of [
    ["sealed", { secret: false }, "脱出経路"],
    ["steel", { gateOpen: true, reach: 4 }, "罠で負傷"],
    ["sentry", { guardSpeed: 4 }, "脱出経路"],
    ["direct", { gateOpen: true }, "試作 END"],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 730, height: 470 },
    });
    await page.route("**/src/early/show.ts*", async (route) => {
      const response = await route.fetch();
      let src = await response.text();
      // Keep navigation, simulation, camera and result evaluation live on a busy GPU.
      if (domOnly) src = src.replace(/lens\.render\([^;]*;/g, "");
      assert(src.includes("new World(premiere)"));
      await route.fulfill({
        response,
        body: src.replace(
          /new World\(premiere\)/,
          "new World(" + JSON.stringify({ hearing: 5.4, ...config }) + ")",
        ),
      });
    });
    await page.addInitScript(() => {
      const frame = requestAnimationFrame;
      window.requestAnimationFrame = (fn) => frame((ts) => fn(ts * 8));
    });
    await page.goto(process.env.GAME_URL ?? "http://localhost:5199/");
    await page.locator("#sound").click();
    const go = () => page.locator(".go").first().click();
    await go();
    for (let j = 0; j < 6; j++) {
      // Hurry everyone and this is what they hand in.
      await page.locator('[data-pick$=".0"]').first().click();
      await go();
      while (await page.locator(".log").count()) await go();
    }
    await go();
    await page
      .getByText(expected, { exact: false })
      .waitFor({ timeout: 40000 });
    await page
      .getByText(label === "direct" ? "試作 END" : "GAME OVER", {
        exact: false,
      })
      .waitFor();
    await page.screenshot({ path: "output/playwright/" + label + ".jpg" });
    console.log(label, expected);
    await page.close();
  }
} finally {
  await browser.close();
}
