# Deployment & hosting

The site is hosted on **Cloudflare Pages** (free tier). Every push to the `main` branch on GitHub rebuilds and redeploys the site automatically, usually in 2–3 minutes. Other branches get their own private preview URL.

## 1. Put the code in a private GitHub repository

1. Create a free GitHub account if you don't have one.
2. Create a **new private repository** called `earthgreen-website` (no README; the project already has one).
3. From the project folder:

```bash
git remote add origin https://github.com/<your-username>/earthgreen-website.git
```

```bash
git push -u origin main
```

## 2. Create the Cloudflare Pages project (temporary address)

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com) (free).
2. **Workers & Pages → Create → Pages → Connect to Git**, then choose the `earthgreen-website` repo.
3. Build settings:
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable `NODE_VERSION` = `22`
4. **Settings → Variables and Secrets**. Add the *public* variables for **Production**:

   | Name | Value now | At launch |
   |---|---|---|
   | `PUBLIC_SITE_URL` | `https://earthgreen.com.au` | same |
   | `PUBLIC_ALLOW_INDEXING` | `false` | `true` |
   | `PUBLIC_GA_ID` | *(blank)* | your GA4 ID |
   | `PUBLIC_TURNSTILE_SITE_KEY` | *(blank)* | from step 5 |
   | `PUBLIC_GOOGLE_PLACE_ID` | *(blank)* | from Google Business Profile |

   `ENQUIRY_MODE` is already `test` in `wrangler.toml`. Leave it until the checklist is complete.

5. Deploy. The site will be live at `https://earthgreen.pages.dev` (or similar). This is your **temporary development address**. It is automatically marked `noindex`, so Google won't list it.

> Public variables (`PUBLIC_*`) are baked in at build time. After changing one, trigger a new deployment (Deployments → Retry, or push a commit).

## 3. Spam protection (Cloudflare Turnstile, free)

1. Cloudflare dashboard → **Turnstile → Add site**. Add your pages.dev address and `earthgreen.com.au`.
2. Copy the **site key** → `PUBLIC_TURNSTILE_SITE_KEY` (public variable).
3. Copy the **secret key** → add as an **encrypted secret** named `TURNSTILE_SECRET_KEY`.

The form also has a hidden honeypot field and server-side validation, so it's protected even before Turnstile is set up.

### Rate limiting (recommended, free)

Security → WAF → Rate limiting rules → create: *URI path equals `/api/enquiry` AND method POST → block for 10 minutes when more than 5 requests in 1 minute from the same IP.* (Available once the custom domain is on Cloudflare.)

## 4. Enquiry delivery (when ready to go live)

Choose **at least one** delivery channel. Two is safer: if one fails, the other still gets through, and the visitor only sees an error if **both** fail.

### Email notifications (Resend)
1. Sign up at [resend.com](https://resend.com) and verify the `earthgreen.com.au` domain (add the DNS records it gives you in Cloudflare DNS).
2. Add encrypted secrets:
   - `RESEND_API_KEY`
   - `ENQUIRY_NOTIFY_TO` = `aidan@earthgreen.com.au` (once that mailbox exists)
   - `ENQUIRY_NOTIFY_FROM` = `Earth Green Website <website@earthgreen.com.au>`

### Webhook (n8n / GoHighLevel / your business system)
- `ENQUIRY_WEBHOOK_URL`: the receiving URL (must be HTTPS)
- `ENQUIRY_WEBHOOK_SECRET`: a long random string, e.g. from `openssl rand -hex 32`. Share it only with the receiver.

See [INTEGRATIONS.md](INTEGRATIONS.md) for the payload format and signature check.

### Private photo storage (optional, recommended)
Without it, customer photos are attached to the notification email. With it, they're kept in a **private** bucket (never publicly accessible) and the webhook gets references to them.

```bash
npx wrangler r2 bucket create earthgreen-enquiry-uploads
```

Then uncomment the `[[r2_buckets]]` block in `wrangler.toml` and push. Set a lifecycle rule on the bucket (R2 → bucket → Settings → Object lifecycle) to delete objects after e.g. 365 days, matching the privacy policy.

### Turning it on
Set `ENQUIRY_MODE` = `live` as a Production variable (it overrides `wrangler.toml`), redeploy, and complete the test in the [pre-launch checklist](PRE-LAUNCH-CHECKLIST.md).

## 5. Connecting earthgreen.com.au (after the transfer completes)

`.com.au` domains must be registered with an auDA-accredited registrar (Cloudflare can't register `.au` names directly), but DNS can still be run by Cloudflare:

1. Cloudflare dashboard → **Add a domain** → `earthgreen.com.au` → Free plan.
2. At your `.com.au` registrar, change the **nameservers** to the two Cloudflare gives you. Takes a few hours to propagate.
3. Pages project → **Custom domains** → add `earthgreen.com.au` and `www.earthgreen.com.au`. Cloudflare creates the DNS records and the HTTPS certificate.
4. Redirect `www` to the bare domain: Rules → Redirect Rules → "Redirect from WWW to root" template.
5. **Email:** set up the mailbox for `aidan@earthgreen.com.au` (Google Workspace or Microsoft 365) and add its MX/SPF/DKIM records in Cloudflare DNS. Don't delete them later. Then set `email.confirmed: true` in `src/config/site.ts` so the address appears on the site.

## 6. Launch day

1. Complete [PRE-LAUNCH-CHECKLIST.md](PRE-LAUNCH-CHECKLIST.md).
2. Set `PUBLIC_ALLOW_INDEXING` = `true` and redeploy.
3. In [Google Search Console](https://search.google.com/search-console), add `earthgreen.com.au` (domain property, verify via DNS in Cloudflare) and submit `https://earthgreen.com.au/sitemap-index.xml`.
4. Link the website from your Google Business Profile.

## Maintenance

- **Content changes:** edit files, commit, push. Cloudflare rebuilds automatically. You can also edit files directly on github.com (pencil icon) and commit; no local setup needed.
- **Dependency updates** (every few months): `npm outdated`, then `npm update`, `npm run build`, `npm test`, push. Avoid jumping major versions without testing.
- **Rollback:** Cloudflare Pages → Deployments → pick an earlier deployment → "Rollback to this deployment".
- **Security:** never commit `.env` or `.dev.vars`. Rotate a secret in Cloudflare if you think it leaked.

## Hosting alternatives

The site is plain static HTML plus one function, so it could move to Netlify or Vercel. Only `src/pages/api/enquiry.ts` and the adapter in `astro.config.mjs` would need changing. Cloudflare is recommended for cost (free), speed in Australia (Perth edge location), Turnstile and R2.
