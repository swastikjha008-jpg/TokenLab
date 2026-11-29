/**
 * Regenerates the images in /screenshots against a running TokenLab server.
 *
 *   pnpm dev                                   # or: pnpm build && pnpm start
 *   npx -y playwright install chromium         # once
 *   BASE_URL=http://localhost:3000 node scripts/capture-screenshots.mjs
 *
 * Playwright is intentionally NOT a project dependency; the script loads it on demand.
 */
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright not found. Run: npm i -g playwright  (or: npx -y playwright install chromium)");
  process.exit(1);
}

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OUT = process.env.OUT_DIR ?? "screenshots";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const settle = (page, ms = 1800) => page.waitForTimeout(ms);

async function scrollThrough(page) {
  // Trigger scroll-reveal animations before capturing.
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
}

async function section(page, locator, name, pad = 0) {
  const el = page.locator(locator).first();
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  // The sticky site header would overlap element captures.
  await page.addStyleTag({ content: "header.fixed, header.sticky { visibility: hidden !important; }" });
  await el.screenshot({ path: `${OUT}/${name}.png`, animations: "disabled" });
  console.log("✓", name);
  void pad;
}

/* ---------- Desktop ---------- */
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await desktop.newPage();

await page.goto(BASE, { waitUntil: "networkidle" });
await settle(page, 3000);
await page.screenshot({ path: `${OUT}/01-landing-hero.png` });
console.log("✓ 01-landing-hero");
await scrollThrough(page);
await section(page, 'section[aria-labelledby="preview-title"]', "02-landing-product-preview");
await section(page, "#features", "03-landing-features");
await section(page, "#how-it-works", "04-landing-how-it-works");

await page.goto(`${BASE}/playground`, { waitUntil: "networkidle" });
await settle(page, 3000);
await page.screenshot({ path: `${OUT}/05-playground.png` });
console.log("✓ 05-playground");
await page.screenshot({ path: `${OUT}/06-playground-full.png`, fullPage: true });
console.log("✓ 06-playground-full");

const card = (title) => `section:has(h2:text-is("${title}"))`;
await section(page, card("Model Comparison"), "07-model-comparison");
await section(page, card("Estimated Cost"), "08-cost-estimator");
await section(page, card("Context Window"), "09-context-window");
await section(page, card("Prompt Insights"), "10-prompt-insights");

await page.evaluate(() => window.scrollTo(0, 0));
await page.addStyleTag({ content: "header.fixed, header.sticky { visibility: visible !important; }" });
await page.locator('header button[aria-haspopup="listbox"]').click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/11-model-selector.png` });
console.log("✓ 11-model-selector");
await page.keyboard.type("claude");
await page.waitForTimeout(300);
await page.keyboard.press("Enter");
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/12-playground-estimated-tokenizer.png` });
console.log("✓ 12-playground-estimated-tokenizer");
await desktop.close();

/* ---------- Mobile ---------- */
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const m = await mobile.newPage();
await m.goto(BASE, { waitUntil: "networkidle" });
await settle(m, 3000);
await m.screenshot({ path: `${OUT}/13-mobile-landing.png` });
await m.goto(`${BASE}/playground`, { waitUntil: "networkidle" });
await settle(m, 3000);
await m.screenshot({ path: `${OUT}/14-mobile-playground.png` });
await m.screenshot({ path: `${OUT}/15-mobile-playground-full.png`, fullPage: true });
console.log("✓ mobile");
await mobile.close();

await browser.close();
console.log(`Saved to ${OUT}/`);
