import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://gambetech.com",
  i18n: {
    defaultLocale: "fr",
    locales: ["fr", "en"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  // The Expertises page merged into Expériences (docs/superpowers/specs/2026-12-19-centered-layout-design.md).
  // GitHub Pages has no server redirects: Astro writes a meta-refresh page at each old URL.
  redirects: {
    "/expertises": "/experiences",
    "/en/expertises": "/en/experiences",
  },
  integrations: [mdx(), sitemap(), react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
