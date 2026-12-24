import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per piece in src/content/projects/.
// See README.md, "Add a piece".
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      category: z.enum(['boxes', 'chairs', 'tables', 'other']),
      summary: z.string().max(160),
      wood: z.string(),
      finish: z.string().optional(),
      // Free text, e.g. '18 × 18 × 24 in'. Shown as written.
      dimensions: z.string().optional(),
      year: z.number().int().optional(),
      status: z.enum(['sold', 'available', 'commission', 'sample']).default('sample'),
      featured: z.boolean().default(false),
      order: z.number().default(100),
      // Real photos. Leave both out to show a shop drawing instead.
      cover: image().optional(),
      coverAlt: z.string().optional(),
      images: z.array(z.object({ src: image(), alt: z.string() })).default([]),
      // True while the entry is a stand-in. Shows the "Sample" tag.
      placeholder: z.boolean().default(false),
      // Drawing options, used only when there is no cover photo.
      drawing: z
        .object({
          tone: z.enum(['maple', 'ash', 'oak', 'cherry', 'walnut']).default('oak'),
          variant: z.number().int().min(0).max(2).default(0),
        })
        .default({ tone: 'oak', variant: 0 }),
    }),
});

export const collections = { projects };
