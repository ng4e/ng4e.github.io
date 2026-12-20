# WEB-QA-10 — NMT case study against FR-02 and FR-06

Checked 20 Dec 2026 on branch `impl/web-qa-10`, based on `v1`-line commit `95ccae3` (merge of PR #72).
The brief said `6789fc3`; the branch was created from `95ccae3`, which has `6789fc3` in its history.
Node 22.14.0, npm 11.16.0.
This QA session is independent of the session that wrote WEB-IMPL-10 (PR #68).
Every result comes from a fresh `npm ci` and `npm run build`.
Throwaway scripts are in `/tmp/qa/`, outside the repo: `wq10-read.mjs` (extracts and compares a page with
`nmt.yaml`), `wq10-neg.mjs` (negative tests on copies in `/tmp/qa/neg/`), `wq10-home.mjs` (home and `/products`).

Spec quoted:

- FR-02 (`prd.md` line 214): "Given a case-study entry, when the site builds, then it has every required section and both FR and EN versions — else `astro build` fails. It renders at its fixed URL."
- FR-06 (`prd.md` line 221): "Given each product case study, then its live-product link returns 2xx or 3xx and carries `data-umami-event="open-product"`".

The spec and the brief did not disagree. NMT has no live link by design (see §4), so FR-06 does not apply to it.
Shell notes: chained commands, `mkdir` and `git rev-parse` were refused, so the steps were run one command at a time;
the `/tmp/qa` scripts were created with the file-writing tool instead of `mkdir`.

## 1. Build

```
$ npm ci          (exit 0; npm warns that sharp's install script is not approved)
$ npm run build
  ├─ /en/work/nmt/index.html
  └─ /realisations/nmt/index.html
[build] 24 page(s) built in 5.49s
[build] Complete!
$ find dist -iname "*exemple*"
(no output)
```

Both NMT pages are in the route list. No `exemple` page exists in `dist/`.
(`check-dist` later counts 26 pages in `dist/`; the two extra are the `/expertises` and `/en/expertises` redirect pages.)

**PASS**

## 2. Sections, FR and EN

`node /tmp/qa/wq10-read.mjs <repo>` compares each field of `nmt.yaml` with the page (one comparison per paragraph).

```
FR  lang fr  <title> "NMT — l'arbre généalogique et le journal de gratitude de ma famille | GambeTech"  h1 = title field
    h2: En bref | Le problème | Ce qui a été construit | Ce qui tourne en production | Stack | Rôle | Usage de l'IA
EN  lang en  <title> "NMT — my family's tree and gratitude journal | GambeTech"  h1 = title field
    h2: In short | The problem | What was built | What runs in production | Stack | Role | How AI was used
both: problem 2/2, built 2/2, production 2/2, role 1/1, ai 2/2 paragraphs verbatim in <main>
both: summary section holds the whole summary; meta description = summary (FR 154 chars, EN 155, cut with « … »)
both: stack = 9 items, equal to the YAML, same order
RESULT 0 failure(s)
```

Six content sections plus the summary, in both languages. The only other text on each page is the LinkedIn button
(« Parler d'un projet sur LinkedIn » / "Talk about a project on LinkedIn").

**PASS**

## 3. (merged into §2)

The brief's step 3 is §2 above.

## 4. Live link and events

a. Both pages: `data-live-link` 0, `data-umami-event="open-product"` 0, no `<a>` inside `<main>` other than the LinkedIn button
(no Google Play, no store, no product site).
The rule that allows it: `src/content.config.ts:90-95` ("NMT has no public web page … only nmt may omit it") and the skip of
`slug === "nmt"` in `check-dist.mjs` C5. The PO decision log (12 Oct 2026) records "no live link".
FR-06 is not applicable to NMT. It is not a PASS and not a FAIL.

**N/A by design**

b. LinkedIn, each page: 2 anchors, both `href="https://www.linkedin.com/in/samuelmolu/"` with
`data-umami-event="contact-linkedin"`; placements `case-study` (one, in `<main>`) and `footer` (one).

**PASS**

c. `grep -rniE "nicolasgamberini|nicogambe" dist/` printed nothing.

**PASS**

d. FR-06 where a live link exists (secondary evidence, from the gate's C5, network available):

```
C5  https://lingerieafrica.pro -> 308
C5  https://games.pirien.com -> 200
C5  https://pronocdm.vercel.app -> 200
C5  https://getsp.sportifs-prometteurs.org -> 302
C5  pass product case studies have one live link with its event, and it answers
```

All four are 2xx or 3xx. This is the repo's script, not a `curl`; redirect targets were not seen.

**PASS** (for the four other products; secondary evidence)

e. Negative tests: copies of the two pages in `/tmp/qa/neg/`, one change each, checked with my own script
(`check-dist.mjs` takes a directory but also applies site-wide rules to a two-page copy, so it was not used). Repo and `dist/` untouched.

```
(i)   live link <a data-live-link href="https://example.com"> added, no event   exit 1
      FAIL data-live-link count = 1 ; FAIL external product/store links in <main>: https://example.com
(ii)  case-study LinkedIn href changed to /in/nicogambe/                         exit 1
      FAIL linkedin anchor ok ; FAIL no banned name ; FAIL external links in <main>
(iii) contact-linkedin removed from the case-study button                        exit 1
      FAIL linkedin anchor ok, placement=case-study
```

Each change is reported as a failure; the unaltered pages gave 0 failures (§2).

**PASS**

## 5. Lighthouse

From the gate (`scripts/lighthouse.mjs`, mobile preset, threshold 95, 12 pages), which prints the four scores:

```
pass /realisations/nmt/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/nmt/       performance 99 · accessibility 100 · best-practices 100 · seo 100
```

All ≥ 95. No second run was made.

**PASS**

## 6. Home and `/products`

`node /tmp/qa/wq10-home.mjs <repo>`:

```
index.html, products/index.html:        entries: annuaire-lingerie-africa, sportifs-prometteurs, pronocdm, pirien-games, nmt
en/index.html, en/products/index.html:  same order
nmt = 5 of 5 on all four pages
FR pages: link /realisations/nmt/    EN pages: link /en/work/nmt/
text = title, then the whole summary of the page's language (ends with the full YAML summary: true, all four)
data-product-count|chiffres occurrences: 0 on all four
$ grep -c -E "data-product-count|chiffres" dist/index.html dist/en/index.html
dist/en/index.html:0   dist/index.html:0
```

The product count is not checked (it left with the metrics band, PR #58); there is none on either home.

**PASS**

## 7. EN against FR

Method: `nmt.yaml` holds both texts; each FR sentence is paired with its EN sentence. Sentence counts match field by field.

| # | EN sentence | FR source | Verdict |
|---|---|---|---|
| title | NMT — my family's tree and gratitude journal | NMT — l'arbre généalogique et le journal de gratitude de ma famille | loosened ("généalogique" dropped) |
| s1 | NMT is a mobile app for Bamoun families and their diaspora: a family tree to know “who is who”, and a gratitude journal. | NMT est une application mobile pour les familles bamoun et leur diaspora : un arbre généalogique pour savoir « qui est qui », et un journal de gratitude. | faithful |
| s2 | It is under construction: the server runs in pre-production and distribution is in internal testing on Google Play. | Elle est en construction : le serveur tourne en préproduction et la diffusion est en test interne sur Google Play. | faithful |
| p1 | In Bamoun families from Foumban, in Cameroon, and in their diaspora, the family's memory goes through a WhatsApp group. | Dans les familles bamoun de Foumban, au Cameroun, et dans leur diaspora, la mémoire de la famille passe par un groupe WhatsApp. | faithful |
| p2 | Memories are kept there, then posted again on fixed dates: the anniversary of a death, success at school, a degree. | Les mémoires y sont gardées, puis republiées à dates fixes : anniversaire d'un décès, réussite scolaire, diplôme. | faithful |
| p3 | What is missing is the “who is who”. | Ce qui manque, c'est le « qui est qui ». | faithful |
| p4 | The youngest and those who live far away cannot link a face to a person and to their family tie. | Les plus jeunes et ceux qui vivent loin ne savent pas relier un visage à une personne et à son lien de parenté. | faithful |
| p5 | Attempts to put things in order did not last: a tree drawn on paper, a spreadsheet, a shared photo album. | Les essais pour mettre de l'ordre n'ont pas tenu : un arbre dessiné sur papier, un tableur, un album photo partagé. | faithful |
| p6 | None of them reached the whole family. | Aucun n'a atteint toute la famille. | faithful |
| b1 | NGAMBEKET Moving Together is a mobile app and its server. | NGAMBEKET Moving Together est une application mobile et son serveur. | faithful |
| b2 | The phone is used to manage the tree, the gratitude journal and the alerts. | Le téléphone permet de gérer l'arbre, le journal de gratitude, les alertes. | faithful |
| b3 | The server deduces the ties: parents, spouse, generation. | Le serveur déduit les liens : parents, conjoint, génération. | faithful |
| b4 | The server follows a hexagonal architecture, split by domain: authentication, users, family, journal, alerts. | Le serveur suit une architecture hexagonale, découpée par domaine : authentification, utilisateurs, famille, journal, alertes. | faithful (five domains, same order) |
| b5 | ArchUnit tests check that the boundaries between the domains are respected. | Des tests ArchUnit vérifient que les frontières des différents domaines sont respectés. | faithful (FR has an agreement typo, see findings) |
| pr1 | NMT is under construction. | NMT est en construction. | faithful |
| pr2 | The server runs in pre-production: a Docker container on an Oracle Cloud machine, behind Caddy Web Server. | Le serveur tourne en préproduction : un conteneur Docker sur une machine Oracle Cloud, derrière Caddy Web Server. | faithful |
| pr3 | The PostgreSQL database and the photos are at Supabase, in Ireland. | La base PostgreSQL et les photos sont chez Supabase, en Irlande. | faithful |
| pr4 | Distribution is in internal testing on Google Play. | La diffusion en test interne sur Google Play. | loosened (FR has no verb; EN supplies "is") |
| r1 | NMT is a GambeTech product, carried with the Pirien association. | NMT est un produit de GambeTech, porté avec l'association Pirien. | faithful (literal; "carried" is a calque of "porté") |
| r2 | GambeTech handled the whole technical side: product framing, architecture, development, deployment and testing on devices. | GambeTech a tenu toute la partie technique : cadrage du produit, architecture, développement, déploiement et essais sur terminaux. | faithful |
| a1 | AI was used for all of the design and the building. | L'IA a servi à toute la conception et la construction. | faithful |
| a2 | The screens, the visual identity and the logo were designed with Claude Design. | Les écrans, la charte graphique et le logo ont été conçus avec Claude Design. | loosened ("charte graphique" → "visual identity") |
| a3 | The framing and the fixes are done by agents, launched by GambeTech's in-house orchestrator or in Claude Code sessions. | Le cadrage, les corrections sont faites par des agents, lancés par l'orchestrateur maison de GambeTech ou dans des sessions Claude Code. | faithful |
| stack | 9 items | 9 items, same order; "codes SMS" → "SMS codes", "compatible S3" → "S3-compatible", "Docker et Caddy" → "Docker and Caddy" | faithful |

Facts checked in both languages: Foumban, Cameroon, WhatsApp, the five domains, ArchUnit, Docker, Oracle Cloud,
Caddy, PostgreSQL and photos at Supabase in Ireland, Google Play internal test, Pirien association, Claude Design,
Spring Boot 4 (Java 21). There is no other number in the text. No number or fact differs.

Added (no FR source): **0**. Dropped: **0**. Loosened: **3** (title, pr4, a2). Wording is not changed.

Summary fidelity (D7): every fact of the FR summary (Bamoun families and diaspora, tree, « qui est qui », gratitude
journal, under construction, pre-production server, internal test on Google Play) is in the FR text of the same entry,
and the EN summary follows the FR one. The summary is not yet read by the founder.

**PASS** (0 added, 0 dropped, 3 loosened; no number or fact unsupported)

## 8. Neighbours

- `/en/work/nmt/` has no French sentence, and the FR page has no English sentence: every paragraph is verbatim from its own language block, headings and the LinkedIn button are in the page's language. **PASS**
- `dist/sitemap-0.xml` lists `https://gambetech.com/en/work/nmt/` and `https://gambetech.com/realisations/nmt/`. **PASS**
- Canonical: FR `https://gambetech.com/realisations/nmt/`, EN `https://gambetech.com/en/work/nmt/`. hreflang on both pages: `fr` → FR page, `en` → EN page, `x-default` → FR page. **PASS**

## 9. Gate

`npx astro check`, then `npm run build`, then `npm run --if-present check`, run one after another. Tail:

```
Result (43 files): - 0 errors - 0 warnings - 1 hint
[build] 24 page(s) built in 5.49s
check-dist: 26 pages in dist
C1  pass  C2  pass  C3  pass  C4  pass
C5  https://lingerieafrica.pro -> 308 / https://games.pirien.com -> 200 / https://pronocdm.vercel.app -> 200 / https://getsp.sportifs-prometteurs.org -> 302
C5  pass product case studies have one live link with its event, and it answers
C6  pass  C7  pass  C8  pass  C10 pass  C11 pass  C12 pass  C14 pass  C15 pass  C16 pass  C17 pass  C18 pass  C19 pass
check-dist: ok
check-layout: pass local-only, hero, hero-wrap, no-scroll, no-font, anchors, nav-solid, menu, tap-target -> check-layout: ok
lighthouse: mobile preset, threshold 95, 12 page(s)
pass /  99/100/100/100      pass /en/  99/100/100/100
pass /realisations/annuaire-lingerie-africa/  99/100/100/100   pass /en/work/annuaire-lingerie-africa/  99/100/100/100
pass /realisations/sportifs-prometteurs/      99/100/100/100   pass /en/work/sportifs-prometteurs/      99/100/100/100
pass /realisations/pronocdm/                  99/100/100/100   pass /en/work/pronocdm/                  99/100/100/100
pass /realisations/pirien-games/              99/100/100/100   pass /en/work/pirien-games/              99/100/100/100
pass /realisations/nmt/                       99/100/100/100   pass /en/work/nmt/                       99/100/100/100
lighthouse: ok
```

(Lighthouse columns: performance / accessibility / best-practices / seo.) No C-rule is `off`. Rules C9 and C13 no longer exist.

**PASS** — green.

## Summary

| # | Check | Result |
|---|---|---|
| 1 | Build, both NMT pages present, no `exemple` | PASS |
| 2 | Sections and text, FR and EN, equal to the YAML | PASS |
| 4a | Live link (FR-06) | N/A by design |
| 4b–c | LinkedIn href and event, banned names | PASS |
| 4d | Other four products' live links (C5, secondary) | PASS |
| 4e | Negative tests fail as they should | PASS |
| 5 | Lighthouse ≥ 95, both pages (99/100/100/100) | PASS |
| 6 | Home and `/products`: fifth entry, whole summary, no count | PASS |
| 7 | EN against FR: 0 added, 0 dropped, 3 loosened | PASS |
| 8 | Neighbours: language, sitemap, canonical, hreflang | PASS |
| 9 | Gate | PASS |

**Overall: PASS** (FR-02 met; FR-06 not applicable to NMT; nothing NOT RUN).

## Findings, not fixed

1. NMT has no live link by design (`content.config.ts:90-95`, C5 skip). FR-06 cannot be checked on it until it has a public page.
2. FR typos: « frontières … respectés » (should be « respectées »); « La diffusion en test interne sur Google Play. » has no verb; « Le cadrage, les corrections sont faites » reads as a list without « et ». The EN supplies the verb in the second case.
3. EN wording for the founder: title drops "généalogique"; "charte graphique" → "visual identity"; "porté avec" → "carried with" is a calque.
4. The `summary` (« En bref ») is an agent draft of 20 Dec 2026, not yet read by the founder, FR and EN. Checked for fidelity only.
5. Open points relayed from the WEB-IMPL-10 PR, not verified: Google Play listing status ("internal test"); « porté avec l'association Pirien » wording; the full app name « NGAMBEKET Moving Together » is in the first line of `built` (FR and EN) and contains the founder's family name; C3 does not match it.
6. Stale spec line: `docs/architecture/case-studies.md` line 143 says "since 20 Dec 2026 only NMT is still out" of the product index. NMT is in now.
7. The brief said `git grep -E "data-product-count|chiffres" -- src scripts` finds nothing. It finds `scripts/check-dist.mjs:374-375` (rule C15, which bans them on the home) and the word « chiffres » in `pronocdm.yaml:21` ("code à quatre chiffres"). Neither is a count on the home; the built homes have 0 occurrences.
8. Accessibility is 100 on both NMT pages in this run, not 95 as in WEB-QA-06. No score equals 95.
9. C5 gave 302 for `getsp.sportifs-prometteurs.org` and 308 for `lingerieafrica.pro`; both pass, targets not followed.
10. `npm ci` warns that `sharp`'s install script is not approved (`npm approve-scripts`). The build works.
