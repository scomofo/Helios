import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.argv[2];
if (!base) throw new Error("Pass the running application's base URL.");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  // Read the actual projected Earth label as the canvas paints it.
  await page.addInitScript(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...args) {
      if (text === "EARTH") window.earthLabel = { x, y };
      return fillText.call(this, text, x, y, ...args);
    };
  });
  await page.goto(base);
  await page.getByRole("button", { name: "Resume simulation" }).waitFor();
  await page.getByRole("button", { name: "Perturb", exact: true }).click();
  await page.waitForFunction(() => window.earthLabel);
  const before = await page.evaluate(() => window.earthLabel);
  await page.locator("canvas").dispatchEvent("wheel", { deltaY: -800 });
  await page.waitForFunction(({ x, y }) =>
    Math.hypot(window.earthLabel.x - x, window.earthLabel.y - y) > 8, before);
  assert.equal(await page.getByRole("button", { name: "Resume simulation" }).count(), 1);
} finally {
  await browser.close();
}
