import { defineCollection, reference, z } from 'astro:content';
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

/**
 * RESULTS — genuine before & after photos of Earth Green jobs.
 * Add one Markdown file per job in src/content/results/ (see _EXAMPLE.md).
 * They appear side by side on the homepage and under the matching service.
 */
const results = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/results' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      service: reference('services'),
      before: image(),
      after: image(),
      beforeAlt: z.string(),
      afterAlt: z.string(),
      suburb: z.string().optional(),
      /** Shown on the homepage (newest first, up to 4) */
      featured: z.boolean().default(true),
      date: z.coerce.date(),
      /** Must be true: the customer agreed to the photos being shared */
      customerPermission: z.literal(true),
      draft: z.boolean().default(false),
    }),
});

export const collections = { services, results };
