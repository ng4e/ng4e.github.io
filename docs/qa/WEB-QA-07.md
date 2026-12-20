# WEB-QA-07 — PronoCDM case study end to end against FR-02 and FR-06

Checked 20 Dec 2026 on branch `impl/web-qa-07`, based on `v1` at `8329f73` (PR #64 merged on top of WEB-IMPL-07, PR #62).
Spec: PRD FR-02 and FR-06 (relayed in the brief) and `docs/architecture/case-studies.md`. Node 22.14.0, npm 11.16.0.
This QA session is independent of the session that wrote WEB-IMPL-07. Every result comes from a fresh
`npm ci` and `npm run build` (22 pages, exit 0). The pages were read with throwaway Node scripts kept
outside the repo in `/tmp/qa/` (`read.mjs`, `verify.mjs`, `home.mjs`, `negative.mjs`, `facts.mjs`):
they read `dist/` and `src/content/case-studies/pronocdm.yaml`, and `translations.ts` for the headings.
The spec and the brief did not disagree anywhere. The founder's rulings of 20 Dec 2026 are not reported as defects.

## 1. Build

```
$ git log -1 --format=%h
8329f73
$ npm run build
[build] 22 page(s) built in 5.57s
[build] Complete!      (exit 0 as far as the output shows; no error line)
$ find dist -iname '*exemple*'
(no output)
$ ls dist/realisations/pronocdm dist/en/work/pronocdm
dist/en/work/pronocdm:      index.html
dist/realisations/pronocdm: index.html
```

22 pages, as the PO log said. Both PronoCDM pages are in the build route list. No `exemple` page exists
in `dist/`: the draft fixture is not built.

**PASS**

## 2. Sections, FR and EN

`node /tmp/qa/verify.mjs <repo> <repo>/dist` compares each YAML field with the `<main>` text
(whitespace normalised, one comparison per paragraph).

```
FR  <html lang="fr">  title "PronoCDM — pronostics entre potes | GambeTech"  one h1 = YAML title
    h2: En bref | Le problème | Ce qui a été construit | Ce qui tourne en production | Stack | Rôle | Usage de l'IA
EN  <html lang="en">  title "PronoCDM — predictions between friends | GambeTech"  one h1 = YAML title
    h2: In short | The problem | What was built | What runs in production | Stack | Role | How AI was used
both: summary verbatim inside data-case-study-summary
both: problem 3/3, built 10/10, production 3/3, role 4/4, ai 4/4 → 24/24 paragraphs verbatim (+ summary)
both: stack = 10 items, equal to the YAML, same order
both: main text = YAML + the seven headings + the two button labels, and nothing else
RESULT 44 checks, 0 failure(s)      (22 per page)
```

**PASS**

## 3. Live link: markup

```
FR  exactly one a[data-live-link]: href="https://pronocdm.vercel.app" (= liveUrl)
    data-umami-event="open-product"  data-umami-event-slug="pronocdm"
EN  same
```

**PASS**

## 4. Live link: answers

The brief's command was refused by the shell's permission list, so it was **not run**:

```
$ curl -sSIL -o /dev/null -w '%{http_code} %{url_effective}\n' https://pronocdm.vercel.app
Permission to use Bash with command curl ... has been denied.
```

I did not route around it. The repo's rule C5 (run in the gate, §10) made the same request from this machine:

```
C5  https://pronocdm.vercel.app -> 200
```

200 is a 2xx, which FR-06 accepts. This is secondary evidence from the repo script, not from the brief's command.

**NOT RUN** for `curl` as written; **PASS** by C5 (200), secondary.

## 5. LinkedIn, GitHub, banned names

```
$ grep -rniE 'nicolasgamberini|nicogambe' dist/
(no output: none)
```

On each page `verify.mjs` found two `linkedin.com` anchors: the case-study button
(`data-umami-event-placement="case-study"`) and the footer one (`placement="footer"`). Both have
`href="https://www.linkedin.com/in/samuelmolu/"` and `data-umami-event="contact-linkedin"`.
One `github.com` anchor per page, `href="https://github.com/ng4e"`.

**PASS**

## 6. Home, products, sitemap

`node /tmp/qa/home.mjs <repo> <repo>/dist`:

```
index.html, en/index.html, products/index.html, en/products/index.html
  entries in order: annuaire-lingerie-africa, sportifs-prometteurs, pronocdm, pirien-games
  <article data-case-study-entry="pronocdm"> once; third; one link (/realisations/pronocdm/ or /en/work/pronocdm/);
  title shown; one <p> equal to the YAML summary, whole
both homes: no data-product-count, no data-metric, no id="chiffres", no id="secteurs",
  no Counter island, no "Produits" / "Products" label
sitemap-0.xml: <loc>https://gambetech.com/realisations/pronocdm/</loc> and <loc>https://gambetech.com/en/work/pronocdm/</loc>
FR page: canonical = itself; hreflang fr → FR page, en → EN page, x-default → FR page
EN page: canonical = itself; same hreflang set
RESULT 0 failure(s)
```

Where the order comes from: `src/lib/case-studies.ts`, `getPublishedCaseStudies()` sorts products before
missions, then by `order`. The YAML has `order: 3`; the neighbours have 1, 2 and 4. No count is checked
(the count left the home on 19 Dec 2026).

**PASS**

## 7. Meta description

```
FR  <meta name="description" content="PronoCDM est une application de pronostics entre amis pour la Coupe du monde 2026 : on rejoint un groupe sans créer de compte, les pronostics se ferment a…">
EN  <meta name="description" content="PronoCDM is a prediction application between friends for the 2026 World Cup: you join a group without creating an account, predictions close at kick-off a…">
```

Both are the summary cut at 154 characters plus « … », as the brief expected. Neither is empty. The cut
falls inside a word (« a… », "a…" for "at kick-off"). A finding, not a FAIL.

**PASS** (with finding 2)

## 8. The checks can fail

`node /tmp/qa/negative.mjs <repo>` copies the two PronoCDM pages into `/tmp/qa/dist-neg/<case>/`,
alters one thing, and runs `verify.mjs` on the copy. The real `dist/` and the repo are untouched.

```
control: unaltered copy                                   exit 0   0 failure(s)
(a) FR: data-umami-event="open-product" removed           exit 1   FAIL live data-umami-event="open-product"
(b) EN: live href -> https://pronocdm.example             exit 1   FAIL live href = liveUrl
(c) FR: case-study LinkedIn href -> /in/nicogambe/        exit 1   FAIL every linkedin href = ... ; FAIL no nicolasgamberini / nicogambe
(d) EN: contact-linkedin removed from the case-study btn  exit 1   FAIL every linkedin has data-umami-event="contact-linkedin"
(e) EN: nicolasgamberini injected in a comment            exit 1   FAIL no nicolasgamberini / nicogambe
(f) FR: 297 -> 298 predictions                            exit 1   FAIL production 2/3 paragraphs verbatim ; FAIL main text = YAML ...
(g) EN: one <h2> removed (What runs in production)        exit 1   FAIL h2 list and order ; 3 more
```

Each alteration applied (the script prints a warning otherwise) and each is reported as a failure.
Optional `check-dist.mjs <dir>` on a copy: not run. A copy of two pages lacks the other 22 pages, so the
rules would fail for reasons unrelated to the alteration.

**PASS**

## 9. Lighthouse

From the gate run (`node scripts/lighthouse.mjs`; mobile preset, threshold 95, 10 pages). No separate CLI run.

```
pass /realisations/pronocdm/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/pronocdm/       performance 99 · accessibility 100 · best-practices 100 · seo 100
(context) the other 8 pages: performance 99, accessibility 100, best-practices 100, seo 100 each
```

Both PronoCDM pages are ≥ 95 in all four categories.

**PASS**

## 10. EN against FR

Method: both texts are in `pronocdm.yaml`. `facts.mjs` split each field into sentences and compared digits.
Sentence counts match field by field (title 1/1, summary 2/2, problem 4/4, built 17/17, production 6/6,
role 7/7, ai 5/5) and the digit sequences are identical, except "8" vs "8:00" for the same time
(« 8 h UTC » / "8:00 UTC"). Facts checked in both languages, by script and by eye: 2026 World Cup;
10 June 2026 and 4 June; four-digit group code; 3 points exact score / 1 point right result; 104 matches,
openfootball, daily import at 8 h / 8:00 UTC; about 250 unit tests and 11 e2e; 5 groups, 13 players,
3 founder's profiles, 297 predictions; six weeks; probe every 5 minutes, weekly backup with tested
restore; 3 June to 13 September 2026, 221 commits, 29 merged pull requests; 177 of 221 commits
co-authored; PR #27 and #28, "two tasks"; stack 10 vs 10, same order. All match.

| # | EN sentence | FR source | Verdict |
|---|---|---|---|
| title | PronoCDM — predictions between friends | PronoCDM — pronostics entre potes | faithful ("potes" is more casual than "friends") |
| s1 | PronoCDM is a prediction application between friends for the 2026 World Cup: you join a group without creating an account, predictions close at kick-off and points are calculated automatically. | PronoCDM est une application de pronostics entre amis pour la Coupe du monde 2026 : on rejoint un groupe sans créer de compte, les pronostics se ferment au coup d'envoi et les points se calculent seuls. | faithful |
| s2 | It has been online since 10 June 2026. | Elle est en ligne depuis le 10 juin 2026. | faithful |
| p1 | For the 2026 World Cup, we wanted a prediction contest between friends. | Pour la Coupe du monde 2026, nous voulions un concours de pronostics entre amis. | faithful |
| p2 | The mainstream application everyone used shows advertising and requires an account. | L'application grand public que tout le monde utilisait affiche de la publicité et impose un compte. | faithful |
| p3 | Colleagues complained about it, without leaving it. | Des collègues s'en plaignaient, sans pour autant la quitter. | faithful |
| p4 | A simple application was needed: you join a group without creating an account; predictions close at kick-off; points are calculated automatically. | Il fallait une application simple : on rejoint un groupe sans créer de compte ; les pronostics se ferment au coup d'envoi ; les points se calculent seuls. | faithful |
| b1 | PronoCDM is a web application in French, designed for the phone first. | PronoCDM est une application web en français, conçue d'abord pour le téléphone. | faithful |
| b2 | You create a group, or join one, with a nickname and a four-digit code, without an account. | On crée un groupe, ou on le rejoint, avec un pseudo et un code à quatre chiffres, sans compte. | faithful |
| b3 | Each match is a card in a feed. | Chaque match est une carte dans un fil. | faithful |
| b4 | You set the score with + and − buttons, and the prediction is saved automatically. | On règle le score avec des boutons + et −, le pronostic s'enregistre seul. | faithful |
| b5 | A prediction can be changed until kick-off. | Un pronostic reste modifiable jusqu'au coup d'envoi. | faithful |
| b6 | After that, the server refuses it. | Ensuite, le serveur le refuse. | faithful |
| b7 | The ranking gives 3 points for an exact score, 1 point for the right result. | Le classement donne 3 points pour un score exact, 1 point pour le bon résultat. | faithful |
| b8 | A second ranking, "Depuis mon arrivée" ("since I joined"), compares players who joined during the tournament on only the matches they could play. | Un second classement, « Depuis mon arrivée », compare les joueurs arrivés en cours de tournoi sur les seuls matchs qu'ils pouvaient jouer. | added: the gloss ("since I joined") has no FR source; the rest is faithful |
| b9 | It was added at a player's request. | Il a été ajouté à la demande d'un joueur. | faithful |
| b10 | Sharing sends a link that pre-fills the group code. | Le partage envoie un lien qui pré-remplit le code du groupe. | faithful |
| b11 | An e-mail account remains optional. | Un compte par e-mail reste facultatif. | faithful |
| b12 | It is used to find your predictions on another device. | Il sert à retrouver ses pronostics sur un autre appareil. | faithful |
| b13 | The 104 matches and their results come from openfootball, a public database. | Les 104 matchs et leurs résultats viennent d'openfootball, une base publique. | faithful |
| b14 | A scheduled job imports them every day at 8:00 UTC. | Une tâche planifiée les importe chaque jour à 8 h UTC. | faithful |
| b15 | The code follows a hexagonal architecture: the rules (deadline, points, codes) depend neither on the database nor on the interface. | Le code suit une architecture hexagonale : les règles (délai, points, codes) ne dépendent ni de la base, ni de l'interface. | faithful |
| b16 | They run on the server. | Elles s'exécutent côté serveur. | faithful |
| b17 | About 250 unit tests and 11 end-to-end tests cover them. | Environ 250 tests unitaires et 11 tests de bout en bout les couvrent. | faithful |
| pr1 | Version 1 has been online since 10 June 2026, the day before the first match. | La version 1 est en ligne depuis le 10 juin 2026, la veille du premier match. | faithful |
| pr2 | Colleagues had been trying it since 4 June. | Des collègues l'essayaient depuis le 4 juin. | faithful |
| pr3 | During the World Cup: 5 groups, 13 players, 3 of them the founder's own profiles, 297 predictions. | Pendant la Coupe du monde : 5 groupes, 13 joueurs dont 3 profils du fondateur, 297 pronostics. | faithful ("own" is added for emphasis) |
| pr4 | The 104 results were imported automatically. | Les 104 résultats ont été importés automatiquement. | faithful |
| pr5 | Six weeks with no incident and no manual intervention. | Six semaines sans incident ni intervention manuelle. | faithful |
| pr6 | Since September 2026: an external probe queries the API every 5 minutes and alerts by e-mail; the database is backed up every week, with a tested restore; a smoke test, run by hand, checks the API after a deployment. | Depuis septembre 2026 : une sonde externe interroge l'API toutes les 5 minutes et alerte par e-mail ; la base est sauvegardée chaque semaine, avec une restauration testée ; un contrôle de fumée, lancé à la main, vérifie l'API après un déploiement. | faithful |
| r1 | PronoCDM is a GambeTech product, built first for the founder's circle. | PronoCDM est un produit de GambeTech, construit d'abord pour le cercle du fondateur. | faithful |
| r2 | GambeTech handled everything: framing, architecture, development, going live and operations. | GambeTech a tout tenu : cadrage, architecture, développement, mise en ligne et exploitation. | faithful |
| r3 | A family group played the whole World Cup. | Un groupe familial a joué toute la Coupe du monde. | faithful |
| r4 | Colleagues tried the application. | Des collègues ont essayé l'application. | faithful |
| r5 | Their feedback guided the changes. | Leurs retours ont orienté les évolutions. | faithful |
| r6 | From 3 June to 13 September 2026, the work amounts to 221 commits and 29 merged pull requests. | Du 3 juin au 13 septembre 2026, le travail représente 221 commits et 29 pull requests fusionnées. | faithful |
| r7 | The founder reviewed and merged each of them. | Le fondateur a relu et fusionné chacune d'elles. | faithful |
| a1 | The code was largely written with Claude Code: 177 of the 221 commits have it as co-author. | Le code a été écrit en grande partie avec Claude Code : 177 des 221 commits l'ont pour co-auteur. | faithful |
| a2 | Each feature followed the same path: a specification discussed with the founder, a plan, tests written first, then execution by the agent. | Chaque fonctionnalité a suivi le même chemin : spécification discutée avec le fondateur, plan, tests écrits d'abord, puis exécution par l'agent. | faithful |
| a3 | In September, two tasks (PR #27 and #28) were carried out by GambeTech's in-house orchestrator, autonomous agents in a sandbox. | En septembre, deux tâches (PR #27 et #28) ont été menées par l'orchestrateur maison de GambeTech, des agents autonomes dans un bac à sable. | faithful |
| a4 | The product does not use AI: points and rankings are rules written in the code. | Le produit n'utilise pas d'IA : points et classements sont des règles écrites dans le code. | faithful |
| a5 | Product choices and merges stayed human. | Les choix produit et les fusions sont restés humains. | faithful |
| s1 | TypeScript | TypeScript | faithful (name kept) |
| s2 | Vue 3 (Pinia, vue-router) | Vue 3 (Pinia, vue-router) | faithful |
| s3 | Vite | Vite | faithful |
| s4 | Turso (libSQL) | Turso (libSQL) | faithful |
| s5 | Vercel (serverless functions, Cron) | Vercel (fonctions serverless, Cron) | faithful (description translated) |
| s6 | Supabase Auth (e-mail code) | Supabase Auth (code par e-mail) | faithful (description translated) |
| s7 | openfootball (match data) | openfootball (données des matchs) | faithful (description translated) |
| s8 | Vitest | Vitest | faithful |
| s9 | Playwright | Playwright | faithful |
| s10 | Bitbucket Pipelines | Bitbucket Pipelines | faithful |

Counts: 52 rows (stack item by item), 51 faithful, 0 loosened, 1 added (b8, a gloss), 0 dropped. FR sentences dropped from EN: **none**.
Added (no FR source): the gloss ("since I joined") in b8. Wording is not changed here; the founder decides
at the v1 → develop review.

**PASS** (1 added gloss, 0 loosened, 0 dropped)

## 11. Gate

`npx astro check`, `npm run build` and `npm run --if-present check` were run in turn (not as one `&&`
chain); each exited clean. Tail:

```
Result (43 files): - 0 errors - 0 warnings - 1 hint
[build] 22 page(s) built in 4.75s
check-dist: 24 pages in dist
C1  pass ... C2 pass ... C3 pass ... C4 pass
C5  https://lingerieafrica.pro -> 308
C5  https://games.pirien.com -> 200
C5  https://pronocdm.vercel.app -> 200
C5  https://getsp.sportifs-prometteurs.org -> 302
C5  pass product case studies have one live link with its event, and it answers
C6 pass  C7 pass  C8 pass  C10 pass  C11 pass  C12 pass  C14 pass  C15 pass  C16 pass  C17 pass  C18 pass
check-dist: ok
check-layout: ok   (local-only, hero, hero-wrap, no-scroll, no-font, anchors, nav-solid, menu, tap-target: pass)
lighthouse: mobile preset, threshold 95, 10 page(s)
pass /                                        performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/                                     performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/annuaire-lingerie-africa/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/annuaire-lingerie-africa/       performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/sportifs-prometteurs/      performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/sportifs-prometteurs/           performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/pronocdm/                  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/pronocdm/                       performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/pirien-games/              performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/pirien-games/                   performance 99 · accessibility 100 · best-practices 100 · seo 100
lighthouse: ok
```

Green. `git status` shows only this file (checked before the commit). No product code changed.

## Summary

| # | Check | Result |
|---|---|---|
| 1 | Build, 22 pages, both pages present, no `exemple` | PASS |
| 2 | Sections, FR and EN, equal to the YAML (24/24 paragraphs each, stack 10/10) | PASS |
| 3 | Live link markup (`href`, `open-product`, slug) | PASS |
| 4 | Live link answers | `curl` NOT RUN (refused); C5 PASS, 200 (secondary) |
| 5 | LinkedIn, GitHub, banned names | PASS |
| 6 | Home, products (3rd, summary whole, no count marker), sitemap, canonical, hreflang | PASS |
| 7 | Meta description (cut at 154 + « … ») | PASS, finding 2 |
| 8 | The checks fail on 7 altered copies, pass on the control | PASS |
| 9 | Lighthouse ≥ 95 in four categories, both pages | PASS |
| 10 | EN against FR: 51 faithful, 0 loosened, 1 added, 0 dropped | PASS |
| 11 | Gate | green |

**Overall: PASS**, with step 4's `curl` as written not run (C5 gave 200).

## Findings, not fixed

1. The `curl` of step 4 was refused by the permission list; the live link was checked only through C5 (200), not the final URL after redirects.
2. The meta description is cut mid-word in both languages (« … se ferment a… », "… close at kick-off a…"). The brief expected a cut; the founder may want a hand-written description.
3. EN b8 adds a gloss ("since I joined") that the FR does not have. The founder decides whether to keep it.
4. EN title « potes » → "friends" and the "own" in "the founder's own profiles" are small shifts of register, noted, not counted as loosened.
5. The availability figure is not on the site, as the founder ruled; not a defect.
6. `astro check` now reports 1 hint (7 at WEB-QA-06), unrelated to the case study. `check-dist` counts 24 pages in `dist/` against 22 built pages (the two `/expertises` redirects, as read from the build list).
7. Accessibility is 100 on all ten pages (it was exactly 95 in WEB-QA-06).
8. `mkdir /tmp/qa` and `ls /tmp/qa` through the shell were refused once; the scripts were created with the file-write tool and run with `node`. Nothing else was affected.
