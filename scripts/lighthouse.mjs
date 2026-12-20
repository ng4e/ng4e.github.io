// Lighthouse gate (docs/architecture/case-studies.md §7). Serves dist/ with `astro preview` on a
// free port, runs Lighthouse's default mobile preset on each page, and fails if any page scores
// below 95 in performance, accessibility, best practices or SEO. Needs Chrome (CHROME_PATH or the
// system install).

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { bin, startPreview } from "./preview.mjs";

const THRESHOLD = 95;
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
// /en/ scored SEO 92 when WEB-IMPL-02 landed (link-text: the "Read more" links).
// WEB-IMPL-03 removed those links and turned it on.
const EN_HOME = true;

const published = JSON.parse(readFileSync(new URL("./published.json", import.meta.url), "utf8"));
const pages = [
  "/",
  ...(EN_HOME ? ["/en/"] : []),
  // WEB-IMPL-25: the experiences pages carry the client logos and must score 95 too.
  "/experiences/",
  "/en/experiences/",
  ...published.flatMap((slug) => [`/realisations/${slug}/`, `/en/work/${slug}/`]),
];

async function audit(url) {
  const flags = ["--headless=new", ...(process.env.CI ? ["--no-sandbox"] : [])].join(" ");
  const { stdout } = await promisify(execFile)(
    bin("lighthouse"),
    [url, "--output=json", "--output-path=stdout", "--quiet", `--only-categories=${CATEGORIES.join(",")}`, `--chrome-flags=${flags}`],
    { maxBuffer: 256 * 1024 * 1024 },
  );
  const lhr = JSON.parse(stdout);
  if (lhr.runtimeError) throw new Error(`${url}: ${lhr.runtimeError.code} ${lhr.runtimeError.message}`);
  return lhr;
}

let failed = false;
let stop = () => {};
try {
  const preview = await startPreview();
  stop = preview.stop;
  const { base } = preview;
  console.log(`lighthouse: mobile preset, threshold ${THRESHOLD}, ${pages.length} page(s) on ${base}`);
  for (const page of pages) {
    const lhr = await audit(base + page);
    const scores = CATEGORIES.map((id) => [id, Math.round((lhr.categories[id]?.score ?? 0) * 100)]);
    const low = scores.filter(([, score]) => score < THRESHOLD);
    console.log(`${low.length ? "FAIL" : "pass"} ${page}  ${scores.map(([id, s]) => `${id} ${s}`).join(" · ")}`);
    for (const [id] of low) {
      const audits = lhr.categories[id].auditRefs
        .filter((ref) => ref.weight > 0 && (lhr.audits[ref.id].score ?? 1) < 1)
        .map((ref) => ref.id);
      console.error(`     ${id} below ${THRESHOLD}; audits not passing: ${audits.join(", ") || "(none weighted)"}`);
    }
    failed ||= low.length > 0;
  }
} catch (error) {
  console.error(`lighthouse: ${error.message}`);
  failed = true;
} finally {
  stop();
}
if (failed) process.exit(1);
console.log("lighthouse: ok");
