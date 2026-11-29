// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// The canonical address. Stays earthgreen.com.au even while previewing on a
// temporary *.pages.dev address, so search engines learn the final domain.
const site = env.PUBLIC_SITE_URL || 'https://earthgreen.com.au';

export default defineConfig({
  site,
  output: 'static', // every page is pre-built HTML; only /api/* runs on the server
  trailingSlash: 'ignore',
  adapter: cloudflare({
    platformProxy: { enabled: true }, // lets `astro dev` read wrangler.toml + .dev.vars
    imageService: 'compile', // optimise images at build time with sharp
  }),
  integrations: [
    sitemap({
      filter: (page) => !/\/(thank-you|api)\//.test(page),
    }),
  ],
  image: {
    responsiveStyles: true,
  },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
