// Layout checks on the built site, in a real browser (centred-column layout,
// docs/superpowers/specs/2026-12-19-centered-layout-design.md). Serves dist/ with `astro preview`
// and measures what scripts/check-dist.mjs cannot read from the HTML: the hero line on one line,
// its edges on the column's edges, no sideways scroll on phones, anchors below the fixed navbar.
// Needs Chrome (CHROME_PATH or the system install).
//
//   node scripts/check-layout.mjs

import { readFileSync, readdirSync } from "node:fs";
import puppeteer from "puppeteer-core";
import { startPreview } from "./preview.mjs";

const TOL = 2; // px
const HOMES = ["/", "/en/"];
const published = JSON.parse(readFileSync(new URL("./published.json", import.meta.url), "utf8"));
const firstPost = readdirSync(new URL("../src/content/blog/", import.meta.url))
  .filter((f) => /\.mdx?$/.test(f))
  .sort()[0]
  .replace(/\.mdx?$/, "");
const PHONE_PAGES = [
  "/",
  "/en/",
  "/experiences/",
  "/en/experiences/",
  "/products/",
  "/blog/",
  `/blog/${firstPost}/`,
  `/realisations/${published[0]}/`,
  `/en/work/${published[0]}/`,
  "/mentions-legales/",
];

async function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const { Launcher } = await import("chrome-launcher");
  const found = Launcher.getFirstInstallation();
  if (!found) throw new Error("no Chrome found: set CHROME_PATH");
  return found;
}

const failures = [];
const groups = new Map(); // group -> ok
function check(group, where, ok, detail) {
  if (!groups.has(group)) groups.set(group, true);
  if (ok) return;
  groups.set(group, false);
  failures.push(`${group} ${where}: ${detail}`);
}

// Runs in the page: the hero line's box, its line count, and the edges it must meet.
function measureHero() {
  const box = (el) => {
    const r = el?.getBoundingClientRect();
    return r && { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  };
  const h1 = document.querySelector("#hero h1");
  if (!h1) return { error: "no #hero h1" };
  const range = document.createRange();
  range.selectNodeContents(h1);
  const rects = [...range.getClientRects()].filter((r) => r.width > 0);
  const lines = new Set(rects.map((r) => Math.round(r.top))).size;
  const text = { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)) };
  const content = (el) => {
    if (!el) return undefined;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
  };
  const cols = [...document.querySelectorAll("main .page-col")];
  const heroCol = cols.find((c) => c.contains(h1));
  const nextCol = cols.find((c) => !c.contains(h1) && !h1.closest("#hero").contains(c));
  return {
    lines,
    text,
    logo: box(document.querySelector("[data-nav-logo]")),
    lang: box(document.querySelector("[data-lang-switch]")),
    heroCol: content(heroCol),
    nextCol: content(nextCol),
    terms: [...document.querySelectorAll("[data-hero-term]")].map(
      (t) => new Set([...t.getClientRects()].map((r) => Math.round(r.top))).size,
    ),
  };
}

const near = (a, b) => a !== undefined && b !== undefined && Math.abs(a - b) <= TOL;
const px = (n) => (n === undefined ? "none" : n.toFixed(1));

let stop = () => {};
let browser;
try {
  const preview = await startPreview();
  stop = preview.stop;
  const { base } = preview;
  browser = await puppeteer.launch({
    executablePath: await chromePath(),
    headless: true,
    args: process.env.CI ? ["--no-sandbox"] : [],
  });

  // Every page goes through here. Requests to any other host are aborted: the pages load the
  // production analytics script, and a check must not send page views. `blockFonts` also aborts
  // the web fonts; `css` is injected as soon as <head> exists, before the page's own scripts run.
  async function open(path, width, { height = 900, blockFonts = false, css = "" } = {}) {
    const page = await browser.newPage();
    await page.setViewport({ width, height });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.setRequestInterception(true);
    page.on("request", (r) => {
      const local = r.url().startsWith(base) || r.url().startsWith("data:");
      if (!local || (blockFonts && /\.woff2?(\?|$)/.test(r.url()))) r.abort();
      else r.continue();
    });
    page.on("requestfinished", (r) => {
      if (!r.url().startsWith(base) && !r.url().startsWith("data:")) check("local-only", path, false, `request to ${r.url()} went out`);
    });
    if (css)
      await page.evaluateOnNewDocument((text) => {
        new MutationObserver((_, observer) => {
          if (!document.head) return;
          observer.disconnect();
          document.head.appendChild(Object.assign(document.createElement("style"), { textContent: text }));
        }).observe(document, { childList: true, subtree: true });
      }, css);
    await page.goto(base + path, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  groups.set("local-only", true);

  // hero: one line, edges on the column's edges
  for (const home of HOMES)
    for (const width of [1920, 1440, 1024, 768]) {
      const page = await open(home, width);
      const m = await page.evaluate(measureHero);
      const where = `${home} @${width}`;
      if (m.error) check("hero", where, false, m.error);
      else {
        check("hero", where, m.lines === 1, `${m.lines} lines`);
        check("hero", where, near(m.text.left, m.logo?.left), `line left ${px(m.text.left)}, logo left ${px(m.logo?.left)}`);
        check("hero", where, near(m.text.right, m.lang?.right), `line right ${px(m.text.right)}, FR/EN right ${px(m.lang?.right)}`);
        check("hero", where, near(m.heroCol?.left, m.nextCol?.left) && near(m.heroCol?.right, m.nextCol?.right),
          `hero column ${px(m.heroCol?.left)}–${px(m.heroCol?.right)}, content column ${px(m.nextCol?.left)}–${px(m.nextCol?.right)}`);
        check("hero", where, near(m.text.right, m.nextCol?.right), `line right ${px(m.text.right)}, content right ${px(m.nextCol?.right)}`);
      }
      await page.close();
    }

  // hero-wrap: on a phone the line wraps between terms, never inside one
  for (const home of HOMES) {
    const page = await open(home, 390);
    const m = await page.evaluate(measureHero);
    const where = `${home} @390`;
    if (m.error) check("hero-wrap", where, false, m.error);
    else {
      check("hero-wrap", where, m.lines > 1, `${m.lines} line(s)`);
      check("hero-wrap", where, m.terms.length > 1 && m.terms.every((n) => n === 1),
        `[data-hero-term] line counts [${m.terms.join(", ")}]`);
    }
    await page.close();
  }

  // no-scroll: nothing wider than a 375 px phone
  const overflow = () => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth });
  for (const path of PHONE_PAGES) {
    const page = await open(path, 375);
    const o = await page.evaluate(overflow);
    check("no-scroll", `${path} @375`, o.scroll <= o.inner, `scrollWidth ${o.scroll} > ${o.inner}`);
    await page.close();
  }

  // no-font: the web font is blocked and the line is widened the way a wide fallback font would
  // widen it (letter-spacing, so the result does not depend on the fonts this machine has). The
  // line must still be one line, end inside the column, and not make the page scroll sideways.
  for (const width of [1024, 768]) {
    const page = await open("/", width, { blockFonts: true, css: "#hero h1 { letter-spacing: 0.08em !important; }" });
    const o = await page.evaluate(overflow);
    const m = await page.evaluate(measureHero);
    const where = `/ @${width}`;
    check("no-font", where, o.scroll <= o.inner, `scrollWidth ${o.scroll} > ${o.inner}`);
    if (m.error) check("no-font", where, false, m.error);
    else {
      check("no-font", where, m.lines === 1, `${m.lines} lines`);
      check("no-font", where, m.text.right <= (m.heroCol?.right ?? 0) + TOL, `line right ${px(m.text.right)}, column right ${px(m.heroCol?.right)}`);
    }
    await page.close();
  }

  // anchors: a link to a section or a mission lands below the fixed navbar
  for (const target of ["/#realisations", "/#blog", "/experiences/#slashup"]) {
    const page = await open(target, 1440);
    await new Promise((r) => setTimeout(r, 300));
    const a = await page.evaluate((id) => {
      const el = document.getElementById(id);
      const nav = document.getElementById("navbar");
      return el && nav ? { top: el.getBoundingClientRect().top, nav: nav.getBoundingClientRect().bottom } : null;
    }, target.split("#")[1]);
    check("anchors", target, a !== null && a.top >= a.nav - TOL, a ? `target top ${px(a.top)}, navbar bottom ${px(a.nav)}` : "target or navbar missing");
    await page.close();
  }

  // nav-solid: the home navbar is transparent at the top of the page, and solid as soon as the hero's
  // line or button passes under it (the button showed behind the logo after a jump to #realisations)
  for (const [target, width, scrollY] of [["/", 1440, 0], ["/", 1440, 100], ["/#realisations", 1440, null], ["/#realisations", 375, null], ["/en/#blog", 1440, null]]) {
    const page = await open(target, width);
    if (scrollY !== null) await page.evaluate((y) => window.scrollTo(0, y), scrollY);
    await new Promise((r) => setTimeout(r, 400));
    const n = await page.evaluate(() => {
      const nav = document.getElementById("navbar");
      const bottom = nav.getBoundingClientRect().bottom;
      const under = [...document.querySelectorAll("#hero h1, #hero a")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < bottom;
      }).map((el) => el.tagName.toLowerCase());
      return { solid: nav.classList.contains("scrolled"), under, y: Math.round(window.scrollY) };
    });
    const where = `${target} @${width}${scrollY !== null ? ` scrolled ${scrollY}` : ""}`;
    if (scrollY === 0) check("nav-solid", where, !n.solid, "the navbar is solid at the top of the home");
    else check("nav-solid", where, n.under.length === 0 || n.solid, `at scroll ${n.y} the hero's ${n.under.join(", ")} is under a transparent navbar`);
    await page.close();
  }

  // menu: the phone menu overlay covers the whole screen, on a sub-page and on the scrolled home
  for (const [path, scrollY] of [["/experiences/", 0], ["/", 500]]) {
    const page = await open(path, 375, { height: 667 });
    const where = `${path} @375${scrollY ? ` scrolled ${scrollY}` : ""}`;
    try {
      await page.waitForSelector("#navbar astro-island:not([ssr])", { timeout: 5000 });
      await page.evaluate((y) => window.scrollTo(0, y), scrollY);
      await new Promise((r) => setTimeout(r, 300));
      await page.click("#navbar button");
      await new Promise((r) => setTimeout(r, 700));
      const o = await page.evaluate(() => {
        const el = document.querySelector('#navbar [class*="inset-0"]');
        const r = el?.getBoundingClientRect();
        return r ? { top: r.top, height: r.height, inner: window.innerHeight } : null;
      });
      check("menu", where, o !== null && o.top <= TOL && o.height >= o.inner - TOL,
        o ? `overlay top ${px(o.top)}, height ${px(o.height)}, viewport ${o.inner}` : "no overlay after opening the menu");
    } catch (error) {
      check("menu", where, false, error.message);
    }
    await page.close();
  }

  // tap-target: the fold toggles are at least 44 px tall on a phone
  {
    const page = await open("/experiences/", 375);
    const heights = await page.evaluate(() => [...document.querySelectorAll("main summary")].map((s) => s.getBoundingClientRect().height));
    check("tap-target", "/experiences/ @375", heights.length > 0 && heights.every((h) => h >= 44),
      heights.length ? `summary heights [${heights.map((h) => h.toFixed(0)).join(", ")}]` : "no <summary>");
    await page.close();
  }
} catch (error) {
  console.error(`check-layout: ${error.message}`);
  groups.set("run", false);
} finally {
  await browser?.close();
  stop();
}

for (const [group, ok] of groups) console.log(`${ok ? "pass" : "FAIL"} ${group}`);
for (const f of failures) console.error(f);
if ([...groups.values()].some((ok) => !ok)) {
  console.error(`check-layout: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("check-layout: ok");
