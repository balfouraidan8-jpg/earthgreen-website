# Earth Green: website

Public website for **Earth Green**, an owner-operated gardening and property maintenance business in Victoria Park, Perth WA.
Intended domain: **earthgreen.com.au**.

A simple, fast brochure site: **Home, Services, About, Contact**. There's no quote form. Quotes are given in person, so every button is a direct way to get in touch: **phone, WhatsApp, email, Facebook and Instagram**.

The design comes from the original Earth Green logo and flyer: brown lettering, bright lime accents, the lime-to-yellow glow, grass growing over a photo strip, and the brown "CALL NOW" panel.

## Quick start

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
|---|---|
| `npm run dev` | Local preview with live reload |
| `npm run build` | Check and build the finished site into `dist/` |
| `npm run preview` | Preview the built site |
| `npm test` | Browser tests (needs `dev` or `preview` running): pages, mobile, accessibility, links |
| `npm run images` | Shrink new photos before adding them |

## Where to change things

| I want to… | Edit |
|---|---|
| **Add my Facebook / Instagram links**, phone, email, ABN, hours | `src/config/site.ts` |
| Edit a service, or add / remove one | `src/content/services/*.md` |
| Change the service area wording | `serviceArea` in `src/config/site.ts` |
| Change homepage / About wording | `src/pages/index.astro`, `src/pages/about.astro` |
| Colours and fonts | `src/styles/global.css` |
| Replace photos | `src/assets/photos/` |

Step-by-step: [docs/CONTENT.md](docs/CONTENT.md). Putting it online: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## How it's built

- **[Astro 5](https://astro.build)** builds plain HTML/CSS files. No server, no database, nothing to hack. Works on any host.
- Hosting: **Cloudflare Pages** free tier (recommended); Netlify or GitHub Pages also work. **$0/month** plus the domain.
- Fonts are self-hosted. Photos are resized automatically into modern formats. A sitemap and Google local-business data are generated at build time.
- No visitor data is collected. Google Analytics is optional and off unless you add an ID.
- Search engines are blocked until `PUBLIC_ALLOW_INDEXING=true` is set at launch.
