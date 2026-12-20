---
title: "My Go-To Stack and Free Tools That Power It"
description: "How I go from zero to production-ready apps using a lean tech stack, generous free tiers, and AI agents—while staying focused on building actual solutions."
pubDate: 2025-05-06
updatedDate: 2026-12-20
tags: ["tooling", "stack", "freelance", "devops", "shipping", "ai assistant", "agents"]
author: "Samuel Molu-N"
---

*Updated in December 2026. Since the first version of May 2025, three things changed: Supabase replaced my mix of authentication and database tools, new web products start on Next.js, and most of the code is now written by an agent that I direct and review.*

As someone who balances freelance work, community projects, and niche product building with very tight budgets, I’ve found a setup that helps me go from code to production quickly—with stability, structure, and just the right level of complexity.

This post walks through my go-to tools and workflow for getting things done, from landing pages to production-ready MVPs—all while keeping costs low thanks to generous free tiers.

I am not affiliated with any of the tools mentioned in this post.

---

### The Tools

#### **For Domain Management**

[porkbun](https://porkbun.com/) is my go-to for domain registration and management. They offer a wide range of domain extensions and simple yet complete user interface.

#### **For Landing Pages**

For a clean, fast, mobile-responsive landing page with memberships, ecommerce, few sections, [Strikingly](https://www.strikingly.com) gets the job done. I’ve used it for quick project launches and validation experiments.

- **Paid tiers**: The offer i use provide 3 website Custom domains, advanced analytics, ecommerce integration, and more.
- **Why I use it**: It’s less time fiddling with design and more time focusing on what matters—testing interest or collecting sign-ups. [why.pirien.com](https://why.pirien.com) runs on it.

For this site, where I want full control over every page, I use [Astro](https://astro.build/) with Tailwind CSS. GitHub Actions builds it and GitHub Pages serves it.

- **Free tier**: a static site on GitHub Pages costs nothing to host.

#### **For Web, Mobile and Backend**

- **Where I started: Node.js, Express, EJS, TypeScript**: When I was testing an idea or shaping a product structure, I reached for a classic server-side stack: Express with EJS and TypeScript. No frontend frameworks, just clean old MVC and fast iteration. One of my products still runs on it.

- **Why I started there**: As a backend specialist, I prefer to think in pages and flows first, not components and states.

- **New web products: Next.js, React, Vue 3, Vite, TypeScript, Tailwind CSS**: Since 2026, a new web product starts on Next.js, with Supabase behind it.

- **Mobile: Flutter**: For the one product that has to live on a phone.

- **Backends: Java, Spring Boot**: When a product needs its own backend, I stay with Java and Spring Boot (version 4 today), with PostgreSQL and Flyway for the schema migrations.

#### For Version Control & CI/CD

**Bitbucket (Private Repos + Pipelines)** All my code lives in private Bitbucket repositories, with Pipelines for the builds. I work solo now, with agents: every change arrives as a pull request, an agent reviews it against what was asked, and I do the merge myself. This site is the exception: it lives on GitHub.

**Tests, a gate, a review** Clean code matters—even when moving fast. Each product has automated tests: [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/) on the web side, [Testcontainers](https://testcontainers.com/) for the Java backends. One command, the gate, must pass before a change is proposed for merge. Then an agent reviews the change before I merge it.

#### For Infrastructure

- **Oracle Cloud Free Tier = MVP Heaven** The underrated Oracle Cloud Infrastructure (OCI) has a generous free tiers out there. I run my staging environments on `VM.Standard.E2.1.Micro` Ubuntu VMs.

- **Free tier** good for playground  (1 core OCPU, 1 GB memory, 0.48 Gbps network bandwidth)
- **My setup**: Dockerized apps, Shared staging server, Caddy as a reverse proxy (with built-in HTTPS and auto TLS renewal)

It’s an underrated platform for solo developers.

- **Supabase**: PostgreSQL, authentication and storage in one place, for the web products.

- **Vercel**: For a web frontend that does not need a server of mine.

- **Authentication and Authorization**: [Supabase](https://supabase.com/) Auth. I am migrating the older projects to it, so there is one system to know.

#### For Databases
Depending on what i'am prototyping or the tech i'am learning i started everything on **SQLite** when fast prototyping. Everything that ships runs on **PostgreSQL**: managed by Supabase for the web products, or in a container next to the Java backend. In my toolbelt, I kept Docker compose for:
- PostgreSQL
- Redis

Each service runs in a container, isolated but networked—sharing compute on OCI, with Docker Compose.

#### For Code Editing(a.k.a. Where I Actually Live)

Yes, I still use several tools:

- **Claude Code**: In the terminal. It does most of the writing. This one is not free: it runs on my Claude subscription.
- **Zed**: Fast, minimal, great display for deep focus.
- **VS Code**: Swiss-army knife, especially for frontend tweaks and quick scripting.
- **IntelliJ Ultimate**: For Java, debugging and review. The only IDE I’ve paid for.

#### How the Work Gets Done Now

The biggest change since 2025: I write little code by hand. I built a small orchestrator (Java, Spring Boot, PostgreSQL) that runs on my laptop and drives Claude Code sessions, one work item at a time:

1. An agent writes a brief for the item: what to change, what not to touch, how it will be checked. I read it on my phone and approve it, or send it back.
2. A second session writes the code on its own branch.
3. The gate runs: build, tests, checks.
4. A separate agent reviews the change against the brief, line by line.
5. I get a message on Telegram and do the merge myself. No agent merges.

I will write this up as a full case study.

---
[see my other post on what i'am building](/blog/001-building-for-passion-projects/) Free tiers and picking the right tools, moving with clarity. I get my stuff to work, get it used, and make keep it clean and "fancy" after it's done.
