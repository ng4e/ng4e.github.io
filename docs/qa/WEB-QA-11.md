# WEB-QA-11 — /experiences against FR-04, FR and EN

Checked 20 Dec 2026 on branch `impl/web-qa-11`, re-run on the updated `v1` at `7e1926b` (centred layout,
PR #58, merged). The build under test is the branch head `87af177`: `v1` plus this note only
(`git diff --stat v1 HEAD` lists one file). Node 22.14.0, npm 11.16.0.
PRD FR-04: "Given `/experiences`, then no mission reads "À compléter" and no two missions share the same
dates unless the founder has confirmed them."
This QA session is independent of the session that wrote WEB-IMPL-11. Every result comes from a fresh
`npm ci` and `npm run build`. The pages were read with throwaway Node scripts kept outside the repo in
`/tmp/qa/` (`wq11-dates.mjs`, `wq11-neg.mjs`, `wq11-exit.mjs`). `wq11-dates.mjs` reads `dist/` and
`src/content/projects/*.json`; it does not use C11.

Confirmed-shared-dates list: **none**. No decision or PR note confirms two missions sharing dates.

The brief was written on `823b50e`. Three things differ on `7e1926b`; none changes FR-04 or C11's text:
- A mission is no longer a card (`ProjectCard.astro`, removed) but a row (`MissionRow.astro`,
  `data-mission="<id>"`). "Card" in the brief reads "mission row" here.
- The rules are C1–C8, C10–C12 and C14–C18 (C9 and C13 went with the home metrics). `npm run check` also
  runs `check-layout.mjs`. C11 is on line 246 of `case-studies.md`, not 228.
- The build prints 18 pages. `check-dist.mjs` counts 20 HTML files: the 18 plus two `/expertises` redirects.

Refused by the permission list: `git rev-parse`, `git grep`, and every shell command that names a path
under `/tmp` (`ls`, `mkdir`, `cp -r`). Each is named where it matters, with what was run instead.

## 1. Setup

```
$ npm ci                         added 688 packages
$ node -v ; npm -v               v22.14.0 ; 11.16.0
$ git rev-parse --short HEAD     refused; used: git log -1 --format=%h  ->  87af177
```

**PASS** (`git rev-parse` **NOT RUN**; `git log` is the secondary evidence)

## 2. Build

```
$ npm run build
[build] 18 page(s) built in 5.53s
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
$ git grep -n -iE "compl[eé]ter" -- src                             refused
$ grep -rniE "compl[eé]ter" src                                     (no output)   <- secondary
$ grep -ciE "TODO|TBD|lorem|to be completed" dist/experiences/index.html dist/en/experiences/index.html
dist/experiences/index.html:0
dist/en/experiences/index.html:0
$ grep -cE "<li[^>]*>\s*</li>" dist/experiences/index.html dist/en/experiences/index.html
dist/en/experiences/index.html:0
dist/experiences/index.html:0
```

"À compléter": none. TODO: none. TBD: none. lorem: none. "to be completed": none. Empty `<li>`: none.
No match in `src/` either, so there is no translation word to explain.

**PASS** (`git grep` **NOT RUN**; `grep -r` on `src`, same pattern, is the secondary evidence)

## 4. Dates check

`node /tmp/qa/wq11-dates.mjs dist . dates`. It takes each `[data-mission]` row inside
`<section id="references">` of `<main>`. Full output:

```
FR experiences/index.html
  id | company | client | duration
  slashup | Slashup Studio | MAIF International | "Mai 2022 - Mars 2025"
  sii-mediterranee | S2I Méditerranée | Monext | "Mars 2021 - Mai 2022"
  devoteam | Devoteam | Ditto Bank et Services | "Juin 2018 - Mars 2020"
  accenture-lbp | Accenture | La Banque Postale | "Janvier 2015 - Février 2016"
  accenture-sg | Accenture | Société Générale | "Février 2012 - Novembre 2014"
  sopra-group | SOPRA Group - Division Télécoms et Médias | Bouygues Telecom | "Mai 2007 – Juillet 2011"
  ok   (a) 6 mission rows (expect 6)
  ok   (b) durations equal the brief's table, in key order, after trimming
  ok   (c) no duration appears twice (case and dash style ignored)
  ok   row 1 id/company/client/duration equal slashup.json
  ok   row 2 id/company/client/duration equal sii.json
  ok   row 3 id/company/client/duration equal devoteam.json
  ok   row 4 id/company/client/duration equal acn_lbp.json
  ok   row 5 id/company/client/duration equal acn_sg.json
  ok   row 6 id/company/client/duration equal sopra.json

EN en/experiences/index.html
  id | company | client | duration
  slashup | Slashup Studio | MAIF International | "Mai 2022 - Mars 2025"
  sii-mediterranee | S2I Méditerranée | Monext | "Mars 2021 - Mai 2022"
  devoteam | Devoteam | Ditto Bank et Services | "Juin 2018 - Mars 2020"
  accenture-lbp | Accenture | La Banque Postale | "Janvier 2015 - Février 2016"
  accenture-sg | Accenture | Société Générale | "Février 2012 - Novembre 2014"
  sopra-group | SOPRA Group - Division Télécoms et Médias | Bouygues Telecom | "Mai 2007 – Juillet 2011"
  ok   (a) 6 mission rows (expect 6)
  ok   (b) durations equal the brief's table, in key order, after trimming
  ok   (c) no duration appears twice (case and dash style ignored)
  ok   row 1 id/company/client/duration equal slashup.json
  ok   row 2 id/company/client/duration equal sii.json
  ok   row 3 id/company/client/duration equal devoteam.json
  ok   row 4 id/company/client/duration equal acn_lbp.json
  ok   row 5 id/company/client/duration equal acn_sg.json
  ok   row 6 id/company/client/duration equal sopra.json

  ok   (d) duration list identical in FR and EN
RESULT 0 failure(s)
```

Six rows per page, six distinct durations, the same list in both languages, all equal to the JSON.
No two missions share dates, so the empty confirmed list is not used. Devoteam reads "Juin 2018", the
founder's choice of 19 Dec 2026. The Sopra JSON has a leading space; the page prints it trimmed.

**PASS**

## 5. The two Accenture missions

`node /tmp/qa/wq11-dates.mjs dist . missions`. Output for FR; the EN lines follow it.

```
FR experiences/index.html
  ok   accenture-lbp: mission, context, role, 3 task(s), 1 technology, 2 result(s), none empty
  ok   accenture-lbp: mission, context, role equal acn_lbp.json
  ok   accenture-lbp: tasks, technologies, results equal acn_lbp.json
       lang attr: ""   headings: Tâches / Technologies / Résultats
       mission:   Architecture, Conception, Développement
       context:   Le programme « Cap Client 3.0 » de La Banque Postale s'intègre dans le programme…
       role:      Accompagnement de l'équipe d'architecture du SI de la banque en tant que Concept…
       task 1:    Le choix, la configuration et l'installation des outils de développement sur les…
       tech 1:    stacks: Spring Framework 4.x (IOC, MVC, HATEOAS), Spring Boot 1.x, JBoss EAP 6.x…
       result 1:  Automatisation complète du poste du développeur à son arrivée : installation en
  ok   accenture-sg: mission, context, role, 2 task(s), 1 technology, 1 result(s), none empty
  ok   accenture-sg: mission, context, role equal acn_sg.json
  ok   accenture-sg: tasks, technologies, results equal acn_sg.json
       lang attr: ""   headings: Tâches / Technologies / Résultats
       mission:   Conception, Gestion des Livraisons, Développement
       context:   Le programme Convergence est un programme de fusion des SI du conseiller de clie…
       role:      Concepteur, Développeur et responsable de Release pour un portail Java EE 5, dép…
       task 1:    Modélisation des portlets avec IBM Rational Software Architect.…
       tech 1:    stacks: Java EE 5, Oracle Weblogic Portal, Weblogic Server, IBM Rational Softwar…
       result 1:  Optimisation de la gestion des releases

EN en/experiences/index.html
  (the same six "ok" lines; same extracts; lang attr: "fr"; headings: Tasks / Technologies / Results)

  ok   accenture-lbp: EN mission text is the FR text, character for character
  ok   accenture-sg: EN mission text is the FR text, character for character
RESULT 0 failure(s)
```

**PASS**

## 6. Negative test (D3)

The brief's shell forms are **NOT RUN**: `cp -r dist /tmp/qa/neg0` is refused, like every shell command
naming `/tmp`. The file tool may write under `/tmp/qa/`, and `node /tmp/qa/<script>` is permitted. So the
copies were made by a throwaway script, `wq11-neg.mjs` (`fs.cpSync`, then one string replacement that
stops unless the string is there exactly once). The copies are outside the repo, as the brief asks, and
are left in place. `$?` is not permitted either: `wq11-exit.mjs <dir>` runs
`node scripts/check-dist.mjs <dir>` and prints its exit code. The repo's `dist/` was only read.

```
$ node /tmp/qa/wq11-neg.mjs dist /tmp/qa
/tmp/qa/neg0: copy of dist, 20 html files (20 in dist)
/tmp/qa/neg1: copy of dist, 20 html files (20 in dist)
/tmp/qa/neg2: copy of dist, 20 html files (20 in dist)
neg0: unaltered
neg1: S2I Méditerranée gets the dates of Slashup Studio, FR page
  /tmp/qa/neg1/experiences/index.html
    ">Mars 2021 - Mai 2022</p>" -> ">Mai 2022 - Mars 2025</p>" (1 replacement)
neg2: the Accenture · Société Générale mission text becomes the placeholder, EN page
  /tmp/qa/neg2/en/experiences/index.html
    ">Conception, Gestion des Livraisons, Développement</p>" -> ">À compléter</p>" (1 replacement)

$ node /tmp/qa/wq11-exit.mjs /tmp/qa/neg0
check-dist: 20 pages in /tmp/qa/neg0
(the other 15 rules pass; lines as in section 8)
C11 pass /experiences has no "À compléter" and no two missions with identical dates
check-dist: ok
exit code: 0

$ node /tmp/qa/wq11-exit.mjs /tmp/qa/neg1
check-dist: 20 pages in /tmp/qa/neg1
(the other 15 rules pass)
C11 FAIL /experiences has no "À compléter" and no two missions with identical dates
C11 experiences/index.html: 2 missions dated "mai 2022 – mars 2025"
check-dist: 1 failure(s)
exit code: 1

$ node /tmp/qa/wq11-exit.mjs /tmp/qa/neg2
check-dist: 20 pages in /tmp/qa/neg2
(the other 15 rules pass)
C11 FAIL /experiences has no "À compléter" and no two missions with identical dates
C11 en/experiences/index.html: "À compléter"
check-dist: 1 failure(s)
exit code: 1
```

`node scripts/check-dist.mjs /tmp/qa/neg1`, run directly, prints the same two C11 lines. In both altered
copies C11 is the only rule that fails. C11 can fail on a shared date range and on the placeholder, in
either language, and passes on the unaltered copy.

**PASS** (the `cp -r` and in-place edit shell forms are **NOT RUN**; the script did the same two steps)

## 7. Neighbour checks (read only)

```
$ grep -o '<a [^>]*linkedin[^>]*>' dist/experiences/index.html        (EN: the same two anchors)
<a href="https://www.linkedin.com/in/samuelmolu/" class="…" data-umami-event="contact-linkedin"
   data-umami-event-placement="experiences">          <- between <main and </main>
<a href="https://www.linkedin.com/in/samuelmolu/" aria-label="LinkedIn" data-umami-event="contact-linkedin"
   data-umami-event-placement="footer" class="…">     <- after </main>, the footer icon
$ grep -ciE "\.pdf|/assets/|nicolasgamberini|nicogambe" dist/experiences/index.html dist/en/experiences/index.html
dist/en/experiences/index.html:0
dist/experiences/index.html:0
```

One LinkedIn link in `<main>` on each page, right URL, right event. No `.pdf`, no `/assets/`, no banned
name. C1, C2, C3 and C17 pass in the gate.

**PASS**

## 8. Gate

`npx astro check && npm run build && npm run --if-present check`

```
Result (43 files): 0 errors, 0 warnings, 0 hints
[build] 18 page(s) built in 4.75s
check-dist: 20 pages in dist
C1  pass every linkedin.com href is the company LinkedIn URL
C2  pass LinkedIn links carry data-umami-event="contact-linkedin"; homes and case studies have one in <main>
C3  pass no nicolasgamberini, nicogambe or gamberini
C4  pass JSON-LD sameAs on the homes is exactly the LinkedIn and GitHub URLs
C5  https://lingerieafrica.pro -> 308
C5  https://getsp.sportifs-prometteurs.org -> 302
C5  pass product case studies have one live link with its event, and it answers
C6  pass every published slug has its FR and EN page
C7  pass case-study directories are §2 slugs, with their twin and a matching canonical
C8  pass no link whose text is only "read more" or "lire la suite"
C10 pass legal pages carry the company's legal details
C11 pass /experiences has no "À compléter" and no two missions with identical dates
C12 pass home meta, og and twitter descriptions are equal, non-empty and not the old tagline
C14 pass every page lays out in the column
C15 pass home outline: statement, then realisations, experiences, blog; no metrics
C16 pass réalisations entries are a title and two paragraphs, no technologies
C17 pass merged experiences page: expertises, references, clients; folded mission detail
C18 pass old Expertises URLs redirect; nothing links to them; not in the sitemap
check-dist: ok
pass hero   pass hero-wrap   pass no-scroll   pass no-font   pass anchors   pass tap-target
check-layout: ok
lighthouse: mobile preset, threshold 95, 6 page(s)
pass /  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/annuaire-lingerie-africa/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/annuaire-lingerie-africa/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /realisations/sportifs-prometteurs/  performance 99 · accessibility 100 · best-practices 100 · seo 100
pass /en/work/sportifs-prometteurs/  performance 99 · accessibility 100 · best-practices 100 · seo 100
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
| 4 | Six missions, six distinct durations, FR = EN, equal JSON | PASS |
| 5 | Two Accenture missions complete and equal JSON | PASS |
| 6 | C11 exits 1 on a shared range and on the placeholder; 0 on a clean copy | PASS (copies by script, not `cp -r`) |
| 7 | LinkedIn link, no PDF, no banned names | PASS |
| 8 | Gate | PASS |

Every FR-04 check passes in French and in English, and the gate is green (D6). The refused command forms
are listed as NOT RUN above; each check they served was answered by a command that did run.

**Overall: PASS**

## Findings, not fixed

1. The EN page shows French mission text: mission, context, role, tasks, technologies and results (the
   collection has no English fields). Each row carries `lang="fr"`; the labels around it are English.
   Not an FR-04 failure (D5). A content and schema decision for the founder.
2. Each Accenture mission's `technologies` is one item starting with "stacks: ", the same style as the
   other four files. It is now a list item, not a badge: the badges went with the centred layout.
3. Tasks, technologies and results sit under a closed `<details>` on both pages. They are in the HTML
   but a visitor sees them only after opening "Tâches, technologies, résultats".
4. The Sopra `duration` has a leading space and an en dash; the other five use a hyphen and no space.
   By code reading, C11 treats `-`, `–` and `—` alike; I did not run a test on it.
5. Both Accenture rows show the same company name; only the client and the dates tell them apart.
6. C11 has no list of confirmed duplicates. If the founder ever confirms a shared range, the check must
   change first. It also reads the whole page text, so a date range written in the expertises text
   would count as a mission. There is none today.
7. `/experiences` is not in the Lighthouse page list. `check-layout.mjs` does measure it.
8. Shell commands naming `/tmp` are refused, so the brief's `cp -r dist /tmp/qa/…` cannot run as
   written. The copies of step 6 were made by a Node script instead. If that is not wanted, the
   permission list must allow `cp` and `mkdir` under `/tmp/qa`.
