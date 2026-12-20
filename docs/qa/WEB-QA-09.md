# WEB-QA-09 — Verify the Pirien Games case study

- Date: 2026-12-20
- Branch: `impl/web-qa-09`, base `6789fc3` (`git log -1 --format=%h` printed `6789fc3`)
- Versions: Node v22.14.0, npm 11.16.0
- This session is independent of the session that wrote WEB-IMPL-09.
- Spec, relayed from the PRD:
  - FR-02: "Given a case-study entry, when the site builds, then it has every required section and both FR and EN versions — else `astro build` fails. It renders at its fixed URL."
  - FR-06: "Given each product case study, then its live-product link returns 2xx or 3xx and carries `data-umami-event="open-product"`."
  - Fixed URLs: `/realisations/pirien-games/` and `/en/work/pirien-games/`.
- Entry under test: `src/content/case-studies/pirien-games.yaml` (`kind: product`, `order: 4`, `draft: false`, `liveUrl: https://games.pirien.com`).
- Method: throwaway scripts of this session read `dist/` and the YAML. They live outside the repo, in `/tmp/qa/pirien/` (`verify.mjs`, `home.mjs`, `compare.mjs`, `negative.mjs`). `/tmp/qa/` already held files of an earlier QA item, so they were not reused. The repo's C-rules (step 12) are secondary evidence only.
- Relayed, not re-measured: the figures in the text (48 players, 333 games, 9 returning, 92 visitors, 85 %, 65 %, 38 %, 66 of 187 commits, about 870 tests, 137 recordings, nine themes) come from the Pirien repository and its August metrics file. This session cannot open them. It checks that FR and EN agree and that the page equals the YAML. It does not check the figures against their source.
- `docs/architecture/case-studies.md` was not needed beyond the brief; no disagreement found.
- Nothing in the product was changed.

## 1. Setup

```
npm ci            -> ran; npm warned that sharp's install script is not approved (no effect on the build)
node -v           v22.14.0
npm -v            11.16.0
git log -1 --format=%h   6789fc3
```

**PASS**

## 2. Build and output files

```
npm run build  -> "24 page(s) built in 4.74s", "[build] Complete!" (no error printed)
ls dist/realisations/pirien-games/index.html dist/en/work/pirien-games/index.html   -> both exist
find dist -iname '*exemple*'   -> (no output)
```

The exit code was not printed by the tool; the output ends with "Complete!" and the later checks ran on the result.

**PASS**

## 3. Sections, FR and EN

Command: `node /tmp/qa/pirien/verify.mjs dist`. Output trimmed to the structure lines; every line was `ok`, the run ended `RESULT OK`.

```
[fr] html lang=fr / title "Pirien Games | GambeTech" / h1 = "Pirien Games" (YAML title)
[fr] h2 order: En bref / Le problème / Ce qui a été construit / Ce qui tourne en production / Stack / Rôle / Usage de l'IA
[fr] main = YAML + headings + 2 buttons, 32 tokens vs 32 expected
[fr] no other text in <main>
[fr] <p> per section {"problem":2,"built":4,"production":2,"role":2,"ai":3}
[fr] summary inside data-case-study-summary = YAML
[fr] stack 9 items equal, in order
[en] html lang=en / title "Pirien Games | GambeTech" / h1 = "Pirien Games" (YAML title)
[en] h2 order: In short / The problem / What was built / What runs in production / Stack / Role / How AI was used
[en] main = YAML + headings + 2 buttons, 32 tokens vs 32 expected
[en] no other text in <main>
[en] <p> per section {"problem":2,"built":4,"production":2,"role":2,"ai":3}
[en] summary inside data-case-study-summary = YAML
[en] stack 9 items equal, in order
```

The 32 tokens are 7 headings, 1 summary `<p>`, 13 section `<p>`, 9 stack items and 2 button labels. Text equals the YAML paragraph by paragraph, whitespace normalised.

**PASS**

## 4. Live link: markup

```
[fr] one a[data-live-link] (1)
[fr] live href = https://games.pirien.com
[fr] live data-umami-event = open-product
[fr] live data-umami-event-slug = pirien-games
[en] (the same four lines, all ok)
```

`href` equals `liveUrl` in the YAML.

**PASS**

## 5. Live link: answers

Command: `curl -sSIL -o /dev/null -w '%{http_code} %{url_effective}\n' https://games.pirien.com`

The permission list refused `curl`. The check was not run and no workaround was tried.

Secondary evidence, from the gate (step 12): `C5  https://games.pirien.com -> 200`. That is a 2xx, so FR-06 holds by the C5 probe. C5 is the repo's own check, not this session's.

**NOT RUN** (curl refused). Secondary evidence: C5 prints 200.

## 6. Events, LinkedIn, GitHub, banned names

```
[fr] linkedin: 2 links, placements case-study+footer, all https://www.linkedin.com/in/samuelmolu/ with contact-linkedin
[fr] github href = https://github.com/ng4e
[fr] external hrefs: https://games.pirien.com https://www.linkedin.com/in/samuelmolu/ https://github.com/ng4e
[fr] no banned name in page
[en] (the same four lines, all ok)
grep -rniE 'nicolasgamberini|nicogambe' dist/   -> (no output)
```

The external hrefs are the live link, LinkedIn and GitHub, and nothing else.

**PASS**

## 7. Home and /products

Command: `node /tmp/qa/pirien/home.mjs dist`. All 20 lines `ok`; four pages, same five lines each (shown once per page type).

```
[index.html]    entries in order: annuaire-lingerie-africa, sportifs-prometteurs, pronocdm, pirien-games, nmt
[index.html]    pirien-games once, position 4 of 5
[index.html]    one link: /realisations/pirien-games/
[index.html]    one <p> = YAML summary, whole (194 chars)
[index.html]    no count markers (data-product-count, data-metric, #chiffres, #secteurs)
[en/index.html] one link: /en/work/pirien-games/ ; one <p> = YAML summary, whole (185 chars) ; no count markers
[products/index.html]    same order, 4th of 5, FR link, summary whole
[en/products/index.html] same order, 4th of 5, EN link, summary whole
sitemap has https://gambetech.com/realisations/pirien-games/
sitemap has https://gambetech.com/en/work/pirien-games/
[fr] canonical = https://gambetech.com/realisations/pirien-games/
[en] canonical = https://gambetech.com/en/work/pirien-games/
[fr] [en] hreflang fr / en / x-default = FR page | EN page | FR page
```

No product count was looked for (it left the home on 19 Dec 2026).

**PASS**

## 8. Meta description

The script compares the tag with the summary cut at 154 characters plus « … » (summary over 155).

```
[fr] (194 chars) Pirien Games propose huit jeux de mots en bamoun, une langue à tons du Cameroun, pour aider la diaspora à la transmettre aux enfants. Le site est en ligne…
[en] (185 chars) Pirien Games offers eight word games in Bamoun, a tonal language of Cameroon, to help the diaspora pass it on to children. The site has been online at gam…
```

Both equal the cut rule. FR cuts between words. **EN cuts inside a word ("gam…" for "games.pirien.com")**: finding 1, not a FAIL.

**PASS** (with finding 1)

## 9. The founder's rulings

```
[fr] ruling 6: Pawou Molu Solange named in role and AI paragraphs        ok   (EN: same, ok)
[fr] ruling 7: "Chaque défi du jour est écrit à l'avance" present, old sentence absent   ok
[en] ruling 7: "Each daily challenge is written in advance" present, old sentence absent  ok
both: no number before défi/challenge; 40 and 60 absent                  ok
both: no licence / droits / ownership / copyright in <main>              ok
both: no CTO in the summary                                              ok
9 of 48 = 18.75 %  -> « 18,8 % » (FR), "18.8%" (EN)
```

Ruling 9 note: the CTO sentence is absent from the summary. It stays in the Role section, which is correct.

**PASS**

## 10. EN against FR

Command: `node /tmp/qa/pirien/compare.mjs`. It reads both built pages, 15 blocks each (summary, 13 paragraphs, stack). Digit sequences are equal in all 15 blocks. Every number in the brief's list was found in both languages with the expected local form. `RESULT OK`.

| # | Block (EN) | FR source | Numbers | Verdict |
|---|---|---|---|---|
| 0 | Title "Pirien Games" | same | – | faithful |
| 1 | Summary | `fr.summary` | 2026 | faithful |
| 2 | Problem p1 (Bamoun, Pirien, expatriates) | `fr.problem` block 1 | – | faithful |
| 3 | Problem p2 (tones, Wordle) | `fr.problem` block 2 | – | faithful |
| 4 | Built p1 (app, eight games, dictionary, 137 recordings) | `fr.built` block 1 | 137 | faithful |
| 5 | Built p2 (daily ritual, streak, WhatsApp, anonymous) | `fr.built` block 2 | – | faithful |
| 6 | Built p3 (library validates dictionary) | `fr.built` block 3 | – | faithful |
| 7 | Built p4 (about 870 tests) | `fr.built` block 4 | 870 | faithful |
| 8 | Production p1 (online since April, 11 April, Vercel) | `fr.production` block 1 | 2026, 11 | faithful |
| 9 | Production p2 (48, 333, 9 = 18.8%, 90 days, 92, 85%, 65%, 38%) | `fr.production` block 2 | 13, 2026, 48, 333, 9, 18, 8, 90, 92, 85, 65, 38 | faithful |
| 10 | Stack, 9 items | `fr.stack` | 16, 19, 4 | faithful (each item one for one; "et" → "and", "hors ligne" → "offline") |
| 11 | Role p1 (association, CTO) | `fr.role` block 1 | – | faithful |
| 12 | Role p2 (linguist, recordings, outreach) | `fr.role` block 2 | – | one phrase loosened (finding 2) |
| 13 | AI p1 (66 of 187, workflow) | `fr.ai` block 1 | 66, 187, 2026 | faithful |
| 14 | AI p2 (NotebookLM, « Parlons bamoun ») | `fr.ai` block 2 | – | faithful |
| 15 | AI p3 (no AI in product, human voices) | `fr.ai` block 3 | – | faithful |

Other checks:

- The eight games are the same eight in both: printable crosswords, word search, Wordle, Memory, hangman, anagrams, the tone-only challenge, the audio quiz on tones. FR also says "d'autres jeux sont à venir"; EN says "more games are to come".
- Number forms: « 18,8 % » → "18.8%", « 13 août » → "13 August", « avril » → "April". Expected, not findings.
- FR sentences dropped from EN: **none**.
- Sentences added in EN with no FR source: **none**.
- Loosened: one phrase (finding 2). Also, FR « deux contenus » is "two kinds of content" in EN: a harmless widening, no change of fact.

Counts: faithful 14 of 15 blocks (plus the title), loosened 1 block, added 0, dropped 0.

**PASS** (with finding 2)

## 11. The checks can fail

Command: `node /tmp/qa/pirien/negative.mjs`. Each case copies the two Pirien pages to `/tmp/qa/pirien/dist-neg/caseN/`, alters one thing and runs `verify.mjs` on the copy. The real `dist/` was not altered. `check-dist.mjs` was not run on the copies.

```
exit 0 | control (unaltered)                              | no FAIL line
exit 1 | FR: remove data-umami-event=open-product          | [fr] live data-umami-event = undefined
exit 1 | EN: live href -> https://example.org               | [en] live href = https://example.org ;; [en] external hrefs: ...
exit 1 | FR: case-study LinkedIn href -> /in/nicogambe/     | [fr] linkedin: 2 links ... ;; [fr] external hrefs ... ;; [fr] no banned name in page
exit 1 | EN: remove contact-linkedin                        | [en] linkedin: 2 links, placements case-study+footer, all ... with co(ntact-linkedin)
exit 1 | EN: inject nicolasgamberini in a comment           | [en] no banned name in page
exit 1 | EN: change 137 to 138                              | [en] main = YAML + headings + 2 buttons, ... first mismatch #6
exit 1 | EN: remove one <h2>                                | [en] h2 order: ... ;; [en] main = ... 31 tokens vs 32 expected
```

The control exits 0 and every altered copy exits 1 with the matching FAIL line.

**PASS**

## 12. Gate

Run in three separate commands: `npx astro check`, `npm run build`, `npm run --if-present check`.

```
npx astro check   Result (43 files): 0 errors, 0 warnings, 1 hint
npm run build     24 page(s) built in 4.74s; Complete!
npm run --if-present check:
check-dist: 26 pages in dist
C1  pass ... C2 pass ... C3 pass ... C4 pass
C5  https://lingerieafrica.pro -> 308
C5  https://games.pirien.com -> 200
C5  https://pronocdm.vercel.app -> 200
C5  https://getsp.sportifs-prometteurs.org -> 302
C5  pass product case studies have one live link with its event, and it answers
C6 pass  C7 pass  C8 pass  C10 pass  C11 pass  C12 pass  C14 pass  C15 pass  C16 pass  C17 pass  C18 pass  C19 pass
check-dist: ok
check-layout: ok   (pass local-only, hero, hero-wrap, no-scroll, no-font, anchors, nav-solid, menu, tap-target)
lighthouse: mobile preset, threshold 95, 12 page(s)
pass /                                              performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/                                           performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/annuaire-lingerie-africa/        99 · 100 · 100 · 100
pass /en/work/annuaire-lingerie-africa/             99 · 100 · 100 · 100
pass /realisations/sportifs-prometteurs/            99 · 100 · 100 · 100
pass /en/work/sportifs-prometteurs/                 99 · 100 · 100 · 100
pass /realisations/pronocdm/                        99 · 100 · 100 · 100
pass /en/work/pronocdm/                             99 · 100 · 100 · 100
pass /realisations/pirien-games/                    performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/pirien-games/                         performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/nmt/                             99 · 100 · 100 · 100
pass /en/work/nmt/                                  99 · 100 · 100 · 100
lighthouse: ok
```

Four C5 probes, as expected (NMT has no `liveUrl`). All 12 pages pass; both Pirien pages are ≥ 95 in all four categories. The "1 hint" of `astro check` points at `scripts/check-dist.mjs:89` (`const count`), not at the Pirien entry. `check-dist` counts 26 pages against 24 reported by Astro; the difference was not investigated.

**PASS**

## Summary

| Step | Check | Result |
|---|---|---|
| 1 | Setup, versions, base sha | PASS |
| 2 | Build, two pages exist, no `exemple` page | PASS |
| 3 | Sections, text = YAML, FR and EN | PASS |
| 4 | Live link markup | PASS |
| 5 | Live link answers (curl) | NOT RUN (C5: 200) |
| 6 | Events, LinkedIn, GitHub, banned names | PASS |
| 7 | Home, `/products`, sitemap, canonical, hreflang | PASS |
| 8 | Meta description | PASS (finding 1) |
| 9 | Founder's rulings 6–9 | PASS |
| 10 | EN against FR | PASS (finding 2) |
| 11 | Negative controls | PASS |
| 12 | Gate | PASS |

**Overall: PASS.** Step 5 was not run by this session because `curl` is refused. FR-06's 2xx/3xx half rests on the gate's C5 line (200). Everything else was seen.

## Findings, not fixed

1. **EN meta description is cut inside a word.** It ends "…at gam…". The FR one cuts after "en ligne". A cut at the last space before 155 characters would avoid it. Founder decides.
2. **EN loosens one FR phrase.** FR « L'association porte la diffusion auprès de la communauté. » → EN "The association handles outreach to the community." "Porte la diffusion" is nearer to "carries the distribution" than to "handles outreach". Minor; wording is the founder's call.
3. **FR and EN say the linguist recorded "the words", while 137 of 398 words have a recording.** FR « Elle a enregistré les mots. » / EN "She recorded the words." Both pages agree with each other, and the 137 figure is on the page, but a reader may take "the words" as all of them. The brief records that the 137 of 398 is measured with no ruling. Founder decides whether to say "137 words" or "the recorded words".
4. **EN is still an agent draft.** The founder has not read it; the file's line 1 says so. Findings 1 and 2 are for his review at the v1 → develop review.
5. **Figures are relayed.** None of the numbers in the text was checked against the Pirien repository.
6. **Step 5 NOT RUN.** To close it, someone with network access runs the curl command of step 5.
7. **Housekeeping.** `/tmp/qa/` already held another item's `verify.mjs`; this session's scripts are in `/tmp/qa/pirien/` instead of the paths named in the brief.
