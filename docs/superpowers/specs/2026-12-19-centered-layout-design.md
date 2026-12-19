# Centred-column layout and merged Expériences page

Date: 2026-12-19. Branch base: `v1`. Mockup: `2026-12-19-centered-layout-mockup.html` in this
folder (open it in a browser; the dark bar at the top switches between the two screens and is not
part of the site).

Lines marked **[call]** were decided by the author of this document, not by the founder. The
founder approved the mockup; anything the mockup shows counts as approved.

## Intent

The founder finds the site too formal and corporate. The complaint is about how the content is
presented, not about colours or CSS tokens: full-width coloured bands, card grids, badge clouds, a
four-number metrics band. The site should read as a plain, centred column of content instead,
with danvega.dev as the reference for that centred layout only (not for tone or wording).

The home tells one story in four steps: what we do, what we are building, what we did before, what
we think.

## Goals

1. Every page's content sits in one narrow column centred in the viewport.
2. The home is: hero line, Réalisations, Expériences, Idées et Opinions, in that order.
3. The hero statement becomes `Architecture - Planification - Conception - Intégration de Systèmes`
   and fits on one line.
4. Réalisations entries show no technologies.
5. The Expertises and Expériences pages become one page.
6. The metrics are removed from the site.

## Non-goals

- No change to colours, design tokens, font, or the dark navy nav/hero/footer.
- No rewriting of existing copy. The only wording changes are the ones listed under "Copy".
- No change to the content model (`blog`, `projects`, `case-studies` collections and their schemas).
- No change to the case-study page's sections or to blog post bodies.
- No new content, images or sections.

## Anti-goals

- Card grids, icon tiles, badge clouds or counters coming back in another form.
- A first-person singular voice. Where new wording is needed, the company speaks as "nous".

## Constraints

- Astro 5 static site on GitHub Pages: no server redirects, only generated pages.
- Bilingual: every change lands in FR and EN (`src/pages/` and `src/pages/en/`), all text through
  `src/i18n/translations.ts`.
- `npm run build`, `npx astro check` and `npm run check` (`scripts/check-dist.mjs` then Lighthouse)
  must pass. Rules that this design touches:
  - C2: both homes keep a LinkedIn link inside `<main>` with `data-umami-event="contact-linkedin"`.
    The hero therefore stays inside `<main>` (the mockup puts it outside; the site must not).
  - C8: no link whose text is only "read more" / "lire la suite".
  - C9 and C13 read the product count on the homes. They are retired (see "Build checks").
  - C11 reads `/experiences/` and `/en/experiences/`: no "À compléter", no two missions with the
    same dates. Each mission's dates must appear once on that page.
  - C12: home `description`, `og:description` and `twitter:description` are equal and non-empty.
    They come from `hero.statement`, so they become the new line.
- Accessibility as in `CLAUDE.md`: WCAG AA contrast, focus-visible rings, 44 px tap targets on
  mobile, `prefers-reduced-motion`.

## Approaches

- **A. Centred home that links onward (chosen by the founder).** The home is one narrow column of
  four blocks, each a short plain list that links to its page. Sub-pages stay and move into the
  same column. Expertises and Expériences merge into one page.
- **B. Everything on the home.** Full expertises and all six missions inline, both old URLs
  pointing at home anchors. Simplest nav, but a very long home, and the `/experiences` build rule
  would have to be rewritten.
- **C. Narrow and reorder only.** Same sections and cards squeezed into a column, no merge.
  Cheapest, but keeps the badges, metrics and card grids the founder objects to.

A was picked because it gives the four-step story on the home without burying it under mission
detail.

## Design

### The column

- One column, `58rem` wide, centred, `1.25rem` side padding, text left-aligned inside it. Used by
  every page's `<main>` content, the home hero, the sub-page header strip, the navbar's inner row
  and the footer's inner row, so the logo, the hero line and the content share one left edge and
  one right edge. The founder asked for this alignment after seeing a hero wider than the page.
- The width is set by the hero line: `58rem` is the width at which the line is one line at a hero
  size. If the real font (Inter) needs a slightly different width to keep the line at about
  `1.75rem`, adjust the column, not the alignment.
- Sections no longer alternate `bg-white` / `bg-surface` bands. Page background is `--color-bg`;
  blocks are separated by spacing, lists by hairline rules, as in the mockup.
- List pattern used everywhere: a `<ul>` with a top rule and a bottom rule under each item. Dated
  lists use two columns from `40rem` up (date on the left, about `11.5rem`; content on the right)
  and stack on phones.
- Existing `reveal` / `animate-on-scroll` entrance animations may stay on blocks. **[call]**

### Navbar and footer

- Nav has three links: `Réalisations`, `Expériences`, `Idées & Opinions`, plus the FR/EN switch.
- Desktop order is today's: logo on the column's left edge; the three links then the FR/EN switch
  grouped on the right. The switch's right edge is the column's right edge, the same vertical as
  the end of the hero line and of the content. The founder tried the links on the left and asked
  for them back on the right, with FR/EN inside the centred layout.
- Phones keep the existing hamburger menu, with the switch inside it as today (the mockup shows
  the switch outside the menu on phones; that is not a requirement).
- The logo stays the existing `Gt` mark; the mockup's "Gambetech" wordmark is a placeholder.
  - Réalisations and Idées & Opinions keep today's behaviour (anchor on the home, page elsewhere).
  - Expériences always goes to the merged page (`/experiences`, `/en/experiences`). **[call]**
- `MobileMenu.tsx` takes its links as props from `Navbar.astro`, so it follows.
- Footer: the Expertises link is removed; the Expériences link stays. The rest of the footer's
  content is unchanged; only its inner width follows the column. Whether the three footer columns
  stay as columns or stack inside the narrower width is left to the builder.

### Home (`/`, `/en/`)

1. **Hero.** Navy as today, shorter. The statement is the `<h1>`, left-aligned in the column,
   followed by the existing LinkedIn button (same Umami attributes), also on the column's left
   edge.
   - From `48rem` viewport width up: `white-space: nowrap`, and the font size follows the column
     width so the line spans the column from edge to edge at every width: its right edge lands on
     the column's right edge, under the FR/EN switch. The mockup embeds the site's Inter file and
     fits the line with a few lines of script. The site does it in CSS: the size container is the
     column's content box (`55.5rem`, the `58rem` column minus its side padding), and the font
     size is `3.1cqw` in French and `3.82cqw` in English. Measured in Inter weight 600, the French
     line is `32.248em` wide and the English `26.152em`; the site self-hosts Inter, so the factors
     are deterministic, and `scripts/check-layout.mjs` fails if the copy changes without them.
   - Below `48rem` the line wraps: 67 characters cannot fit on one line of a phone at a readable
     size. The founder asked for one line and has seen it on desktop; wrapping on phones is a
     **[call]**. Make it wrap between terms, never leaving a line that starts with the " - "
     separator (the mockup does not handle this; the real page should).
2. **Réalisations** (`id="realisations"`). Heading `Réalisations`. One entry per published case
   study, in today's order (`getPublishedCaseStudies()`):
   - title, linking to the case-study page;
   - the case study's `summary` (« En bref »), whole. *Changed on 20 Dec 2026 by the founder: the entry
     first showed the first paragraph of `problem` and of `built`; each case study now carries a short
     introduction of its own and no list cuts the other sections.*
   - No stack, no card, no grid. Empty state text unchanged.
3. **Expériences.** Heading `Expériences`. The six `projects` entries sorted by `key`, each as a
   dated row: `duration`, then `company · client`, then `mission`. Under the list, a link to the
   merged page: `Expertises et missions en détail →`.
   - The `projects` collection is French only, so these rows are French on `/en/` too, as the
     missions already are on `/en/experiences` today. Render them as they are; translating them
     is new content and out of scope. **[call]**
4. **Idées et Opinions** (`id="blog"`). Heading and subtitle unchanged. The three latest posts as
   dated rows: date, title (link), description. The post's language stays visible as plain text
   next to the date (for example `6 mai 2025 · EN`) instead of a badge. **[call]** Under the list,
   a link to the blog index using the existing `blog.viewAll` text.

Removed from the home: `SectorsSection` (sector badges and client logos) and `MetricsSection`.

### Merged page (`/experiences`, `/en/experiences`)

Header strip title: `Expériences`. Then, top to bottom, all existing text:

1. **Intro.** `expertises.header` ("15+ années d'expérience") as heading, `expertises.subtitle`
   under it, the five sectors as one line of text separated by " · ", and the LinkedIn button
   (`data-umami-event-placement="experiences"`).
   - The five sectors are the list on today's Expertises page (it includes Énergie), not the
     four-item `SECTORS` constant.
   - `experiencesPage.subtitle` ("15+ années d'expérience dans des secteurs stratégiques") is
     dropped and its key deleted: it repeats the intro heading. **[call]**
2. **Expertises.** Heading `Expertises`. The five expertises as a plain list: title, level in
   small accent capitals after the title when there is one, body under it. No icons, no cards.
3. **Références professionnelles** (existing `experiencesPage.header`). The six missions sorted by
   `key`, each a dated row that keeps its `id` anchor:
   - always visible: `duration`, `company · client`, `mission`, `context`, `Rôle : role`;
   - inside a native `<details>` labelled `Tâches, technologies, résultats`: the three lists, with
     technologies as a plain list, not badges. Closed by default. **[call]** (The mockup shows the
     first one open only to show both states.)
4. **Clients et partenaires.** The existing logos as a static greyscale row (the wall used on the
   home today, legible at 375 px), not the slider. **[call]**

Page `<title>` and meta description keep the existing `experiencesPage.*` values.

### Old Expertises URLs

`/expertises` and `/en/expertises` stop being pages and redirect to `/experiences` and
`/en/experiences` through Astro's `redirects` config (a generated meta-refresh page, the only
option on GitHub Pages). **[call]** The redirect pages must not appear in the sitemap.

### Other pages

- **Products index** (`/products`, `/en/products`): the column, existing heading and subtitle,
  entries rendered exactly like the home's Réalisations entries (one shared component).
- **Case-study page**: content unchanged, including its Stack section and that section's badge
  pills; container and header strip follow the column. The founder asked to remove technologies
  from the Réalisations entries only. **[call]**
- **Blog index**: the same dated-row list as the home block, for all posts.
- **Blog post** and **legal pages**: container and header strip follow the column; content
  unchanged. `prose` styling stays.

### Copy

- `hero.statement` FR: `Architecture - Planification - Conception - Intégration de Systèmes`.
- `hero.statement` EN: `Architecture - Planning - Design - Systems Integration`. **[call]**
- Home block headings: FR `Réalisations`, `Expériences`, `Idées et Opinions`; EN `Work`,
  `Experience`, `Ideas and Opinions` (the blog heading keeps its existing `blog.title` text in
  both languages; "Ideas & Opinions" is the nav label).
- New link text: FR `Expertises et missions en détail`; EN `Expertise and missions in detail`.
  **[call]**
- New `<details>` label: FR `Tâches, technologies, résultats`; EN `Tasks, technologies, results`.
  **[call]**
- Everything else reuses existing keys. Keys that end up unused are deleted.

### Build checks

- C9 (`data-product-count` on the homes) and C13 (visible product count equals it) exist only for
  the metrics band. Remove both rules from `scripts/check-dist.mjs` along with the band, and update
  the docs under `docs/` that describe them. The founder was told these two checks go with the
  metrics.
- All other rules stay on and must pass unchanged.

### Documentation

Update `CLAUDE.md` (routes table, the "7 sections" home, the MetricsSection paragraph, the UI
components list if components are deleted) and `docs/architecture/case-studies.md` §3 (the card no
longer shows the stack and now shows the first paragraph of `built`).

## Left to the builder

- Tailwind expression of the column (utility, `@theme` token or a small layout component).
- Which components to delete once unused (`SectorsSection`, `MetricsSection`, `TechPattern`,
  `CompanyLogoSlider`, `ProjectCard`, `Card`, and the already unused `Timeline*`): delete whatever
  has no remaining import. `Badge` stays, for the case-study page.
- Naming of new components and translation keys.
- Exact spacing and type sizes, taking the mockup as the target.
- Footer column arrangement inside the narrower width.

## Verification

- `npm run build`, `npx astro check`, `npm run check` all pass.
- At 1920, 1440, 1024 and 768 px the hero line is on one line; its left edge is on the same
  vertical as the logo and the content, and its right edge on the same vertical as the FR/EN
  switch and the content's right edge, within 2 px. At 390 px it wraps without a line that starts
  with a separator.
- No page has horizontal scroll at 375 px.
- `/expertises` and `/en/expertises` land on the merged page; neither is in the sitemap.
- No Réalisations entry on the home or the products index shows a technology.
- FR and EN versions of every changed page match in structure.
