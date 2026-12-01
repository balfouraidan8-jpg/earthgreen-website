// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// The canonical address. Stays earthgreen.com.au even while previewing on a
// temporary address, so search engines learn the final domain.
const site = env.PUBLIC_SITE_URL || 'https://earthgreen.com.au';

// Fully static site: plain HTML/CSS files in dist/ that any host can serve.
export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  image: { responsiveStyles: true },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
