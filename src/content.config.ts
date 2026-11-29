import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * SERVICES — one Markdown file per service in src/content/services/.
 * The file name becomes the URL: lawn-mowing.md -> /services/lawn-mowing/
 */
const services = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/services' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Short name for cards and the quote form */
      shortTitle: z.string(),
      /** <title> tag. Keep under ~60 characters. */
      seoTitle: z.string().max(65),
      /** Search result snippet. Keep under ~155 characters. */
      metaDescription: z.string().max(160),
      summary: z.string(),
      category: z.enum(['regular', 'cleanups', 'property']),
      order: z.number(),
      icon: z.string(),
      image: image(),
      imageAlt: z.string(),
      includes: z.array(z.string()).min(1),
      goodFor: z.array(z.string()).default([]),
      byArrangement: z.boolean().default(false),
      faqs: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    }),
});

/**
 * OUR WORK — genuine before/after photos of Earth Green jobs only.
 * See docs/CONTENT.md for how to add one. Files starting with _ are ignored.
 */
const gallery = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/gallery' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      suburb: z.string(),
      service: reference('services'),
      date: z.coerce.date(),
      before: image(),
      after: image(),
      beforeAlt: z.string(),
      afterAlt: z.string(),
      summary: z.string().optional(),
      featured: z.boolean().default(false),
      /** Must be true: confirms the customer agreed to the photos being published. */
      customerPermission: z.literal(true),
      draft: z.boolean().default(false),
    }),
});

export const collections = { services, gallery };
