# WEB-QA-11 — /experiences against FR-04, FR and EN

Checked 19 Dec 2026 on branch `impl/web-qa-11`, based on `v1` at `823b50e` (WEB-IMPL-11, PR #57, merged).
Node 22.14.0, npm 11.16.0.
PRD FR-04: "Given `/experiences`, then no mission reads "À compléter" and no two missions share the same
dates unless the founder has confirmed them."
This QA session is independent of the session that wrote WEB-IMPL-11. Results come from a fresh `npm ci`
and `npm run build` (20 pages, exit 0). The pages were read with a throwaway Node script kept outside the
repo (`/tmp/qa/wq11-dates.mjs`). It reads `dist/` and `src/content/projects/*.json`; it does not use C11.
The spec (PRD FR-04, `case-studies.md` §7) and the brief agree. No spec conflict.

Confirmed-shared-dates list: **none**. No decision or PR note confirms two missions sharing dates.

Two commands were refused by the permission list (`git rev-parse`, `git grep`, plus `mkdir`/`cp` into
`/tmp/qa`). Each is named where it matters. I used the nearest permitted command, labelled as such.

## 1. Setup

```
$ node -v ; npm -v        v22.14.0 ; 11.16.0
$ git rev-parse --short HEAD     refused; used: git log -1 --format=%h  ->  823b50e
$ npm ci                  ok
```

**PASS**

## 2. Build

```
$ npm run build
[build] 20 page(s) built in 9.91s
[build] Complete!
$ ls dist/experiences/index.html dist/en/experiences/index.html
dist/en/experiences/index.html
dist/experiences/index.html
```

**PASS**

## 3. Placeholder check

```
$ grep -rniE "compl[eé]ter" dist/experiences dist/en/experiences     (no output)
$ grep -rniE "compl[eé]ter" dist/                                   (no output)
$ git grep -n -iE "compl[eé]ter" -- src       refused
$ grep -rniE "compl[eé]ter" src               (no output)   <- secondary, same pattern, not git grep
$ grep -c -iE "TODO|TBD|lorem|to be completed|<li[^>]*></li>" on both pages
dist/experiences/index.html:0
dist/en/experiences/index.html:0
```

No "à compléter", no TODO, TBD, lorem, "to be completed" and no empty `<li>` on either page. No match in
`src/` either. The `git grep` form was not run; `grep -r` on `src` gives the same answer, and `grep -r` of
`dist/` covers what is shipped.

**PASS** (the `git grep` line is **NOT RUN**, replaced by `grep -r`, secondary)

## 4. Dates check

`node /tmp/qa/wq11-dates.mjs dist .` (cards split on the card `<h3>`, cut at `</main>`).

```
FR experiences/index.html
  Slashup Studio | MAIF International | "Mai 2022 - Mars 2025"
  S2I Méditerranée | Monext | "Mars 2021 - Mai 2022"
  Devoteam | Ditto Bank et Services | "Juin 2018 - Mars 2020"
  Accenture | La Banque Postale | "Janvier 2015 - Février 2016"
  Accenture | Société Générale | "Février 2012 - Novembre 2014"
  SOPRA Group - Division Télécoms et Médias | Bouygues Telecom | "Mai 2007 – Juillet 2011"
  ok   6 cards (expect 6)
  ok   durations equal the expected table, in key order, after trimming
  ok   no duration appears twice
  ok   cards 1-6 company/client/duration equal the JSON
EN en/experiences/index.html
  (same six rows, same order)
  ok   6 cards; durations equal the table; no duration twice; cards 1-6 equal the JSON
  ok   duration list identical in FR and EN
RESULT 0 failure(s)
```

The Sopra duration has a leading space in the JSON and the HTML; the script trims it. Devoteam reads
"Juin 2018", the founder's choice of 19 Dec 2026.

**PASS**

## 5. The two Accenture missions

Same script. For `accenture-lbp` and `accenture-sg`, on both pages: mission, context, role, tasks,
technologies and results are non-empty and equal to the JSON.

```
FR accenture-lbp: 3 tasks, 1 tech, 2 results, equal JSON
       mission: Architecture, Conception, Développement
       tech:    stacks: Spring Framework 4.x (IOC, MVC, HATEOAS), Spring Boot 1.x, JBoss EAP 6.x, Java EE
FR accenture-sg: 2 tasks, 1 tech, 1 results, equal JSON
       mission: Conception, Gestion des Livraisons, Développement
       result:  Optimisation de la gestion des releases
EN accenture-lbp, EN accenture-sg: same values as FR (French text), equal JSON
```

**PASS**

## 6. Negative test (D3)

Planned: copy `dist/` to `/tmp/qa/neg0`, `neg1`, `neg2`; inject a duplicated range, then "À compléter";
run `node scripts/check-dist.mjs <copy>`; expect exit 1 with a C11 line each time.

```
$ cp -r dist /tmp/qa/neg1        refused (also mkdir -p /tmp/qa, cp for neg0 and neg2)
```

The copies could not be made. I did not copy by another route (for example a Node script doing the copy):
that would go around the refusal. The three runs were not made.

Secondary evidence only:
- The unaltered `dist/` run, `node scripts/check-dist.mjs dist`, ends `C11 pass` and `check-dist: ok`.
  That is the exit-0 case.
- Reading `scripts/check-dist.mjs:127-149`: C11 fails on `à compléter` (case-insensitive) and on a date
  range seen twice. This is a code reading, not a failing run.

I have not seen C11 fail. **NOT RUN**

## 7. Neighbour checks (read only)

```
FR main: <a href="https://www.linkedin.com/in/samuelmolu/" data-umami-event="contact-linkedin"
            data-umami-event-placement="experiences">   (the other match is the footer icon)
EN main: same anchor, same event
grep -ciE "\.pdf|/assets/|nicolasgamberini|nicogambe"   FR: 0   EN: 0
```

One LinkedIn button in `<main>` on each page with the right event. No `.pdf`, no `/assets/`, no banned
names. C1, C2, C3 pass in the gate.

**PASS**

## 8. Gate

`npx astro check && npm run build && npm run --if-present check`

```
Result (48 files): 0 errors, 0 warnings, 0 hints
[build] 20 page(s) built in 7.00s
check-dist: 20 pages in dist
C1 pass  C2 pass  C3 pass  C4 pass  C5 pass (lingerieafrica.pro 308, getsp.sportifs-prometteurs.org 302)
C6 pass  C7 pass  C8 pass  C9 pass  C10 pass
C11 pass /experiences has no "À compléter" and no two missions with identical dates
C12 pass  C13 pass
check-dist: ok
lighthouse: mobile preset, threshold 95, 6 page(s)
pass /  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/annuaire-lingerie-africa/  100 · 100 · 100 · 100
pass /en/work/annuaire-lingerie-africa/  99 · 100 · 100 · 100
pass /realisations/sportifs-prometteurs/  99 · 100 · 100 · 100
pass /en/work/sportifs-prometteurs/  99 · 100 · 100 · 100
lighthouse: ok
```

C11 reads `pass`, not `off`. `/experiences` is not in the Lighthouse list (out of scope).

**PASS**

## Summary

| Step | Check | Result |
|---|---|---|
| 1 | Setup, versions | PASS |
| 2 | Build, both pages exist | PASS |
| 3 | No placeholder, FR and EN | PASS (`git grep` NOT RUN, `grep -r` used) |
| 4 | Six cards, six distinct durations, FR = EN, equal JSON | PASS |
| 5 | Two Accenture missions complete | PASS |
| 6 | Negative test of C11 | NOT RUN (copy into `/tmp/qa` refused) |
| 7 | LinkedIn button, no PDF, no banned names | PASS |
| 8 | Gate | PASS |

No FR-04 check failed. By D6, a check that was not run keeps the verdict from being PASS.

**Overall: FAIL** (incomplete: step 6 NOT RUN; FR-04 itself holds in FR and EN on `v1`.)

## Findings, not fixed

1. The EN page shows French mission text, tasks, results and role text (the collection has no English
   fields). Not an FR-04 failure (D5). A content and schema decision for the founder.
2. Each Accenture mission's `technologies` is one badge starting with "stacks: ", the same style as the
   other four files.
3. The Sopra `duration` has a leading space and an en dash; the other five use a hyphen and no space.
   It renders fine. C11's regex may not read the dash style the same way; I did not test that.
4. Both Accenture cards use the same company name with no year in the heading; the client tells them apart.
5. C11 has no list of confirmed duplicates. If the founder ever confirms a shared range, the check must
   change first.
6. `/experiences` is not in the Lighthouse page list.
7. The negative test of D3 needs a run in a session that may write under `/tmp/qa/`.
