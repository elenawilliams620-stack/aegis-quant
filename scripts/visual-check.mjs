import puppeteer from "puppeteer";
import { mkdirSync } from "node:fs";

const OUT = "shots";
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--hide-scrollbars",
  ],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

const logs = [];
page.on("console", (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
page.on("pageerror", (err) => logs.push(`[pageerror] ${err.message}`));

await page.goto("http://localhost:3100", { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 3200));

const audit = await page.evaluate(() => {
  const canvases = Array.from(document.querySelectorAll("canvas")).map((c) => ({
    w: c.width,
    h: c.height,
    cssW: Math.round(c.getBoundingClientRect().width),
    cssH: Math.round(c.getBoundingClientRect().height),
  }));
  const headingOutline = Array.from(
    document.querySelectorAll("h1,h2,h3"),
  ).map((h) => `${h.tagName}: ${h.textContent?.trim().slice(0, 46)}`);
  return {
    title: document.title,
    h1Count: document.querySelectorAll("h1").length,
    landmarks: {
      header: document.querySelectorAll("header").length,
      main: document.querySelectorAll("main").length,
      sections: document.querySelectorAll("section").length,
      footer: document.querySelectorAll("footer").length,
      nav: document.querySelectorAll("nav").length,
    },
    canvases,
    headingOutline,
    creditHref: document.querySelector(".credit a")?.getAttribute("href"),
    creditText: document.querySelector(".credit a")?.textContent?.trim(),
    canvasAriaHidden: document
      .querySelector(".city-stage")
      ?.getAttribute("aria-hidden"),
  };
});

let webglInfo = null;
try {
  webglInfo = await page.evaluate(() => {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return "no webgl2";
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "webgl2 ok";
  });
} catch (e) {
  webglInfo = `probe failed: ${e.message}`;
}

await page.screenshot({ path: `${OUT}/01-hero.png` });

// Scroll through the pinned growth section.
await page.evaluate(() => {
  const el = document.querySelector("#metrics");
  window.scrollTo({ top: el.getBoundingClientRect().height * 0.55 + window.scrollY, behavior: "instant" });
});
await new Promise((r) => setTimeout(r, 1800));
await page.screenshot({ path: `${OUT}/02-growth.png` });

// Insights, with a chart hovered.
await page.evaluate(() => {
  document.querySelector("#insights")?.scrollIntoView({ block: "center", behavior: "instant" });
});
await new Promise((r) => setTimeout(r, 2200));
const card = await page.$(".chart-card");
if (card) {
  const box = await card.boundingBox();
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}
await new Promise((r) => setTimeout(r, 700));
await page.screenshot({ path: `${OUT}/03-insights.png` });

// Security section (city should be a solid block).
await page.evaluate(() => {
  document.querySelector("#security")?.scrollIntoView({ block: "center", behavior: "instant" });
});
await new Promise((r) => setTimeout(r, 1400));
await page.screenshot({ path: `${OUT}/04-security.png` });

// Mobile pass.
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto("http://localhost:3100", { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 3000));
await page.screenshot({ path: `${OUT}/05-mobile.png` });

const mobileAudit = await page.evaluate(() => ({
  canvases: Array.from(document.querySelectorAll("canvas")).map((c) => ({
    w: c.width,
    h: c.height,
  })),
  dpr: window.devicePixelRatio,
  horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  offenders: Array.from(document.querySelectorAll<HTMLElement>("body *"))
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.right > window.innerWidth + 1;
    })
    .slice(0, 8)
    .map((el) => ({
      tag: el.tagName,
      cls: (el.className || "").toString().slice(0, 40),
      right: Math.round(el.getBoundingClientRect().right),
      width: Math.round(el.getBoundingClientRect().width),
    })),
}));

console.log(JSON.stringify({ audit, webglInfo, mobileAudit, logs }, null, 2));

await browser.close();
