// Checks on the built site (docs/architecture/case-studies.md §7, rules C1–C19; C9 and C13 went
// with the home metrics band they read).
// Node only, no dependency: walks <dir>/**/*.html and reads it with regexes and string search.
//
//   node scripts/check-dist.mjs [dir] [--all]
//
// dir defaults to `dist`. --all turns every rule on: for proofs only, `npm run check` never uses it.
// Each rule has an `enabled` flag; the item named next to it flips the flag in its own PR.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const LINKEDIN_URL = "https://www.linkedin.com/in/samuelmolu/";
const GITHUB_URL = "https://github.com/ng4e";
// §2 slug list. The two mission slugs are added here in the same PR as their entry (WEB-FT-09).
const SLUGS = ["annuaire-lingerie-africa", "pronocdm", "sportifs-prometteurs", "pirien-games", "nmt"];
const HOMES = ["/", "/en/"];
const LEGAL = ["/mentions-legales/", "/en/legal-notice/"];
const EXPERIENCES = ["/experiences/", "/en/experiences/"];
// Centred-column layout (docs/superpowers/specs/2026-12-19-centered-layout-design.md, rules C14–C18).
const STATEMENT = {
  "/": "Architecture - Planification - Conception - Intégration de Systèmes",
  "/en/": "Architecture - Planning - Design - Systems Integration",
};
const PRODUCT_INDEXES = ["/products/", "/en/products/"];
const OLD_EXPERTISES = { "/expertises/": "/experiences", "/en/expertises/": "/en/experiences" };
const WIDTH_CLASSES = ["max-w-7xl", "max-w-4xl", "max-w-3xl", "max-w-2xl"];

const args = process.argv.slice(2);
const all = args.includes("--all");
const dir = args.find((a) => !a.startsWith("--")) ?? "dist";
const published = JSON.parse(readFileSync(new URL("./published.json", import.meta.url), "utf8"));

// ---------- reading HTML ----------

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

const ATTRS = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
function attrs(source) {
  const map = new Map();
  for (const [, name, dq, sq, bare] of source.matchAll(ATTRS)) {
    map.set(name.toLowerCase(), decode(dq ?? sq ?? bare ?? ""));
  }
  return map;
}

// Every opening tag, with its attributes.
const TAG = /<([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const tags = (html) => [...html.matchAll(TAG)].map(([, name, a]) => ({ name: name.toLowerCase(), attrs: attrs(a) }));

// Every <a>…</a>, with its attributes and its text (tags stripped, trimmed).
const A = /<a\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/a>/gi;
const links = (html) => [...html.matchAll(A)].map(([, a, inner]) => ({ attrs: attrs(a), text: text(inner) }));

function text(html) {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ");
  return decode(stripped).replace(/\s+/g, " ").trim();
}

const mainOf = (html) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";

// The first <name …>…</name> whose opening tag matches `where` (elements of that name must not nest).
function element(html, name, where = () => true) {
  const re = new RegExp(`<${name}\\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\\s\\S]*?)<\\/${name}>`, "gi");
  for (const [, a, inner] of html.matchAll(re)) {
    const map = attrs(a);
    if (where(map)) return { attrs: map, inner };
  }
  return undefined;
}
const elements = (html, name, where = () => true) => {
  const re = new RegExp(`<${name}\\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\\s\\S]*?)<\\/${name}>`, "gi");
  return [...html.matchAll(re)].map(([, a, inner]) => ({ attrs: attrs(a), inner })).filter((e) => where(e.attrs));
};
const classes = (t) => (t.attrs.get("class") ?? "").split(/\s+/).filter(Boolean);
const hasClass = (html, name) => tags(html).some((t) => classes(t).includes(name));
const count = (html, re) => (html.match(re) ?? []).length;
const langOf = (html) => tags(html).find((t) => t.name === "html")?.attrs.get("lang");
// True when the ids appear in `html` in that order (each once is not required, first occurrence counts).
function inOrder(html, ids) {
  const all = tags(html).map((t) => t.attrs.get("id"));
  const at = ids.map((id) => all.indexOf(id));
  return at.every((i, n) => i >= 0 && (n === 0 || i > at[n - 1]));
}

// ---------- loading dist ----------

function walk(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(root, e.name)) : e.name.endsWith(".html") ? [join(root, e.name)] : [],
  );
}

if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`check-dist: ${dir} is not a directory (run npm run build first)`);
  process.exit(2);
}

// path: the URL the file answers, e.g. dist/en/work/x/index.html -> /en/work/x/
const pages = walk(dir).map((file) => {
  const rel = relative(dir, file).split(sep).join("/");
  const path = "/" + rel.replace(/(^|\/)index\.html$/, "$1");
  return { file: rel, path, html: readFileSync(file, "utf8") };
});
const byPath = new Map(pages.map((p) => [p.path, p]));

const CASE_STUDY = /^\/(?:realisations|en\/work)\/([^/]+)\/$/;
const caseStudies = pages
  .filter((p) => CASE_STUDY.test(p.path))
  .map((p) => {
    const article = tags(p.html).find((t) => t.attrs.has("data-case-study"));
    return { ...p, slug: p.path.match(CASE_STUDY)[1], kind: article?.attrs.get("data-kind") };
  });

// ---------- rules ----------

const failures = [];
const fail = (rule, file, value) => failures.push(`${rule} ${file}: ${value}`);
const isLinkedIn = (href) => href?.includes("linkedin.com");

/** @type {{ id: string, enabled: boolean, title: string, run: () => void | Promise<void> }[]} */
const rules = [
  {
    id: "C1",
    enabled: true, // WEB-IMPL-04: on
    title: "every linkedin.com href is the company LinkedIn URL",
    run() {
      for (const p of pages)
        for (const t of tags(p.html)) {
          const href = t.attrs.get("href");
          if (isLinkedIn(href) && href !== LINKEDIN_URL) fail("C1", p.file, href);
        }
    },
  },
  {
    id: "C2",
    enabled: true, // WEB-IMPL-04: on
    title: 'LinkedIn links carry data-umami-event="contact-linkedin"; homes and case studies have one in <main>',
    run() {
      for (const p of pages)
        for (const a of links(p.html)) {
          const event = a.attrs.get("data-umami-event");
          if (isLinkedIn(a.attrs.get("href")) && event !== "contact-linkedin")
            fail("C2", p.file, `${a.attrs.get("href")} has data-umami-event=${event ?? "(none)"}`);
        }
      for (const p of [...HOMES.map((h) => byPath.get(h) ?? { file: h }), ...caseStudies])
        if (!p.html || !links(mainOf(p.html)).some((a) => isLinkedIn(a.attrs.get("href"))))
          fail("C2", p.file, "no LinkedIn link inside <main>");
    },
  },
  {
    id: "C3",
    enabled: true, // WEB-IMPL-04: on
    title: "no nicolasgamberini, nicogambe or gamberini",
    run() {
      for (const p of pages) {
        const found = new Set(p.html.match(/nicolasgamberini|nicogambe|gamberini/gi));
        for (const value of found) fail("C3", p.file, value);
      }
    },
  },
  {
    id: "C4",
    enabled: true, // WEB-IMPL-04: on
    title: "JSON-LD sameAs on the homes is exactly the LinkedIn and GitHub URLs",
    run() {
      const expected = JSON.stringify([LINKEDIN_URL, GITHUB_URL]);
      for (const home of HOMES) {
        const p = byPath.get(home);
        if (!p) { fail("C4", home, "page missing"); continue; }
        const sameAs = [];
        for (const [, json] of p.html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
          try {
            JSON.stringify(JSON.parse(json), (k, v) => (k === "sameAs" && sameAs.push(v), v));
          } catch {
            fail("C4", p.file, "invalid JSON-LD");
          }
        }
        if (sameAs.length === 0) fail("C4", p.file, "no sameAs");
        for (const v of sameAs) if (JSON.stringify(v) !== expected) fail("C4", p.file, `sameAs ${JSON.stringify(v)}`);
      }
    },
  },
  {
    id: "C5",
    enabled: true, // WEB-IMPL-02: on from day one
    title: "product case studies have one live link with its event, and it answers",
    async run() {
      const live = new Map(); // href -> files
      for (const p of pages)
        for (const t of tags(p.html)) {
          if (!t.attrs.has("data-live-link")) continue;
          const event = t.attrs.get("data-umami-event");
          if (event !== "open-product")
            fail("C5", p.file, `data-live-link has data-umami-event=${event ?? "(none)"}`);
        }
      for (const p of caseStudies) {
        if (!p.kind) fail("C5", p.file, "case-study page without data-kind");
        if (p.kind !== "product" || p.slug === "nmt") continue;
        const found = links(p.html).filter((a) => a.attrs.has("data-live-link"));
        if (found.length !== 1) { fail("C5", p.file, `${found.length} a[data-live-link], expected 1`); continue; }
        const href = found[0].attrs.get("href") ?? "";
        if (!/^https?:\/\//i.test(href)) { fail("C5", p.file, `live link href ${href || "(none)"}`); continue; }
        live.set(href, [...(live.get(href) ?? []), p.file]);
      }
      if (live.size === 0) {
        console.log("C5  no live link to probe (no published product yet): pass");
        return;
      }
      for (const [href, files] of live) {
        const result = await probe(href);
        console.log(`C5  ${href} -> ${result}`);
        if (!/^[23]\d\d$/.test(result)) for (const f of files) fail("C5", f, `${href} -> ${result}`);
      }
    },
  },
  {
    id: "C6",
    enabled: true, // WEB-IMPL-02: on from day one
    title: "every published slug has its FR and EN page",
    run() {
      if (!Array.isArray(published) || !published.every((s) => typeof s === "string"))
        return fail("C6", "scripts/published.json", "not an array of slugs");
      for (const slug of published)
        for (const path of [`/realisations/${slug}/`, `/en/work/${slug}/`])
          if (!byPath.has(path)) fail("C6", `${path.slice(1)}index.html`, `published slug "${slug}" has no page`);
    },
  },
  {
    id: "C7",
    enabled: true, // WEB-IMPL-02: on from day one
    title: "case-study directories are §2 slugs, with their twin and a matching canonical",
    run() {
      for (const [base, twin] of [["realisations", "en/work"], ["en/work", "realisations"]]) {
        const root = join(dir, base);
        if (!existsSync(root)) continue;
        for (const e of readdirSync(root, { withFileTypes: true })) {
          if (!e.isDirectory()) continue;
          const at = `${base}/${e.name}/`;
          if (!SLUGS.includes(e.name)) fail("C7", at, `"${e.name}" is not a slug from the §2 list`);
          if (!existsSync(join(dir, twin, e.name))) fail("C7", at, `no twin ${twin}/${e.name}/`);
          const p = byPath.get(`/${at}`);
          if (!p) { fail("C7", at, "no index.html"); continue; }
          const canonical = tags(p.html).find((t) => t.name === "link" && t.attrs.get("rel") === "canonical")?.attrs.get("href");
          let path;
          try { path = new URL(canonical).pathname; } catch {}
          if (path !== `/${at}`) fail("C7", p.file, `canonical ${canonical ?? "(none)"}`);
        }
      }
    },
  },
  {
    id: "C8",
    enabled: true, // WEB-IMPL-03: on
    title: 'no link whose text is only "read more" or "lire la suite"',
    run() {
      for (const p of pages)
        for (const a of links(p.html))
          if (["read more", "lire la suite"].includes(a.text.toLowerCase()))
            fail("C8", p.file, `"${a.text}" -> ${a.attrs.get("href")}`);
    },
  },
  {
    id: "C10",
    enabled: true, // WEB-IMPL-05: on
    title: "legal pages carry the company's legal details",
    run() {
      const required = ["EURL", "RCS Paris", "Croix Nivert", "Samuel Ngambeket Molu", "alareni@gambetech.com", "GitHub"];
      for (const legal of LEGAL) {
        const p = byPath.get(legal);
        if (!p) { fail("C10", legal, "page missing"); continue; }
        const content = `${text(p.html)} ${decode(p.html)}`;
        for (const s of required) if (!content.includes(s)) fail("C10", p.file, `missing "${s}"`);
        const compact = content.replace(/\s/g, "");
        if (!compact.includes("88235054900029")) fail("C10", p.file, "missing SIRET 88235054900029");
        if (compact.includes("5333904X01")) fail("C10", p.file, "contains the invalid SIRET 5333904X01");
      }
    },
  },
  {
    id: "C11",
    enabled: true, // WEB-IMPL-11: on
    title: '/experiences has no "À compléter" and no two missions with identical dates',
    run() {
      // A mission's dates are a range such as "Octobre 2018 - Mars 2020"; read from the page text.
      const month =
        "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|" +
        "january|february|march|april|may|june|july|august|september|october|november|december";
      const end = `(?:(?:${month})\\s+)?\\d{4}|aujourd'hui|présent|present|today|now`;
      const range = new RegExp(`(?:(?:${month})\\s+)?\\d{4}\\s*[-–—]\\s*(?:${end})`, "gi");
      for (const path of EXPERIENCES) {
        const p = byPath.get(path);
        if (!p) { fail("C11", path, "page missing"); continue; }
        const t = text(p.html).normalize("NFC");
        if (/à compléter/i.test(t)) fail("C11", p.file, '"À compléter"');
        const seen = new Map();
        for (const [r] of t.matchAll(range)) {
          const key = r.toLowerCase().replace(/\s*[-–—]\s*/, " – ").replace(/\s+/g, " ");
          seen.set(key, (seen.get(key) ?? 0) + 1);
        }
        for (const [dates, n] of seen) if (n > 1) fail("C11", p.file, `${n} missions dated "${dates}"`);
      }
    },
  },
  {
    id: "C12",
    enabled: true, // WEB-IMPL-15: on
    title: "home meta, og and twitter descriptions are equal, non-empty and not the old tagline",
    run() {
      const keys = ["description", "og:description", "twitter:description"];
      const old = ["transforme les idées en solutions innovantes", "turning ideas into innovative solutions"];
      for (const home of HOMES) {
        const p = byPath.get(home);
        if (!p) { fail("C12", home, "page missing"); continue; }
        const metas = tags(p.html).filter((t) => t.name === "meta");
        const values = keys.map((k) => metas.find((t) => (t.attrs.get("name") ?? t.attrs.get("property")) === k)?.attrs.get("content"));
        keys.forEach((k, i) => {
          if (!values[i]?.trim()) fail("C12", p.file, `${k} ${values[i] === undefined ? "missing" : "empty"}`);
          else if (old.some((s) => values[i].normalize("NFC").toLowerCase().includes(s)))
            fail("C12", p.file, `${k} is the old tagline: "${values[i]}"`);
        });
        if (new Set(values.map((v) => v?.trim())).size > 1)
          fail("C12", p.file, `descriptions differ: ${keys.map((k, i) => `${k}="${values[i] ?? ""}"`).join(", ")}`);
      }
    },
  },
  {
    id: "C14",
    enabled: true, // centred-layout plan, Task 5
    title: "every page lays out in the column",
    run() {
      for (const p of pages) {
        if (!/<main\b/i.test(p.html)) continue; // redirect pages have no <main>
        for (const t of tags(p.html))
          for (const c of classes(t)) if (WIDTH_CLASSES.includes(c)) fail("C14", p.file, `<${t.name}> carries ${c}`);
        const parts = {
          "#navbar": element(p.html, "nav", (a) => a.get("id") === "navbar")?.inner,
          "<main>": mainOf(p.html),
          "<footer>": element(p.html, "footer")?.inner,
        };
        for (const [name, html] of Object.entries(parts))
          if (!html || !hasClass(html, "page-col")) fail("C14", p.file, `${name} has no .page-col`);
      }
    },
  },
  {
    id: "C15",
    enabled: true, // centred-layout plan, Task 3
    title: "home outline: statement, then realisations, experiences, blog; no metrics",
    run() {
      for (const home of HOMES) {
        const p = byPath.get(home);
        if (!p) { fail("C15", home, "page missing"); continue; }
        const main = mainOf(p.html);
        const h1 = element(main, "h1");
        if (!h1) fail("C15", p.file, "no <h1> in <main>");
        else if (text(h1.inner).normalize("NFC") !== STATEMENT[home])
          fail("C15", p.file, `<h1> reads "${text(h1.inner)}"`);
        if (!inOrder(main, ["realisations", "experiences", "blog"]))
          fail("C15", p.file, "ids realisations, experiences, blog are not in <main> in that order");
        for (const t of tags(p.html)) {
          for (const a of ["data-metric", "data-product-count"]) if (t.attrs.has(a)) fail("C15", p.file, `<${t.name} ${a}>`);
          if (["secteurs", "chiffres"].includes(t.attrs.get("id"))) fail("C15", p.file, `id="${t.attrs.get("id")}"`);
        }
        const exp = element(main, "section", (a) => a.get("id") === "experiences")?.inner ?? "";
        const missions = tags(exp).filter((t) => t.attrs.has("data-mission"));
        if (missions.length === 0) fail("C15", p.file, "#experiences has no [data-mission]");
        if (!links(exp).some((l) => /\/experiences\/?$/.test(l.attrs.get("href") ?? "")))
          fail("C15", p.file, "#experiences has no link to the experiences page");
        const lang = langOf(p.html);
        if (lang !== "fr")
          for (const t of missions)
            if (t.attrs.get("lang") !== "fr") fail("C15", p.file, `mission ${t.attrs.get("data-mission")} has no lang="fr"`);
        // A post in another language than the page: its body cell says so.
        const foreign = tags(main).filter((t) => t.attrs.has("data-post") && t.attrs.get("data-lang") !== lang);
        const marked = tags(main).filter((t) => t.attrs.has("data-post-body") && t.attrs.has("lang") && t.attrs.get("lang") !== lang);
        if (foreign.length !== marked.length)
          fail("C15", p.file, `${foreign.length} post(s) in another language, ${marked.length} carry lang`);
      }
    },
  },
  {
    id: "C16",
    enabled: true, // centred-layout plan, Task 3; one summary per entry since 20 Dec 2026
    title: "réalisations entries are a title and the case study's summary, no technologies",
    run() {
      // The summary as the case-study page prints it: one paragraph, the first section of the article.
      const seen = new Map();
      const summaryOf = (url) => {
        if (!seen.has(url)) seen.set(url, readSummary(url));
        return seen.get(url);
      };
      const readSummary = (url) => {
        const page = byPath.get(url);
        if (!page) return null;
        const main = mainOf(page.html);
        const section = element(main, "section", (a) => a.has("data-case-study-summary"));
        if (!section) { fail("C16", page.file, "no <section data-case-study-summary>"); return null; }
        const first = element(main, "section");
        if (!first?.attrs.has("data-case-study-summary"))
          fail("C16", page.file, "the summary is not the first section of the case study");
        const ps = [...section.inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1]));
        if (ps.length !== 1 || !ps[0]) { fail("C16", page.file, `summary has ${ps.length} <p>, expected 1`); return null; }
        return ps[0];
      };
      for (const path of [...HOMES, ...PRODUCT_INDEXES]) {
        const p = byPath.get(path);
        if (!p) { fail("C16", path, "page missing"); continue; }
        const en = path.startsWith("/en/");
        const entries = elements(mainOf(p.html), "article", (a) => a.has("data-case-study-entry"));
        if (entries.length === 0) fail("C16", p.file, "no <article data-case-study-entry>");
        const slugs = entries.map((e) => e.attrs.get("data-case-study-entry"));
        if (HOMES.includes(path) && [...slugs].sort().join() !== [...published].sort().join())
          fail("C16", p.file, `entries [${slugs.join(", ")}], published [${published.join(", ")}]`);
        for (const e of entries) {
          const slug = e.attrs.get("data-case-study-entry");
          const as = links(e.inner);
          const url = en ? `/en/work/${slug}/` : `/realisations/${slug}/`;
          if (as.length !== 1 || as[0].attrs.get("href") !== url)
            fail("C16", p.file, `${slug}: links [${as.map((l) => l.attrs.get("href")).join(", ")}], expected only ${url}`);
          const ps = [...e.inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1]));
          if (ps.length !== 1) fail("C16", p.file, `${slug}: ${ps.length} <p>, expected 1 (the summary)`);
          const summary = summaryOf(url);
          if (summary !== null && ps[0] !== summary)
            fail("C16", p.file, `${slug}: the entry does not print the summary of ${url}`);
          if (/<(?:ul|ol|li)[\s>]/i.test(e.inner)) fail("C16", p.file, `${slug}: contains a list`);
        }
      }
    },
  },
  {
    id: "C17",
    enabled: true, // centred-layout plan, Task 4
    title: "merged experiences page: expertises, references; client logos under the references heading, before the missions; folded mission detail",
    run() {
      for (const path of EXPERIENCES) {
        const p = byPath.get(path);
        if (!p) { fail("C17", path, "page missing"); continue; }
        const main = mainOf(p.html);
        // The browser tab says what the page heading says (it read "Références" under "Expériences").
        const tabTitle = (p.html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "").trim();
        const heading = (p.html.match(/<h1\b[^>]*>([^<]*)<\/h1>/i)?.[1] ?? "").trim();
        if (!heading || tabTitle !== heading)
          fail("C17", p.file, `<title> "${tabTitle}" is not the page heading "${heading}"`);
        if (!inOrder(main, ["expertises", "references", "clients"]))
          fail("C17", p.file, "ids expertises, references, clients (inside references) are not in <main> in that order");
        const all = tags(main);
        if (!all.some((t) => t.attrs.has("data-expertise"))) fail("C17", p.file, "no [data-expertise]");
        if (/<svg\b/i.test(main)) fail("C17", p.file, "<svg> in <main>");
        const missions = all.filter((t) => t.attrs.has("data-mission"));
        const details = all.filter((t) => t.name === "details");
        if (missions.length === 0 || details.length !== missions.length)
          fail("C17", p.file, `${missions.length} mission(s), ${details.length} <details>`);
        for (const d of details) if (d.attrs.has("open")) fail("C17", p.file, "<details open>");
        for (const m of missions) {
          if (!m.attrs.get("id")) fail("C17", p.file, `mission ${m.attrs.get("data-mission")} has no id`);
          if (langOf(p.html) !== "fr" && m.attrs.get("lang") !== "fr")
            fail("C17", p.file, `mission ${m.attrs.get("data-mission")} has no lang="fr"`);
        }
        const clientsAt = all.findIndex((t) => t.attrs.get("id") === "clients");
        const firstMissionAt = all.findIndex((t) => t.attrs.has("data-mission"));
        if (clientsAt < 0 || (firstMissionAt >= 0 && clientsAt > firstMissionAt))
          fail("C17", p.file, "#clients (the logos) is not before the first mission");
        const clients = element(main, "ul", (a) => a.get("id") === "clients")?.inner ?? "";
        const imgs = tags(clients).filter((t) => t.name === "img");
        if (imgs.length === 0) fail("C17", p.file, "#clients has no <img>");
        for (const i of imgs) if (!i.attrs.get("alt")?.trim()) fail("C17", p.file, `logo ${i.attrs.get("src")} has no alt`);
        if (!links(main).some((l) => isLinkedIn(l.attrs.get("href")) && l.attrs.get("data-umami-event-placement") === "experiences"))
          fail("C17", p.file, 'no LinkedIn link with data-umami-event-placement="experiences" in <main>');
      }
    },
  },
  {
    id: "C18",
    enabled: true, // centred-layout plan, Task 4
    title: "old Expertises URLs redirect; nothing links to them; not in the sitemap",
    run() {
      for (const [from, to] of Object.entries(OLD_EXPERTISES)) {
        const p = byPath.get(from);
        if (!p) { fail("C18", from, "page missing"); continue; }
        const refresh = tags(p.html).find((t) => t.name === "meta" && t.attrs.get("http-equiv")?.toLowerCase() === "refresh");
        const content = refresh?.attrs.get("content") ?? "";
        if (!new RegExp(`url=${to}/?$`, "i").test(content.trim()))
          fail("C18", p.file, `meta refresh content "${content}", expected a redirect to ${to}`);
      }
      for (const p of pages) {
        if (p.path in OLD_EXPERTISES) continue;
        for (const l of links(p.html))
          if (/\/expertises\/?$/.test(l.attrs.get("href") ?? "")) fail("C18", p.file, `link to ${l.attrs.get("href")}`);
      }
      const sitemap = join(dir, "sitemap-0.xml");
      if (!existsSync(sitemap)) fail("C18", "sitemap-0.xml", "missing");
      else if (/expertises/.test(readFileSync(sitemap, "utf8"))) fail("C18", "sitemap-0.xml", "lists an expertises URL");
    },
  },
  {
    id: "C19",
    enabled: true, // WEB-IMPL-26
    title: "blog post pictures: alt, lazy loading, width, height, weight",
    run() {
      const posts = pages.filter((p) => /^\/(?:en\/)?blog\/[^/]+\/$/.test(p.path));
      if (posts.length === 0) fail("C19", "/blog/", "no blog post page");
      for (const p of posts) {
        const article = element(p.html, "article")?.inner;
        if (article === undefined) { fail("C19", p.file, "no <article>"); continue; }
        for (const i of tags(article).filter((t) => t.name === "img")) {
          const src = i.attrs.get("src") ?? "";
          const where = `${p.path} img ${src || "(no src)"}`;
          if (!i.attrs.get("alt")?.trim()) fail("C19", p.file, `${where}: no alt`);
          if (i.attrs.get("loading") !== "lazy") fail("C19", p.file, `${where}: loading is not lazy`);
          if (!i.attrs.has("width") || !i.attrs.has("height")) fail("C19", p.file, `${where}: no width or height`);
          if (!src.startsWith("/")) { fail("C19", p.file, `${where}: not a built file`); continue; }
          const file = join(dir, src.split(/[?#]/)[0]);
          if (!existsSync(file)) { fail("C19", p.file, `${where}: file missing`); continue; }
          const size = statSync(file).size;
          if (size > 200_000) fail("C19", p.file, `${where}: ${size} bytes, over 200,000`);
        }
      }
    },
  },
];

// C5's live-link probe: HEAD, then GET on 405/403; 10 s timeout; one retry. Returns the status or the error.
async function probe(url) {
  let result;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const req = (method) => fetch(url, { method, redirect: "manual", signal: AbortSignal.timeout(10_000) });
      let res = await req("HEAD");
      if (res.status === 405 || res.status === 403) res = await req("GET");
      await res.body?.cancel();
      result = String(res.status);
      if (res.status >= 200 && res.status < 400) return result;
    } catch (error) {
      result = error.cause?.code ?? error.name;
    }
  }
  return result;
}

// ---------- run ----------

console.log(`check-dist: ${pages.length} pages in ${dir}${all ? " (--all: every rule on)" : ""}`);
for (const rule of rules) {
  if (!rule.enabled && !all) {
    console.log(`${rule.id.padEnd(3)} off  ${rule.title}`);
    continue;
  }
  const before = failures.length;
  await rule.run();
  console.log(`${rule.id.padEnd(3)} ${failures.length === before ? "pass" : "FAIL"} ${rule.title}`);
}
for (const f of failures) console.error(f);
if (failures.length) {
  console.error(`check-dist: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("check-dist: ok");
