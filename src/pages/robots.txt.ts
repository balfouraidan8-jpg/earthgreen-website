import type { APIRoute } from 'astro';
import { allowIndexing } from '../config/site';

// Blocks all crawlers on preview deployments; opens up when PUBLIC_ALLOW_INDEXING=true.
export const GET: APIRoute = ({ site }) => {
  const body = allowIndexing
    ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /thank-you/\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`
    : `# Preview deployment — not for indexing\nUser-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
