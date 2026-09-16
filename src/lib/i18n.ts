import type { NavItem } from "./site";

export type Locale = "fr" | "en";

export const defaultLocale: Locale = "fr";
export const locales: Locale[] = ["fr", "en"];

const staticRoutes = [
  ["/", "/en/"],
  ["/membres/", "/en/members/"],
  ["/notre-histoire/", "/en/our-story/"],
  ["/actualites/", "/en/news/"],
  ["/documents-france-cleantech-industries/", "/en/documents/"],
  [
    "/finance-cleantechs-industrielles-francaises/",
    "/en/industrial-cleantech-financing/",
  ],
  ["/contact/", "/en/contact/"],
  ["/confidentialite/", "/en/privacy/"],
  ["/mentions-legales/", "/en/legal-notice/"],
  ["/document-search/", "/en/document-search/"],
  ["/404.html", "/en/404/"],
] as const;

const frenchToEnglish = new Map<string, string>(staticRoutes);
const englishToFrench = new Map<string, string>(
  staticRoutes.map(([fr, en]) => [en, fr]),
);

function normalizePath(path: string): string {
  if (path === "/" || path.endsWith(".html")) return path;
  return `${path.replace(/\/+$/, "")}/`;
}

export function localizePath(frenchPath: string, locale: Locale): string {
  const normalized = normalizePath(frenchPath);
  if (locale === "fr") return normalized;
  return frenchToEnglish.get(normalized) ?? `/en${normalized}`;
}

export function alternateLocalePath(path: string, locale: Locale): string {
  const normalized = normalizePath(path);
  if (locale === "fr") {
    return frenchToEnglish.get(normalized) ?? `/en${normalized}`;
  }
  return englishToFrench.get(normalized) ?? normalizePath(normalized.replace(/^\/en/, ""));
}

export const navItemsByLocale: Record<Locale, NavItem[]> = {
  fr: [
    { href: "/", label: "Accueil" },
    { href: "/membres/", label: "Nos Membres" },
    { href: "/notre-histoire/", label: "Notre Histoire" },
    {
      href: "/actualites/",
      label: "Actualités",
      children: [
        { href: "/actualites/", label: "Nos Articles" },
        {
          href: "/documents-france-cleantech-industries/",
          label: "Nos Documents",
        },
        {
          href: "/finance-cleantechs-industrielles-francaises/",
          label: "Étude sur le financement des cleantechs",
        },
      ],
    },
    { href: "/contact/", label: "Contact" },
  ],
  en: [
    { href: "/en/", label: "Home" },
    { href: "/en/members/", label: "Our Members" },
    { href: "/en/our-story/", label: "Our Story" },
    {
      href: "/en/news/",
      label: "News",
      children: [
        { href: "/en/news/", label: "Our Articles" },
        { href: "/en/documents/", label: "Our Documents" },
        {
          href: "/en/industrial-cleantech-financing/",
          label: "Industrial Cleantech Financing Study",
        },
      ],
    },
    { href: "/en/contact/", label: "Contact" },
  ],
};

export const memberFiltersByLocale = {
  fr: [
    { id: "all", label: "Tous" },
    { id: "pac", label: "Pompes à chaleur" },
    { id: "chaleur-fatale", label: "Chaleur fatale" },
    { id: "electricite", label: "Production d’électricité" },
    { id: "stockage", label: "Stockage" },
    { id: "haute-temperature", label: "Haute température" },
    { id: "chauffage", label: "Chauffage & vapeur" },
    { id: "froid", label: "Production de froid" },
    { id: "hydrogene", label: "Hydrogène" },
    { id: "gaz", label: "Gaz & pression" },
    { id: "eau", label: "Eau & effluents" },
  ],
  en: [
    { id: "all", label: "All" },
    { id: "pac", label: "Heat pumps" },
    { id: "chaleur-fatale", label: "Waste heat" },
    { id: "electricite", label: "Power generation" },
    { id: "stockage", label: "Energy storage" },
    { id: "haute-temperature", label: "High temperature" },
    { id: "chauffage", label: "Heating & steam" },
    { id: "froid", label: "Cooling" },
    { id: "hydrogene", label: "Hydrogen" },
    { id: "gaz", label: "Gas & pressure" },
    { id: "eau", label: "Water & effluents" },
  ],
} as const;

export const documentFiltersByLocale = {
  fr: [
    { id: "all", label: "Tous" },
    { id: "Annonces", label: "Annonces" },
    { id: "Communiqué", label: "Communiqués" },
    { id: "Études", label: "Études" },
  ],
  en: [
    { id: "all", label: "All" },
    { id: "Annonces", label: "Announcements" },
    { id: "Communiqué", label: "Press releases" },
    { id: "Études", label: "Studies" },
  ],
} as const;

export const baseCopy = {
  fr: {
    skip: "Aller au contenu",
    primaryNav: "Navigation principale",
    languageNav: "Choisir la langue",
    french: "Français",
    english: "English",
    searchLabel: "Rechercher un document",
    searchPlaceholder: "Rechercher un document…",
    footerNav: "Liens de pied de page",
    about: "À propos de FCI",
    story: "Notre histoire",
    members: "Nos membres",
    partners: "Nos partenaires",
    resources: "Ressources",
    news: "Actualités",
    documents: "Documents",
    study: "Étude — financement des cleantechs",
    engage: "S’engager",
    contact: "Nous contacter",
    linkedin: "Suivez-nous sur LinkedIn",
    linkedinLead: "France Cleantech Industries",
    linkedinTitle: "Suivez les innovations de nos membres sur LinkedIn",
    linkedinButton: "Rejoindre notre réseau",
    mission:
      "France Cleantech Industries a pour mission de promouvoir des solutions énergétiques durables et de sensibiliser aux impacts du changement climatique sur notre planète. Nous croyons qu’en travaillant ensemble, nous pouvons créer un avenir plus durable pour tous.",
    contactLead:
      "Vous avez une question ou une suggestion ? Besoin de plus d’informations ? Envie de vous impliquer ? Contactez-nous à",
    contactTail: "ou visitez notre page",
    contactOptions: "pour plus d’options.",
    rights: "Tous droits réservés.",
    privacy: "Confidentialité",
    legal: "Mentions légales",
    legalNav: "Informations légales",
  },
  en: {
    skip: "Skip to content",
    primaryNav: "Main navigation",
    languageNav: "Choose language",
    french: "Français",
    english: "English",
    searchLabel: "Search documents",
    searchPlaceholder: "Search documents…",
    footerNav: "Footer links",
    about: "About FCI",
    story: "Our story",
    members: "Our members",
    partners: "Our partners",
    resources: "Resources",
    news: "News",
    documents: "Documents",
    study: "Study — financing industrial cleantech",
    engage: "Get involved",
    contact: "Contact us",
    linkedin: "Follow us on LinkedIn",
    linkedinLead: "France Cleantech Industries",
    linkedinTitle: "Follow our members’ innovations on LinkedIn",
    linkedinButton: "Join our network",
    mission:
      "France Cleantech Industries promotes sustainable energy solutions and raises awareness of the effects of climate change. By working together, we believe we can build a more sustainable future for everyone.",
    contactLead:
      "Have a question or suggestion? Need more information or want to get involved? Email us at",
    contactTail: "or visit our",
    contactOptions: "page for more ways to reach us.",
    rights: "All rights reserved.",
    privacy: "Privacy",
    legal: "Legal notice",
    legalNav: "Legal information",
  },
} as const;

export function formatLocalizedDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}
