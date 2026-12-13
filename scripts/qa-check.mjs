import puppeteer from "puppeteer";
import { mkdirSync } from "node:fs";

const OUT = "shots/qa";
mkdirSync(OUT, { recursive: true });

const URL = "http://localhost:3100";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--hide-scrollbars",
  ],
});

const report = {};

/* ---------------------------------------------------------------- desktop */
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
page.on("pageerror", (e) => (report.pageError = e.message));
await page.goto(`${URL}?debug`, { waitUntil: "networkidle2" });
await sleep(3000);

report.headerCta = await page.evaluate(() => {
  const a = document.querySelector(".site-nav a.btn--primary");
  if (!a) return null;
  const cs = getComputedStyle(a);
  return {
    color: cs.color,
    background: cs.backgroundColor,
    fontFamily: cs.fontFamily.split(",")[0],
    fontSize: cs.fontSize,
  };
});

/* growth scrub: capture the same viewport at 3 progress points */
const growthBox = await page.evaluate(() => {
  const g = document.querySelector("#metrics");
  const r = g.getBoundingClientRect();
  return {
    top: r.top + window.scrollY,
    height: r.height,
    vh: innerHeight,
    travel: r.height - innerHeight,
  };
});
report.growthBox = growthBox;

for (const [name, p] of [
  ["g0", 0],
  ["g1", 0.55],
  ["g2", 0.92],
]) {
  const y = growthBox.top + growthBox.travel * p;
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await sleep(1600);
  const state = await page.evaluate(() => ({
    y: Math.round(window.scrollY),
    growth: Number(window.__AEGIS_SIGNALS__?.growth.toFixed(3)),
  }));
  report[`growth_${name}`] = state;
  await page.screenshot({ path: `${OUT}/growth-${name}.png` });
}

/* insights without hover, then with hover on card 0 */
await page.evaluate(() =>
  document.querySelector("#insights").scrollIntoView({ block: "center", behavior: "instant" }),
);
await sleep(1800);
await page.screenshot({ path: `${OUT}/insights-idle.png` });

const card = await page.$(".chart-card");
const box = await card.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await sleep(650);
await page.screenshot({ path: `${OUT}/insights-hover.png` });
await page.mouse.move(5, 5);

/* about: particles painted? sample canvas alpha coverage */
await page.evaluate(() =>
  document.querySelector("#about").scrollIntoView({ block: "center", behavior: "instant" }),
);
await sleep(1600);
report.about = await page.evaluate(() => ({
  cityRunning: window.__AEGIS_SIGNALS__?.running,
  streams: document.querySelectorAll("canvas.member-stream").length,
}));
report.particleCanvases = await page.evaluate(() => {
  return Array.from(document.querySelectorAll("canvas.member-stream")).map((c) => {
    const ctx = c.getContext("2d");
    if (!ctx) return { ok: false };
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    let painted = 0;
    for (let i = 3; i < data.length; i += 40) if (data[i] > 8) painted += 1;
    return { w: c.width, h: c.height, paintedSamples: painted };
  });
});
await page.screenshot({ path: `${OUT}/about.png` });

/* security: city should be sealed at 4.0 */
await page.evaluate(() =>
  document.querySelector("#security").scrollIntoView({ block: "center", behavior: "instant" }),
);
await sleep(1600);
report.security = await page.evaluate(() => ({
  signal: Number(window.__AEGIS_SIGNALS__?.security.toFixed(3)),
  active: document.querySelector("#security")?.getAttribute("data-active"),
}));
await page.screenshot({ path: `${OUT}/security.png` });

/* footer: speed should drop to 0.5 */
await page.evaluate(() =>
  document.querySelector(".site-footer").scrollIntoView({ block: "end", behavior: "instant" }),
);
await sleep(1200);
report.footer = await page.evaluate(() => ({
  speed: window.__AEGIS_SIGNALS__?.speed,
  credit: {
    text: document.querySelector(".credit a")?.textContent?.trim(),
    href: document.querySelector(".credit a")?.getAttribute("href"),
    rel: document.querySelector(".credit a")?.getAttribute("rel"),
  },
}));
await page.screenshot({ path: `${OUT}/footer.png` });

/* keyboard order (fresh load, tab from top) */
const kb = await browser.newPage();
await kb.setViewport({ width: 1440, height: 900 });
await kb.goto(URL, { waitUntil: "networkidle2" });
await sleep(2500);
const order = [];
for (let i = 0; i < 14; i += 1) {
  await kb.keyboard.press("Tab");
  order.push(
    await kb.evaluate(() => {
      const el = document.activeElement;
      if (!el) return "none";
      const label =
        el.getAttribute("aria-label") ||
        el.textContent?.trim().replace(/\s+/g, " ").slice(0, 34) ||
        "";
      return `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(" ")[0] : ""} :: ${label}`;
    }),
  );
}
report.keyboardOrder = order;
report.debugLeak = await kb.evaluate(() => typeof window.__AEGIS_SIGNALS__);
report.focusRing = await kb.evaluate(() => {
  const el = document.activeElement;
  if (!el) return null;
  const cs = getComputedStyle(el);
  return { outline: cs.outlineWidth + " " + cs.outlineStyle + " " + cs.outlineColor };
});

/* -------------------------------------------------------- reduced motion */
const rm = await browser.newPage();
await rm.setViewport({ width: 1440, height: 900 });
await rm.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await rm.goto(URL, { waitUntil: "networkidle2" });
await sleep(2200);
report.reducedMotion = await rm.evaluate(() => {
  const words = document.querySelector(".hero-title .word");
  const reveal = document.querySelector("[data-reveal]");
  return {
    wordOpacity: words ? getComputedStyle(words).opacity : null,
    wordAnimation: words ? getComputedStyle(words).animationName : null,
    revealOpacity: reveal ? getComputedStyle(reveal).opacity : null,
    growthHeight: getComputedStyle(document.querySelector("#metrics")).height,
    canvasFrames: document.querySelectorAll(".city-stage canvas").length,
  };
});
await rm.screenshot({ path: `${OUT}/reduced-hero.png` });

/* ----------------------------------------------------------- webgl absent */
const nw = await browser.newPage();
await nw.setViewport({ width: 1440, height: 900 });
await nw.evaluateOnNewDocument(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (String(type).startsWith("webgl")) return null;
    return orig.call(this, type, ...rest);
  };
});
await nw.goto(URL, { waitUntil: "networkidle2" });
await sleep(1500);
report.noWebgl = await nw.evaluate(() => ({
  fallback: Boolean(document.querySelector(".city-fallback")),
  stage: Boolean(document.querySelector(".city-stage")),
  canvasCount: document.querySelectorAll("canvas").length,
  bodyText: document.body.innerText.slice(0, 60),
}));
await nw.screenshot({ path: `${OUT}/no-webgl.png` });

/* --------------------------------------------------------------- mobile */
const mob = await browser.newPage();
await mob.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await mob.goto(URL, { waitUntil: "networkidle2" });
await sleep(2800);
await mob.screenshot({ path: `${OUT}/mobile-hero.png` });
report.mobile = await mob.evaluate(() => {
  const title = document.querySelector(".hero-title");
  const lede = document.querySelector(".hero .lede");
  const rect = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
  return {
    overflow:
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
    title: rect(title),
    lede: rect(lede),
    dpr: window.devicePixelRatio,
    canvas: (() => {
      const c = document.querySelector(".city-stage canvas");
      return c ? { w: c.width, h: c.height } : null;
    })(),
  };
});

await mob.evaluate(() =>
  document.querySelector("#insights").scrollIntoView({ block: "center", behavior: "instant" }),
);
await sleep(1500);
await mob.screenshot({ path: `${OUT}/mobile-insights.png` });

console.log(JSON.stringify(report, null, 2));
await browser.close();
