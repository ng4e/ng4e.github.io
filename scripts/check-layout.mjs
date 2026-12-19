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

  async function open(path, width, height = 900, setup) {
    const page = await browser.newPage();
    await page.setViewport({ width, height });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    if (setup) await setup(page);
    await page.goto(base + path, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    return page;
  }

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

  // no-font: the hero line in a fallback font must not make the page scroll sideways
  {
    const page = await open("/", 1024, 900, async (p) => {
      await p.setRequestInterception(true);
      p.on("request", (r) => (/\.woff2?(\?|$)/.test(r.url()) ? r.abort() : r.continue()));
    });
    const o = await page.evaluate(overflow);
    check("no-font", "/ @1024", o.scroll <= o.inner, `scrollWidth ${o.scroll} > ${o.inner}`);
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
