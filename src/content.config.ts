import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const memberSchema = z.object({
    name: z.string(),
    headline: z.string(),
    summary: z.string(),
    solution: z.string(),
    principle: z.string(),
    applications: z.array(z.string()).min(1),
    keyFact: z.string().optional(),
    tags: z.array(z.string()),
    filters: z.array(z.string()),
    joined: z.string(),
    isNew: z.boolean(),
    listed: z.boolean(),
    logo: z.string(),
    logoOnDark: z.boolean(),
    logoScale: z.number().min(0.8).max(4).optional(),
    visual: z.string().optional(),
    visualFit: z.enum(["cover", "contain"]).optional(),
    visualAlt: z.string().optional(),
    visualCaption: z.string().optional(),
    gallery: z
      .array(
        z.object({
          src: z.string(),
          alt: z.string(),
          caption: z.string().optional(),
          fit: z.enum(["cover", "contain"]).optional(),
        }),
      )
      .optional(),
    website: z.string().url().optional(),
    order: z.number(),
    sourceUrl: z.string().url(),
  });

const members = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/members" }),
  schema: memberSchema,
});

const membersEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/members-en" }),
  schema: memberSchema,
});

const articleSchema = z.object({
    title: z.string(),
    date: z.string(),
    excerpt: z.string(),
    category: z.string(),
    image: z.string(),
    imageFit: z.enum(["cover", "contain"]).default("cover"),
    gallery: z.array(z.string()).optional(),
    sourceUrl: z.string().url(),
  });

const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: articleSchema,
});

const articlesEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles-en" }),
  schema: articleSchema,
});

const documentSchema = z.object({
    title: z.string(),
    summary: z.string(),
    category: z.string(),
    file: z.string(),
    date: z.string().optional(),
    sourceUrl: z.string().url(),
    order: z.number(),
  });

const documents = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/documents" }),
  schema: documentSchema,
});

const documentsEn = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/documents-en" }),
  schema: documentSchema,
});

const pages = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
  }),
});

export const collections = {
  members,
  membersEn,
  articles,
  articlesEn,
  documents,
  documentsEn,
  pages,
};
