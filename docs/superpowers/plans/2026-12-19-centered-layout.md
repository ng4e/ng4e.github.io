# Centred-Column Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put every page of gambetech.com in one centred column aligned on the hero line, reduce the home to four plain blocks, merge Expertises into Expériences, and remove the metrics.

**Architecture:** One `page-col` utility carries the column for the navbar, hero, header strip, main content and footer. Cards and grids are replaced by three small row components (case-study entry, mission row, post row) shared between the home and the sub-pages. The project's own gate, `scripts/check-dist.mjs`, gains one rule per goal, and a new browser check measures the alignment the founder asked for.

**Tech Stack:** Astro 5 (static), Tailwind CSS v4 (`@utility`, container query units), TypeScript strict, `puppeteer-core` (already installed through Lighthouse) for the layout check.

**Spec:** `docs/superpowers/specs/2026-12-19-centered-layout-design.md`, with the approved mockup `2026-12-19-centered-layout-mockup.html` beside it. Read both before starting.

**Where to work:** worktree `.claude/worktrees/centered-layout`, branch `design/centered-layout` (based on `v1`, already pushed). Run `npm ci` first. When done, open a draft PR into `v1`. Never push to `v1` or `develop`.

## Global Constraints

- Column: `max-width: 58rem; margin-inline: auto; padding-inline: 1.25rem` (content width `55.5rem`). Same class on navbar row, hero, header strip, main content, footer.
- No change to colour tokens, font, or the navy nav/hero/footer. Hairlines use Tailwind `border-slate-200`.
- Hero copy, exact: FR `Architecture - Planification - Conception - Intégration de Systèmes`; EN `Architecture - Planning - Design - Systems Integration`.
- Hero size from `48rem` up: `3.1cqw` in French, `3.82cqw` in English, on a size container that is the column's content box. Measured in Inter weight 600: the French line is `32.248em` wide, the English `26.152em`. **This supersedes the spec's `2.967cqw`, which divided by the wrong width; Task 1 corrects the spec.**
- Every change lands in FR and EN. EN pages under `src/pages/en/` are copies of the FR pages with a different default locale and import depth; keep them that way.
- All visible text goes through `src/i18n/translations.ts`. No rewriting of existing copy.
- The hero stays inside `<main>` (rule C2). No link text of only "read more" / "lire la suite" (rule C8).
- Accessibility: focus-visible rings, 44 px tap targets on phones, `prefers-reduced-motion`, WCAG AA contrast.
- New `check-dist` rules follow the file's convention: added with `enabled: false`, proved failing with `--all`, flipped on by the task that makes them pass.
- Gate for the whole plan: `npm run build && npx astro check && npm run check`.

## Review Focus

1. Inter fails to load: the nowrap hero line in a fallback font may be wider than the column; the page must not scroll sideways. Test in Task 1 (`no-font`), fixed in Task 3.
2. Anchors under the fixed navbar: `/#realisations`, `/#blog` and `/experiences#slashup` must land below the 64 px navbar. Test in Task 1 (`anchors`), fixed in Tasks 3 and 4.
3. Language of parts: mission rows are French on `/en/` pages and posts are English on FR pages; screen readers need `lang` on them. Assertions in C15 and C17, implemented in Tasks 3 and 4.
4. The `<details>` summary on phones: at least 44 px tall and a visible focus ring. Test in Task 1 (`tap-target`), implemented in Task 4.
5. Empty lists: with no published case study or no post, the home and the indexes must still show the existing empty-state text. No build can prove it; Task 3 keeps both branches and checks them once in `npm run dev` with the lists forced empty.

---

### Task 1: Tests first (rules off, layout check, spec fix)

**Files:**
- Modify: `scripts/check-dist.mjs` (rules array, after C13)
- Create: `scripts/preview.mjs`, `scripts/check-layout.mjs`
- Modify: `scripts/lighthouse.mjs` (use `preview.mjs`), `package.json` (devDependency), `docs/superpowers/specs/2026-12-19-centered-layout-design.md` (hero factor)

**Interfaces:**
- Produces: `startPreview(): Promise<{ base: string, stop: () => void }>` exported from `scripts/preview.mjs` (free port, `astro preview`, waits until up; moved out of `lighthouse.mjs` unchanged in behaviour).
- Produces: the markup hooks later tasks must emit, listed under each rule below.

- [ ] **Step 1: Add five rules to `check-dist.mjs`, all `enabled: false`**

```js
const STATEMENT = {
  "/": "Architecture - Planification - Conception - Intégration de Systèmes",
  "/en/": "Architecture - Planning - Design - Systems Integration",
};
const PRODUCT_INDEXES = ["/products/", "/en/products/"];
const OLD_EXPERTISES = { "/expertises/": "/experiences", "/en/expertises/": "/en/experiences" };
const WIDTH_CLASSES = ["max-w-7xl", "max-w-4xl", "max-w-3xl", "max-w-2xl"];
```

- C14 "every page lays out in the column". For each page that has a `<main>`: no tag carries a class in `WIDTH_CLASSES`; `#navbar`, `<main>` and `<footer>` each contain a tag with class `page-col`.
- C15 "home outline". For each home: the text of the `<h1>` inside `<main>` equals `STATEMENT[path]`; ids `realisations`, `experiences`, `blog` appear inside `<main>` in that order; no tag has `data-metric`, `data-product-count`, `id="secteurs"` or `id="chiffres"`; `#experiences` holds at least one `[data-mission]` and a link whose href ends `/experiences`; on `/en/` every `[data-mission]` has `lang="fr"`; every `[data-post]` whose `data-lang` differs from the page language has a matching `lang`.
- C16 "réalisations entries are a title and two paragraphs". On homes and `PRODUCT_INDEXES`: at least one `<article data-case-study-entry="…">`; on homes the entry slugs equal `published.json`; each entry has exactly one `<a>` (href = that slug's case-study URL for the page's language), exactly two `<p>`, and no `<ul>` or `<li>`.
- C17 "merged experiences page". On `EXPERIENCES` pages: ids `expertises`, `references`, `clients` inside `<main>` in that order; at least one `[data-expertise]`; no `<svg` inside `<main>`; the number of `<details>` equals the number of `[data-mission]`, none has `open`, every `[data-mission]` has an `id`; `#clients` has at least one `<img>` and each has a non-empty `alt`; `<main>` has a LinkedIn link with `data-umami-event-placement="experiences"`; on the EN page every `[data-mission]` has `lang="fr"`.
- C18 "old Expertises URLs redirect". Each key of `OLD_EXPERTISES` is a page with a `<meta http-equiv="refresh">` whose content ends with `url=` + its target (trailing slash allowed); no `<a>` on any other page has an href ending `/expertises` or `/expertises/`; `dist/sitemap-0.xml` does not contain `expertises`.

- [ ] **Step 2: Prove they fail**

Run: `npm run build && node scripts/check-dist.mjs --all`
Expected: `C14 FAIL`, `C15 FAIL`, `C16 FAIL`, `C17 FAIL`, `C18 FAIL`; exit 1. Then `node scripts/check-dist.mjs`: the five print `off`, exit 0.

- [ ] **Step 3: Extract `scripts/preview.mjs` and make `lighthouse.mjs` use it**

Run: `node scripts/lighthouse.mjs` — Expected: same output as before, ending `lighthouse: ok`.

- [ ] **Step 4: Add `puppeteer-core` to `devDependencies`** at the version already in `package-lock.json` (24.x); `npm install` must not change any other resolved version.

- [ ] **Step 5: Write `scripts/check-layout.mjs`**

Uses `startPreview()` and `puppeteer-core` with the system Chrome (`CHROME_PATH` or `chrome-launcher`'s finder; `--no-sandbox` when `process.env.CI`). Prints one `pass`/`FAIL` line per group and exits 1 on any failure, like `check-dist`. Tolerance `TOL = 2` px. Groups:

- `hero` — for `/` and `/en/` at widths 1920, 1440, 1024, 768: the `#hero h1` text is one line (a `Range` over its contents has one distinct line top); `|left(h1 text) − left([data-nav-logo])| ≤ TOL`; `|right(h1 text) − right([data-lang-switch])| ≤ TOL`; the first `main .page-col` after the hero has the same content-box left and right as the h1's container, within `TOL`.
- `hero-wrap` — for both homes at 390: the h1 is more than one line and every `[data-hero-term]` has exactly one client rect.
- `no-scroll` — at 375, for `/`, `/en/`, `/experiences/`, `/en/experiences/`, `/products/`, `/blog/`, the first blog post, the first slug of `published.json` in both languages, `/mentions-legales/`: `document.documentElement.scrollWidth <= window.innerWidth`.
- `no-font` — `/` at 1024 with every `.woff2` request aborted: same `scrollWidth` assertion.
- `anchors` — at 1440, load `/#realisations`, `/#blog`, `/experiences/#slashup`: the target's top is at or below the bottom of `#navbar`.
- `tap-target` — `/experiences/` at 375: every `summary` is at least 44 px tall.

- [ ] **Step 6: Prove it fails** — Run: `node scripts/check-layout.mjs`. Expected: `FAIL hero` (no `[data-nav-logo]`), exit 1.

- [ ] **Step 7: Correct the spec.** In the hero bullet, replace the `27.5px` / `2.967cqw` sentence with the two factors from Global Constraints and the note that the container is the column's content box (`55.5rem`).

- [ ] **Step 8: Commit** — `test: rules C14–C18 (off) and a browser layout check for the centred column`

### Task 2: The shared frame (column, navbar, footer, header strip)

**Files:**
- Modify: `src/styles/global.css`, `src/components/layout/Navbar.astro`, `src/components/layout/Footer.astro`, `src/layouts/BaseLayout.astro`, `src/i18n/translations.ts`

**Interfaces:**
- Produces: Tailwind utility `page-col` (values in Global Constraints), defined with `@utility` in `global.css`.
- Produces: component classes in `global.css` `@layer components`: `rule-list` (a `<ul>` with a top `border-slate-200` rule, no bullets; each direct `<li>` has `1.25rem` vertical padding and a bottom rule) and `dated-row` (grid, one column; from `40rem` two columns `11.5rem 1fr` with a `1.25rem` gap).
- Produces: `[data-nav-logo]` on the logo link and `[data-lang-switch]` on the desktop FR/EN wrapper.

- [ ] **Step 1: Add `page-col`, `rule-list`, `dated-row` to `global.css`.**
- [ ] **Step 2: Navbar.** Inner row becomes `page-col h-16 flex items-center`. Order: logo (unchanged `Gt` mark) on the left; then, pushed right with `ml-auto`, the links; then the FR/EN wrapper as the last element so its right edge is the column's. `navLinks` has three items: `nav.work` (unchanged hrefs), `nav.experiences` → `${prefix}/experiences` always, `nav.blog` (unchanged). `MobileMenu` keeps receiving `navLinks`.
- [ ] **Step 3: Footer.** Inner container becomes `page-col`; remove the Expertises `<li>`; keep the three-column grid.
- [ ] **Step 4: Header strip in `BaseLayout.astro`.** Container `page-col`, title and subtitle left-aligned.
- [ ] **Step 5: Translations.** Delete `nav.expertises` and `footer.col1.expertises` in both languages.
- [ ] **Step 6: Verify** — Run: `npm run build && npx astro check && node scripts/check-dist.mjs`. Expected: build and type check clean; C1–C13 `pass`. Open `npm run dev`: logo, strip title and FR/EN sit on the column edges on `/blog`.
- [ ] **Step 7: Commit** — `feat(layout): one centred column for navbar, header strip and footer`

### Task 3: Home and Réalisations entries

**Files:**
- Create: `src/components/case-study/CaseStudyEntry.astro`, `src/components/MissionRow.astro`, `src/components/PostRow.astro`, `src/components/sections/ExperiencesSection.astro`
- Modify: `src/components/sections/HeroSection.astro`, `CaseStudiesSection.astro`, `BlogPreviewSection.astro`, `src/pages/index.astro`, `src/pages/en/index.astro`, `src/pages/products.astro`, `src/pages/en/products.astro`, `src/i18n/translations.ts`, `scripts/check-dist.mjs`
- Delete: `src/components/case-study/CaseStudyCard.astro`, `src/components/sections/SectorsSection.astro`, `MetricsSection.astro`, `src/components/TechPattern.astro`

**Interfaces:**
- Consumes: `page-col`, `rule-list`, `dated-row` (Task 2); `getPublishedCaseStudies()`, `firstParagraph()`, `caseStudyUrl()` from `src/lib/case-studies.ts`.
- Produces: `CaseStudyEntry` — props `{ entry: CaseStudy; locale: Locale }`; renders `<article data-case-study-entry={slug}>` with an `<h3>` holding the one link, then `<p>` = `firstParagraph(problem)` in `text-text-secondary`, then `<p>` = `firstParagraph(built)`.
- Produces: `MissionRow` — props `{ project: CollectionEntry<"projects">["data"]; locale: Locale; detail?: boolean }`. Root is a `dated-row` element with `data-mission={project.id}` and `lang="fr"` when `locale !== "fr"`. Without `detail`: `duration`, then `company · client`, then `mission`. With `detail`: see Task 4.
- Produces: `PostRow` — props `{ post: CollectionEntry<"blog">; locale: Locale }`. Root is a `dated-row` element with `data-post` and `data-lang={post.data.lang ?? "en"}`. Left: `FormattedDate`, then ` · FR` or ` · EN` as plain text. Right: `<h3>` link to `${prefix}/blog/${post.id}/`, then the description; the right cell carries `lang` when the post's language differs from `locale`.

- [ ] **Step 1: Hero.** `page-col` inside `#hero`; keep the gradient, `#nav-sentinel` and the LinkedIn button with its Umami attributes, left-aligned. Top padding clears the 64 px fixed navbar. The `<h1>` is built from `t("hero.statement").split(" - ")`: each term in a `<span data-hero-term class="whitespace-nowrap">`, every term but the last followed by ` -`, spans joined by a single space, so the text content is exactly the statement. Scoped style:

```css
.hero-fit { container-type: inline-size; }
h1 { font-size: 1.375rem; line-height: 1.3; text-wrap: balance; }
@media (min-width: 48rem) { h1 { white-space: nowrap; font-size: var(--hero-fit); } }
#hero { overflow-x: clip; }
```

`--hero-fit` is set inline from `const HERO_FIT = { fr: "3.1cqw", en: "3.82cqw" } as const`.

- [ ] **Step 2: Set both `hero.statement` values** (Global Constraints).
- [ ] **Step 3: `CaseStudyEntry`**, used by `CaseStudiesSection` (`id="realisations"`, heading `home.caseStudies.title`, `rule-list`, `scroll-mt-20`) and by both products pages (existing heading and subtitle, left-aligned, `page-col`). Keep both empty-state branches. Delete `CaseStudyCard.astro`.
- [ ] **Step 4: `MissionRow` and `ExperiencesSection`** (`id="experiences"`, `scroll-mt-20`): heading `home.experiences.title`, the `projects` collection sorted by `key` as a `rule-list` of `MissionRow`, then a link to `${prefix}/experiences` with text `home.experiences.more` and an `aria-hidden` ` →`.
- [ ] **Step 5: `PostRow` and `BlogPreviewSection`** (`id="blog"`): heading and subtitle unchanged but left-aligned, three latest posts as a `rule-list` of `PostRow`, then a link to `${prefix}/blog` with `blog.viewAll`. Keep the empty state.
- [ ] **Step 6: Both home pages** render Hero, CaseStudies, Experiences, BlogPreview, in that order. Delete `SectorsSection`, `MetricsSection`, `TechPattern`.
- [ ] **Step 7: Translations.** Add `home.experiences.title` (FR `Expériences`, EN `Experience`) and `home.experiences.more` (FR `Expertises et missions en détail`, EN `Expertise and missions in detail`). Delete `metrics.*`, `sectors.title`, `sectors.subtitle`, `sectors.logos.title`.
- [ ] **Step 8: `check-dist.mjs`.** Remove rules C9 and C13 and fix the header comment's rule range; set C15 and C16 `enabled: true`.
- [ ] **Step 9: Verify** — Run: `npm run build && npx astro check && node scripts/check-dist.mjs && node scripts/check-layout.mjs`. Expected: C15, C16 `pass`, C2 and C12 still `pass`; layout groups `hero`, `hero-wrap`, `no-font` and the two home `anchors` pass (`no-scroll` and `tap-target` may still fail).
- [ ] **Step 10: Empty states.** In `npm run dev`, temporarily replace the list with `[]` in `CaseStudiesSection`, then in `BlogPreviewSection`; confirm each empty text renders in the column; revert both (`git diff` shows no leftover).
- [ ] **Step 11: Commit** — `feat(home): hero line, Réalisations, Expériences and blog as plain centred lists; metrics removed`

### Task 4: Merged Expériences page and redirects

**Files:**
- Modify: `src/pages/experiences.astro`, `src/pages/en/experiences.astro`, `src/components/MissionRow.astro`, `astro.config.mjs`, `src/i18n/translations.ts`, `scripts/check-dist.mjs`
- Delete: `src/pages/expertises.astro`, `src/pages/en/expertises.astro`, `src/components/ProjectCard.astro`, `src/components/CompanyLogoSlider.astro`

**Interfaces:**
- Consumes: `MissionRow` (Task 3), `companies` from `src/consts.ts`, `LINKEDIN_URL`.
- Produces: `MissionRow` with `detail`: also sets `id={project.id}` and `scroll-mt-20` on the root; right cell shows `company · client`, `mission`, `context` (secondary), `Rôle : role`, then a closed `<details>` whose `<summary>` is `projectCard.details` (min-height 44 px, accent colour, focus ring) holding three headed plain lists: tasks, technologies, results.

- [ ] **Step 1: Extend `MissionRow`** as above.
- [ ] **Step 2: Rewrite both experiences pages** (header strip title `experiencesPage.headerTitle`; title and description keep `experiencesPage.pageTitle` / `pageDesc`). One `page-col`, four blocks:
  1. Intro: `<h2>` `expertises.header`; `expertises.subtitle`; one `<p>` joining `sectors.retail_banking`, `insurance`, `payment`, `telecom`, `energy` with ` · `; the LinkedIn `Button` (`data-umami-event="contact-linkedin"`, `data-umami-event-placement="experiences"`).
  2. `<section id="expertises">`: `<h2>` `experiencesPage.expertises.title`; a `rule-list` of five items, each with `data-expertise`: title, the level in small uppercase accent text when non-empty, body. The five are the existing `expertises.vision|project|fullstack|agile|tech` keys. No icons.
  3. `<section id="references">`: `<h2>` `experiencesPage.header`; the projects sorted by `key` as a `rule-list` of `MissionRow detail`.
  4. `<section id="clients">`: `<h2>` `expertises.clients.title`; the `companies` logos as the static row from the old `SectorsSection` (`h-10 w-32 object-contain grayscale opacity-60`, `loading="lazy"`, `alt={c.name}`).
- [ ] **Step 3: Redirects.** In `astro.config.mjs`: `redirects: { "/expertises": "/experiences", "/en/expertises": "/en/experiences" }`. Delete both expertises pages, `ProjectCard.astro`, `CompanyLogoSlider.astro`.
- [ ] **Step 4: Translations.** Add `experiencesPage.expertises.title` (FR `Expertises`, EN `Expertise`) and `projectCard.details` (FR `Tâches, technologies, résultats`, EN `Tasks, technologies, results`). Delete `expertises.pageTitle`, `expertises.pageDesc`, `experiencesPage.subtitle`.
- [ ] **Step 5: Turn on C17 and C18.**
- [ ] **Step 6: Verify** — Run: `npm run build && npx astro check && node scripts/check-dist.mjs && node scripts/check-layout.mjs`. Expected: C11, C17, C18 `pass`; `dist/expertises/index.html` exists; layout groups `anchors` and `tap-target` pass.
- [ ] **Step 7: Commit** — `feat(experiences): one page for expertises and missions; /expertises redirects`

### Task 5: Remaining pages in the column, dead code out

**Files:**
- Modify: `src/pages/blog/index.astro`, `src/pages/en/blog/index.astro`, `src/layouts/BlogPost.astro`, `src/components/case-study/CaseStudyPage.astro`, `src/pages/mentions-legales.astro`, `src/pages/en/legal-notice.astro`, `src/i18n/translations.ts`, `scripts/check-dist.mjs`
- Delete: `src/components/ui/Card.astro`, `src/components/Timeline.astro`, `src/components/TimelineAccordion.astro` (each only if `grep -rn` finds no import)

**Interfaces:**
- Consumes: `page-col`, `rule-list`, `PostRow`.

- [ ] **Step 1: Blog indexes:** one `page-col`, all posts as a `rule-list` of `PostRow`. No `Card`, no `Badge`.
- [ ] **Step 2: `BlogPost.astro`:** wrap the article in `page-col`; the article keeps `prose prose-lg` with `max-w-none` and loses `max-w-3xl mx-auto px-4`.
- [ ] **Step 3: `CaseStudyPage.astro` and both legal pages:** container becomes `page-col`; drop the `bg-white` band; content, Stack badges and `data-case-study` / `data-kind` attributes unchanged.
- [ ] **Step 4: Dead code.** Delete components with no import. Delete every translation key with no reference: for each key, `grep -rn '"<key>"' src --include=*.astro --include=*.tsx --include=*.ts` outside `translations.ts`; keys built dynamically (`sectors.${key}`, `expertises.${id}.title`) count as referenced.
- [ ] **Step 5: Turn on C14.**
- [ ] **Step 6: Verify** — Run: `npm run build && npx astro check && node scripts/check-dist.mjs && node scripts/check-layout.mjs`. Expected: every rule `pass`, `check-dist: ok`; every layout group `pass`.
- [ ] **Step 7: Commit** — `feat(layout): blog, case-study and legal pages in the column; unused components removed`

### Task 6: Gate, docs, pull request

**Files:**
- Modify: `package.json`, `CLAUDE.md`, `docs/architecture/case-studies.md`

- [ ] **Step 1: Wire the layout check into the gate:** `"check": "node scripts/check-dist.mjs && node scripts/check-layout.mjs && node scripts/lighthouse.mjs"`.
- [ ] **Step 2: `CLAUDE.md`:** i18n example routes; the React Islands paragraph about `MetricsSection` (remove); UI components list (remove `Card`); routes table (drop `/expertises`, home is "4 blocks"); SEO sitemap URL count (take the real number from `dist/sitemap-0.xml`); add `check-layout.mjs` to the commands table.
- [ ] **Step 3: `docs/architecture/case-studies.md`:** §3 (the index item is a title, the first paragraph of `problem` and the first paragraph of `built`, no stack); §4 home outline (four blocks; sectors and metrics removed); §7 rule table (remove C9 and C13, add C14–C18 with this plan as their source, mention the layout check). The files under `docs/qa/` are dated QA records: leave them as they are.
- [ ] **Step 4: Full gate** — Run: `npm run build && npx astro check && npm run check`. Expected: `check-dist: ok`, every layout group `pass`, `lighthouse: ok` (all pages ≥ 95 in the four categories).
- [ ] **Step 5: Compare with the mockup** at 1440 and 390 px for `/` and `/experiences`: same order, same alignment. Screenshot both for the PR.
- [ ] **Step 6: Commit and open a draft PR into `v1`** — `docs: centred-column layout in CLAUDE.md and the architecture doc`. PR body: the four founder-visible changes, the list of **[call]** items from the spec, the gate output, the screenshots.
