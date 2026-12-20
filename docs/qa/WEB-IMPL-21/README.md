# WEB-IMPL-21 — /experiences: LinkedIn button replaces the CV download

Taken with `npm run preview` (`astro preview`) and the `puppeteer-core` already in `node_modules`, the same method as `docs/qa/WEB-IMPL-16/README.md`. Each capture shows the top of the page (first viewport), with `prefers-reduced-motion: reduce`.

- `fr-375.png`, `en-375.png`: 375×812, DPR 2, mobile emulation
- `fr-desktop.png`, `en-desktop.png`: 1280×900

Button measured at 375 px, FR and EN: `getBoundingClientRect().height` = **48** (target ≥ 44). After keyboard Tab (4 presses) it has focus and matches `:focus-visible`. Its computed `box-shadow` draws the ring: 2 px `rgb(255,255,255)` offset + `rgb(51,109,147)` (accent) at 4 px. Label « Échanger sur LinkedIn » / "Get in touch on LinkedIn", `data-umami-event-placement="experiences"`.

Built output (`dist/experiences/index.html`, `dist/en/experiences/index.html`):

- `.pdf` or `/assets/` anywhere in the file: 0 matches in each
- `<a>` inside `<main>`: 1 in each, `href="https://www.linkedin.com/in/samuelmolu/"` with `data-umami-event="contact-linkedin"`
- the old button label, French or English, searched over all of `dist/`: no match

`npm run check`: check-dist ok (C1–C13 pass, C11 off as before); Lighthouse ok, 6 pages, every score ≥ 99.

The PDF stays in `public/assets/` on purpose (PO call).
