# Earth Green: website

Public website for **Earth Green**, an owner-operated gardening and property maintenance business in Victoria Park, Perth WA.
Intended domain: **earthgreen.com.au** (transfer in progress; the site runs on a temporary address until then).

Its job is to turn visitors into quote requests, and to be ready to plug into the private Earth Green business system later.

## Quick start

Requires Node.js 20+.

```bash
npm install
cp .env.example .env            # public settings
cp .dev.vars.example .dev.vars  # local server settings (form stays in TEST mode)
npm run dev                     # http://localhost:4321
```

| Command | What it does |
|---|---|
| `npm run dev` | Local development server with live reload |
| `npm run build` | Type-check and build the production site into `dist/` |
| `npm run preview` | Run the built site on Cloudflare's local runtime (http://localhost:8788) |
| `npm test` | Unit tests (form validation, photo checks) |
| `npm run test:e2e` | Browser tests: pages, accessibility, mobile, form, links. Needs `dev` or `preview` running (`BASE_URL=http://localhost:8788` for preview) |
| `npm run images` | Shrink new photos before committing them |

## Where to change things

| I want to… | Edit |
|---|---|
| Change phone, email, ABN, insurance badge, hours | `src/config/site.ts` |
| Edit or add a service | `src/content/services/*.md` (one file per service; file name = URL) |
| Add a before/after job | `src/content/gallery/` (see `_EXAMPLE.md`) |
| Change suburbs | `src/data/areas.ts` |
| Change homepage wording | `src/pages/index.astro` |
| Change colours / fonts | `src/styles/global.css` (tokens at the top) |
| Replace stock photos | `src/assets/photos/` (see `CREDITS.md`) |

Step-by-step guides: **[docs/CONTENT.md](docs/CONTENT.md)**.

## Stack

- **[Astro 5](https://astro.build)**: every page is pre-built static HTML, so it's fast, secure and cheap to host. Very little JavaScript.
- **Cloudflare Pages**: free hosting and CDN. One small server function (`/api/enquiry`) handles the quote form.
- **Plain CSS with design tokens**: no framework to keep up to date.
- **Content collections**: services and gallery jobs are Markdown files with validated fields, so a typo fails the build instead of breaking the page.
- Self-hosted fonts (Outfit + Figtree), responsive AVIF/WebP images, and sitemap all generated at build time.

Running cost: **$0/month** on Cloudflare's free tier, plus the domain name. Optional paid extras: email sending via Resend (free up to 3,000/month).

## Project structure

```
src/
  config/site.ts          Business details (the main file to edit)
  data/areas.ts           Service suburbs
  content/services/       One Markdown file per service
  content/gallery/        Genuine before/after jobs
  components/             Reusable building blocks (QuoteForm, BeforeAfter, ServiceCard…)
  layouts/BaseLayout.astro  Page shell: SEO tags, header, footer, structured data
  pages/                  One file per URL
  pages/api/enquiry.ts    Quote form handler (the only server-side code)
  lib/enquiry/            Shared validation + delivery (webhook, email, private photo storage)
  lib/schema.ts           Local-business structured data (JSON-LD)
  styles/global.css       Design system
tests/                    Unit + end-to-end tests
docs/                     Deployment, content, integrations, pre-launch checklist
```

## Important safeguards

- **The quote form starts in TEST mode** (`ENQUIRY_MODE=test`). It validates everything but stores and sends **nothing**, and the contact page shows visitors a "form in testing, please call" notice. See [docs/PRE-LAUNCH-CHECKLIST.md](docs/PRE-LAUNCH-CHECKLIST.md) before switching to `live`.
- **Search engines are blocked** until `PUBLIC_ALLOW_INDEXING=true` is set on the production deployment.
- **No customer data is stored on the website.** Enquiries pass straight through to systems you control.
- **No secrets in the code.** API keys live only in Cloudflare's encrypted settings. `.env` and `.dev.vars` are git-ignored.
- **No fake content.** No invented reviews, ratings or job photos. Stock photos show no identifiable people and are labelled as illustrative in the footer.

## Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): private GitHub repo, Cloudflare Pages, domain, email, going live
- [docs/CONTENT.md](docs/CONTENT.md): updating text, services, suburbs, photos and gallery
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md): enquiry data format, webhooks, n8n / GoHighLevel, CRM, SMS, calendar, reviews, analytics
- [docs/PRE-LAUNCH-CHECKLIST.md](docs/PRE-LAUNCH-CHECKLIST.md): everything to confirm before going public
