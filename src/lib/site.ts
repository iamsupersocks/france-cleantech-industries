import site from "../content/site.json";

export type ContactPerson = {
  label: string;
  value: string;
  href: string;
};

export type BureauMember = {
  name: string;
  role: string;
  linkedin: string;
  bio: string;
  portrait?: string;
};

export type SiteConfig = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  founded: string;
  email: string;
  linkedin: string;
  contacts: ContactPerson[];
  newsletterNote: string;
  bureau: BureauMember[];
  source?: {
    wordpress: string;
    importedAt: string;
    pages: number;
    posts: number;
    media: number;
    scopedPages: number;
    scopedPosts: number;
  };
};

export const siteConfig = site as SiteConfig;

export type NavItem = {
  href: string;
  label: string;
  children?: { href: string; label: string }[];
};

export const navItems: NavItem[] = [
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
        label: "Étude Financement des Cleantechs Industrielles Françaises",
      },
    ],
  },
  { href: "/contact/", label: "Contact" },
];

export const memberFilters = [
  { id: "all", label: "Tous" },
  { id: "pac", label: "Pompes à chaleur" },
  { id: "chaleur-fatale", label: "Chaleur fatale" },
  { id: "electricite", label: "Production d'électricité" },
  { id: "stockage", label: "Stockage" },
  { id: "haute-temperature", label: "Haute température" },
  { id: "chauffage", label: "Chauffage & vapeur" },
  { id: "froid", label: "Production de froid" },
  { id: "hydrogene", label: "Hydrogène" },
  { id: "gaz", label: "Gaz & pression" },
  { id: "eau", label: "Eau & effluents" },
] as const;

export const documentFilters = [
  { id: "all", label: "Tous" },
  { id: "Annonces", label: "Annonces" },
  { id: "Communiqué", label: "Communiqué" },
  { id: "Études", label: "Études" },
] as const;

export const footerMission =
  "France Cleantech Industries a pour mission de promouvoir des solutions énergétiques durables et de sensibiliser aux impacts du changement climatique sur notre planète. Nous croyons qu’en travaillant ensemble, nous pouvons créer un avenir plus durable pour tous.";

export const youtubeTalk = "https://www.youtube.com/watch?v=sMNufDh4vt8";

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}
