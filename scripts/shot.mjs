// Full-page screenshot that also logs page errors.
// Usage: EXE=<chrome-headless-shell> PW=<path to playwright> node scripts/shot.mjs <url> <out.png> [width] [height]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PW || "playwright");
const [url, out, w = "1440", h = "900"] = process.argv.slice(2);
if (!url || !out) throw new Error("usage: shot.mjs <url> <out.png> [width] [height]");
const browser = await chromium.launch({ executablePath: process.env.EXE || undefined });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto(url, { waitUntil: "networkidle" });
// Scroll through so scroll reveals fire, then let them settle.
for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 400) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(120);
}
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(3500);
await page.screenshot({ path: out, fullPage: true });
console.log("saved", out);
await browser.close();
