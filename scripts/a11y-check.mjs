import puppeteer from "puppeteer";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const OUT = "shots/a11y";
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL = "http://localhost:3100";

const browser = await puppeteer.launch({
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
});

async function audit(name, viewport, opts = {}) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  if (opts.reducedMotion) {
    await page.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
  }
  await page.evaluateOnNewDocument(() => {
    window.__cls = 0;
    window.__lcp = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) window.__lcp = last.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });

  await page.goto(`${URL}${opts.query ?? ""}`, { waitUntil: "networkidle2" });
  await sleep(2500);

  // Walk the page so lazy sections mount and every reveal settles.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += viewport.height * 0.8) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await sleep(160);
  }
  await sleep(800);

  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => {
    const r = await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
    });
    return {
      violations: r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 4).map((n) => ({
          target: n.target,
          summary: n.failureSummary?.split("\n").slice(0, 2).join(" "),
        })),
      })),
      passes: r.passes.length,
      incomplete: r.incomplete.map((v) => v.id),
    };
  });

  const metrics = await page.evaluate(() => ({
    cls: Number(window.__cls.toFixed(4)),
    lcp: Math.round(window.__lcp),
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  await page.close();
  return { name, metrics, axe: result };
}

const desktop = await audit("desktop", { width: 1440, height: 900 });
const mobile = await audit("mobile", { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const reduced = await audit("reduced", { width: 1440, height: 900, deviceScaleFactor: 1 }, { reducedMotion: true });

console.log(JSON.stringify({ desktop, mobile, reduced }, null, 2));
await browser.close();
