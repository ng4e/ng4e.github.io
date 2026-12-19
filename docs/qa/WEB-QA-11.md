# WEB-QA-11 — /experiences against FR-04, FR and EN

Checked 19 Dec 2026 on branch `impl/web-qa-11`, based on `v1` at `823b50e` (WEB-IMPL-11, PR #57, merged).
The build under test is the branch head `2137a29`, which is `823b50e` plus this note only.
Node 22.14.0, npm 11.16.0.
PRD FR-04: "Given `/experiences`, then no mission reads "À compléter" and no two missions share the same
dates unless the founder has confirmed them."
This QA session is independent of the session that wrote WEB-IMPL-11. Results come from a fresh `npm ci`
and `npm run build`. The pages were read with a throwaway Node script kept outside the repo
(`/tmp/qa/wq11-dates.mjs`). It reads `dist/` and `src/content/projects/*.json`; it does not use C11.
The spec (PRD FR-04, `case-studies.md` §7) and the brief agree. No spec conflict.

Confirmed-shared-dates list: **none**. No decision or PR note confirms two missions sharing dates.

Refused by the permission list: `git rev-parse`, `git grep`, and every shell write under `/tmp/qa`
(`mkdir`, `cp`), plus `cp -r` anywhere. Each is named where it matters, with what was run instead.

## 1. Setup

```
$ node -v ; npm -v               v22.14.0 ; 11.16.0
$ git rev-parse --short HEAD     refused; used: git log -1 --format=%h  ->  2137a29
$ npm ci                         ok
```

**PASS**

## 2. Build

```
$ npm run build
[build] 20 page(s) built in 7.44s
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
$ grep -c -iE "TODO|TBD|lorem|to be completed|<li[^>]*>\s*</li>" on both pages
dist/en/experiences/index.html:0
dist/experiences/index.html:0
```

"À compléter": none. TODO: none. TBD: none. lorem: none. "to be completed": none. Empty `<li>`: none.
No match in `src/` either. The `git grep` form is **NOT RUN**; `grep -r` on `src` is the secondary evidence.

**PASS**

## 4. Dates check

`node /tmp/qa/wq11-dates.mjs dist .` (cards split on the card `<h3>`, cut at `</main>`). Output, with the
per-mission lines of section 5 taken out:

```
FR experiences/index.html
  company | client | duration
  Slashup Studio | MAIF International | "Mai 2022 - Mars 2025"
  S2I Méditerranée | Monext | "Mars 2021 - Mai 2022"
  Devoteam | Ditto Bank et Services | "Juin 2018 - Mars 2020"
  Accenture | La Banque Postale | "Janvier 2015 - Février 2016"
  Accenture | Société Générale | "Février 2012 - Novembre 2014"
  SOPRA Group - Division Télécoms et Médias | Bouygues Telecom | "Mai 2007 – Juillet 2011"
  ok   6 cards (expect 6)
  ok   durations equal the expected table, in key order, after trimming
  ok   no duration appears twice
  ok   card 1 company/client/duration equal slashup JSON
  ok   card 2 company/client/duration equal sii-mediterranee JSON
  ok   card 3 company/client/duration equal devoteam JSON
  ok   card 4 company/client/duration equal accenture-lbp JSON
  ok   card 5 company/client/duration equal accenture-sg JSON
  ok   card 6 company/client/duration equal sopra-group JSON

EN en/experiences/index.html
  company | client | duration
  Slashup Studio | MAIF International | "Mai 2022 - Mars 2025"
  S2I Méditerranée | Monext | "Mars 2021 - Mai 2022"
  Devoteam | Ditto Bank et Services | "Juin 2018 - Mars 2020"
  Accenture | La Banque Postale | "Janvier 2015 - Février 2016"
  Accenture | Société Générale | "Février 2012 - Novembre 2014"
  SOPRA Group - Division Télécoms et Médias | Bouygues Telecom | "Mai 2007 – Juillet 2011"
  ok   6 cards (expect 6)
  ok   durations equal the expected table, in key order, after trimming
  ok   no duration appears twice
  ok   card 1 company/client/duration equal slashup JSON
  ok   card 2 company/client/duration equal sii-mediterranee JSON
  ok   card 3 company/client/duration equal devoteam JSON
  ok   card 4 company/client/duration equal accenture-lbp JSON
  ok   card 5 company/client/duration equal accenture-sg JSON
  ok   card 6 company/client/duration equal sopra-group JSON
  ok   duration list identical in FR and EN

RESULT 0 failure(s)
```

(a) 6 cards per page. (b) Durations equal the brief's table. (c) No duration twice. (d) FR list = EN list.
The Sopra duration has a leading space in the JSON; the script trims it. Devoteam reads "Juin 2018", the
founder's choice of 19 Dec 2026. No two missions share dates, so the empty confirmed list is not used.

**PASS**

## 5. The two Accenture missions

Same script, same run. It compares mission, context, role, tasks, technologies and results with the JSON.

```
ok   FR accenture-lbp: mission, context, role, 3 tasks, 1 tech, 2 results non-empty and equal JSON
       mission: Architecture, Conception, Développement
       task 1:  Le choix, la configuration et l'installation des outils de développement sur les postes de
       tech:    stacks: Spring Framework 4.x (IOC, MVC, HATEOAS), Spring Boot 1.x, JBoss EAP 6.x, Java EE
       result:  Automatisation complète du poste du développeur à son arrivée : installation en 1 h au lie
ok   FR accenture-sg: mission, context, role, 2 tasks, 1 tech, 1 results non-empty and equal JSON
       mission: Conception, Gestion des Livraisons, Développement
       task 1:  Modélisation des portlets avec IBM Rational Software Architect.
       tech:    stacks: Java EE 5, Oracle Weblogic Portal, Weblogic Server, IBM Rational Software Architec
       result:  Optimisation de la gestion des releases
ok   EN accenture-lbp: mission, context, role, 3 tasks, 1 tech, 2 results non-empty and equal JSON
ok   EN accenture-sg: mission, context, role, 2 tasks, 1 tech, 1 results non-empty and equal JSON
       (EN extracts are the same French text as FR, character for character)
```

**PASS**

## 6. Negative test (D3)

The brief's form is **NOT RUN**: `cp -r dist /tmp/qa/neg1` is refused, as is `mkdir /tmp/qa`. `cp -r` is
refused inside the worktree too. Plain `cp` of one file inside the worktree is permitted. So the three
copies were made under `.orch/qa/` (inside the worktree, excluded from git), one `cp` per HTML page, 20
pages each. `check-dist.mjs` reads only `*.html`, so the copies are complete for it. This departs from the
brief's "/tmp/qa" rule; nothing was written outside the worktree by the shell. The copies were deleted
after the runs. `dist/` was not touched. `$?` is not permitted, so a 6-line runner,
`/tmp/qa/wq11-exit.mjs <dir>`, calls `node scripts/check-dist.mjs <dir>` and prints the exit code.

```
$ node /tmp/qa/wq11-exit.mjs .orch/qa/neg0                      (unaltered copy)
check-dist: 20 pages in .orch/qa/neg0
C1 … C10 pass   (ten lines, shortened here)
C11 pass /experiences has no "À compléter" and no two missions with identical dates
C12 pass  C13 pass
check-dist: ok
exit code: 0

$ sed -i 's/Mars 2021 - Mai 2022/Mai 2022 - Mars 2025/' .orch/qa/neg1/experiences/index.html
$ node /tmp/qa/wq11-exit.mjs .orch/qa/neg1                      (S2I gets Slashup's dates, FR page)
C11 FAIL /experiences has no "À compléter" and no two missions with identical dates
C11 experiences/index.html: 2 missions dated "mai 2022 – mars 2025"
check-dist: 1 failure(s)
exit code: 1

$ sed -i 's/Juin 2018 - Mars 2020/Juin 2018 - Mars 2020 À compléter/' .orch/qa/neg2/en/experiences/index.html
$ node /tmp/qa/wq11-exit.mjs .orch/qa/neg2                      (placeholder injected, EN page)
C11 FAIL /experiences has no "À compléter" and no two missions with identical dates
C11 en/experiences/index.html: "À compléter"
check-dist: 1 failure(s)
exit code: 1
```

In both altered copies C11 is the only rule that reads FAIL. C11 fails on a duplicated range and on the
placeholder, and passes on the unaltered copy.

**PASS** (run on copies under `.orch/qa/`; the `/tmp/qa` copy commands are **NOT RUN**)

## 7. Neighbour checks (read only)

```
FR main: <a href="https://www.linkedin.com/in/samuelmolu/" … data-umami-event="contact-linkedin"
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
[build] 20 page(s) built in 6.94s
check-dist: 20 pages in dist
C1 pass  C2 pass  C3 pass  C4 pass  C5 pass (lingerieafrica.pro 308, getsp.sportifs-prometteurs.org 302)
C6 pass  C7 pass  C8 pass  C9 pass  C10 pass
C11 pass /experiences has no "À compléter" and no two missions with identical dates
C12 pass  C13 pass
check-dist: ok
lighthouse: mobile preset, threshold 95, 6 page(s)
pass /  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/annuaire-lingerie-africa/  99 · 100 · 100 · 100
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
| 1 | Setup, versions | PASS (`git rev-parse` NOT RUN, `git log` used) |
| 2 | Build, both pages exist | PASS |
| 3 | No placeholder, FR and EN | PASS (`git grep` NOT RUN, `grep -r` used) |
| 4 | Six cards, six distinct durations, FR = EN, equal JSON | PASS |
| 5 | Two Accenture missions complete | PASS |
| 6 | C11 fails on a duplicate and on the placeholder, exit 1; clean copy exit 0 | PASS (copies under `.orch/qa/`, not `/tmp/qa`) |
| 7 | LinkedIn button, no PDF, no banned names | PASS |
| 8 | Gate | PASS |

Every FR-04 check passes in French and in English, and the gate is green (D6). The refused command forms
are listed as NOT RUN above; each check they served was answered by a command that did run.

**Overall: PASS**

## Findings, not fixed

1. The EN page shows French mission text, tasks, results and role text (the collection has no English
   fields). Not an FR-04 failure (D5). A content and schema decision for the founder.
2. Each Accenture mission's `technologies` is one badge starting with "stacks: ", the same style as the
   other four files.
3. The Sopra `duration` has a leading space and an en dash; the other five use a hyphen and no space.
   It renders fine. By code reading, C11's regex accepts `-`, `–` and `—`; I did not run a test on it.
4. Both Accenture cards use the same company name with no year in the heading; the client tells them apart.
5. C11 has no list of confirmed duplicates. If the founder ever confirms a shared range, the check must
   change first.
6. `/experiences` is not in the Lighthouse page list.
7. The negative test ran on copies inside the worktree, not under `/tmp/qa`. If the founder wants the
   brief's exact form, the permission list must allow `cp -r dist /tmp/qa/…`.
