# Putting the website online

The site is just a folder of files (`dist/`), so it can go on almost any host. **Cloudflare Pages** is recommended: free, fast in Perth, and easy to connect to earthgreen.com.au.

## Option A: Drag and drop (no coding)

1. Run `npm run build`, or use the ready-made zip you were given, unzipped.
2. Go to [dash.cloudflare.com](https://dash.cloudflare.com) and sign up for free.
3. **Workers & Pages → Create → Pages → Upload assets**, name it `earthgreen`, and drag in the `dist` folder (or the unzipped folder).
4. You get a link like `https://earthgreen.pages.dev`, your temporary address. It's hidden from Google.

To update later, open the project → **Create new deployment** → drag the new folder in.

## Option B: Automatic from GitHub (recommended long-term)

1. Create a **private** GitHub repository `earthgreen-website` and push this project to it.
2. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → choose the repo.
3. Build settings: preset **Astro**, build command `npm run build`, output `dist`, environment variable `NODE_VERSION` = `22`.
4. Add variables (Settings → Variables): `PUBLIC_SITE_URL=https://earthgreen.com.au`, `PUBLIC_ALLOW_INDEXING=false` (set `true` at launch), and optionally `PUBLIC_GA_ID`.

Every change you push (including edits made on github.com) then goes live in a few minutes. Roll back any time from Deployments.

## Connecting earthgreen.com.au (after the transfer)

1. Cloudflare → **Add a domain** → `earthgreen.com.au` (Free plan).
2. At your `.com.au` registrar, change the nameservers to the two Cloudflare gives you.
3. Pages project → **Custom domains** → add `earthgreen.com.au` and `www.earthgreen.com.au`. HTTPS is automatic.
4. Email (`info@earthgreen.com.au`) runs on Google. When adding the domain to Cloudflare, make sure the **MX** records pointing to Google (e.g. `smtp.google.com` / `aspmx.l.google.com`) are in the imported DNS list, or email will stop working. Do not turn on Cloudflare Email Routing.

## Launch day

1. Set `PUBLIC_ALLOW_INDEXING=true` and redeploy. (With drag-and-drop, add `PUBLIC_ALLOW_INDEXING=true` to a `.env` file and rebuild first.)
2. Add the site in [Google Search Console](https://search.google.com/search-console) and submit `https://earthgreen.com.au/sitemap-index.xml`.
3. Set up your **Google Business Profile** as a service-area business and link the website. Add its link to `social.googleBusiness` in `src/config/site.ts` to show a Google icon on the site.
4. If you add Google Analytics, add a short privacy note (analytics uses cookies). Ask and one can be added.
