import puppeteer from "puppeteer";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.evaluateOnNewDocument(() => {
  window.__lcpEntries = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const el = entry.element;
      window.__lcpEntries.push({
        time: Math.round(entry.startTime),
        size: entry.size,
        tag: el ? el.tagName : null,
        cls: el ? String(el.className || "").slice(0, 50) : null,
        text: el?.textContent ? el.textContent.trim().slice(0, 40) : null,
      });
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
});
await page.goto("http://localhost:3100", { waitUntil: "load" });
for (const t of [1000, 2000, 3000, 5000, 8000]) {
  await sleep(t === 1000 ? 1000 : 1000);
  const count = await page.evaluate(() => window.__lcpEntries.length);
  console.log(`t≈${t}ms entries=${count}`);
}
const info = await page.evaluate(() => ({
  entries: window.__lcpEntries,
  paints: performance.getEntriesByType("paint").map((p) => [p.name, Math.round(p.startTime)]),
  nav: Math.round(performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd ?? 0),
  fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
}));
console.log(JSON.stringify(info, null, 2));
await browser.close();
