import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * SERVICES — one Markdown file per service in src/content/services/.
 * All services are shown on the /services/ page, each with its own section.
 * Files starting with _ are hidden.
 */
const services = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/services' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      shortTitle: z.string(),
      summary: z.string(),
      category: z.enum(['regular', 'cleanups', 'property']),
      order: z.number(),
      icon: z.string(),
      image: image(),
      imageAlt: z.string(),
      includes: z.array(z.string()).min(1),
      byArrangement: z.boolean().default(false),
    }),
});

export const collections = { services };
