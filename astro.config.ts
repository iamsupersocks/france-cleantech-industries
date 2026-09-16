import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

function normalizeBase(value: string | undefined): string {
  if (!value || value === "/") {
    return "/";
  }
  const trimmed = value.startsWith("/") ? value : `/${value}`;
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

const site =
  process.env.SITE_URL ?? "https://france-cleantech-industries.com";
const base = normalizeBase(process.env.BASE_PATH);

function withConfiguredBase(path: string): string {
  if (!path || path === "/") {
    return base;
  }
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (base === "/") {
    return clean;
  }
  return `${base.replace(/\/+$/, "")}${clean}`;
}

export default defineConfig({
  site,
  base,
  trailingSlash: "always",
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: "fr",
        locales: { fr: "fr-FR", en: "en-GB" },
      },
    }),
  ],
  redirects: {
    "/nos-membres": withConfiguredBase("/membres/"),
    "/home-page": withConfiguredBase("/"),
    "/document-library": withConfiguredBase(
      "/documents-france-cleantech-industries/",
    ),
    "/sitemaps": withConfiguredBase("/sitemap-index.xml"),
  },
});
