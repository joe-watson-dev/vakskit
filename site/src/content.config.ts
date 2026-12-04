import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const features = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/features' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    summary: z.string(),
    order: z.number(),
    product: z.enum(['both', 'extension', 'mcp']),
    badge: z.string(),
    accent: z.enum(['amber', 'blue', 'teal', 'orange', 'pink', 'violet']),
    since: z.string(),
    highlights: z.array(z.string()),
    mcpTools: z.array(z.string()).optional(),
  }),
});

const releases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/releases' }),
  schema: z.object({
    version: z.string(),
    mcpVersion: z.string().optional(),
    title: z.string(),
    dateLabel: z.string(),
    order: z.number(),
    status: z.enum(['latest', 'previous', 'upcoming']),
    product: z.enum(['both', 'extension', 'mcp']),
    summary: z.string(),
    highlights: z.array(z.string()),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.string().optional(),
  }),
});

export const collections = { features, releases, pages };
